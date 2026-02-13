const asyncHandler = require('express-async-handler');
const mongoose = require('mongoose');
const Trip = require('../models/Trip');
const Booking = require('../models/Booking');
const { createBookingSchema, cancelBookingSchema, rateBookingSchema } = require('../validations/booking');

// ─── POST /api/bookings  (passager réserve — atomique avec $inc) ───
const createBooking = asyncHandler(async (req, res) => {
  const { error, value } = createBookingSchema.validate(req.body, { abortEarly: false });
  if (error) { res.status(400); throw new Error(error.details.map((d) => d.message).join(', ')); }

  const { tripId, seats, passengerQuarter, destinationArea, hasLuggage } = value;

  // Vérifier que le passager n'a pas déjà réservé ce trip
  const existing = await Booking.findOne({ trip: tripId, passenger: req.user._id, status: { $nin: ['cancelled', 'refused'] } });
  if (existing) { res.status(400); throw new Error('Vous avez déjà une réservation pour ce trajet'); }

  // Atomique : décrémenter les places dispo seulement si assez de places
  const trip = await Trip.findOneAndUpdate(
    {
      _id: tripId,
      status: { $in: ['active', 'full'] }, // full ne devrait pas avoir de places, mais safety
      availableSeats: { $gte: seats },
    },
    {
      $inc: { availableSeats: -seats, totalBookings: 1 },
    },
    { new: true }
  );

  if (!trip) {
    // Trouver pourquoi
    const check = await Trip.findById(tripId);
    if (!check) { res.status(404); throw new Error('Trajet non trouvé'); }
    if (!['active', 'full'].includes(check.status)) { res.status(400); throw new Error('Ce trajet n\'accepte plus de réservations'); }
    if (check.availableSeats < seats) {
      res.status(400);
      throw new Error(`Seulement ${check.availableSeats} place(s) disponible(s)`);
    }
    res.status(400); throw new Error('Impossible de réserver ce trajet');
  }

  // Calculer le prix
  const price = seats * trip.pricePerSeat;

  // Créer la réservation
  const booking = await Booking.create({
    trip: trip._id,
    passenger: req.user._id,
    driver: trip.driver,
    seats,
    passengerQuarter,
    destinationArea,
    hasLuggage,
    price,
    passengerName: `${req.user.firstName} ${req.user.lastName}`,
    passengerPhone: req.user.phone,
  });

  // Mettre à jour le revenu total du trip
  await Trip.findByIdAndUpdate(trip._id, { $inc: { totalRevenue: price } });

  // Si plus de places, passer en full
  if (trip.availableSeats === 0) {
    await Trip.findByIdAndUpdate(trip._id, { status: 'full' });
  }

  const populated = await Booking.findById(booking._id)
    .populate('passenger', 'firstName lastName phone')
    .populate('driver', 'firstName lastName phone')
    .populate('trip', 'departure destination pricePerSeat departureTime');

  res.status(201).json({ success: true, data: populated });
});

// ─── GET /api/bookings  (mes réservations — passager) ───
const getMyBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ passenger: req.user._id })
    .populate('driver', 'firstName lastName phone')
    .populate('trip', 'departure destination pricePerSeat departureTime status totalSeats availableSeats')
    .sort({ createdAt: -1 });

  res.json({ success: true, data: bookings });
});

// ─── GET /api/bookings/trip/:tripId  (chauffeur : réservations d'un trip) ───
const getTripBookings = asyncHandler(async (req, res) => {
  const trip = await Trip.findById(req.params.tripId);
  if (!trip) { res.status(404); throw new Error('Trajet non trouvé'); }
  if (trip.driver.toString() !== req.user._id.toString()) {
    res.status(403); throw new Error("Vous n'êtes pas le chauffeur de ce trajet");
  }

  const bookings = await Booking.find({ trip: req.params.tripId })
    .populate('passenger', 'firstName lastName phone')
    .sort({ createdAt: -1 });

  res.json({ success: true, data: bookings });
});

// ─── PUT /api/bookings/:id/confirm  (chauffeur confirme) ───
const confirmBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) { res.status(404); throw new Error('Réservation non trouvée'); }
  if (booking.driver.toString() !== req.user._id.toString()) {
    res.status(403); throw new Error("Vous n'êtes pas le chauffeur");
  }
  if (booking.status !== 'pending') {
    res.status(400); throw new Error('Cette réservation ne peut pas être confirmée');
  }

  booking.status = 'confirmed';
  booking.confirmedAt = new Date();
  await booking.save();

  res.json({ success: true, data: booking });
});

// ─── PUT /api/bookings/:id/refuse  (chauffeur refuse) ───
const refuseBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) { res.status(404); throw new Error('Réservation non trouvée'); }
  if (booking.driver.toString() !== req.user._id.toString()) {
    res.status(403); throw new Error("Vous n'êtes pas le chauffeur");
  }
  if (booking.status !== 'pending') {
    res.status(400); throw new Error('Cette réservation ne peut pas être refusée');
  }

  booking.status = 'refused';
  booking.refusedReason = req.body.reason || '';
  await booking.save();

  // Remettre les places — atomique
  const trip = await Trip.findOneAndUpdate(
    { _id: booking.trip },
    {
      $inc: { availableSeats: booking.seats, totalBookings: -1, totalRevenue: -booking.price },
    },
    { new: true }
  );

  // Si le trip était full, le repasser en active
  if (trip && trip.status === 'full' && trip.availableSeats > 0) {
    await Trip.findByIdAndUpdate(trip._id, { status: 'active' });
  }

  res.json({ success: true, data: booking });
});

// ─── PUT /api/bookings/:id/cancel  (passager annule) ───
const cancelBooking = asyncHandler(async (req, res) => {
  const { error, value } = cancelBookingSchema.validate(req.body);
  if (error) { res.status(400); throw new Error(error.details.map((d) => d.message).join(', ')); }

  const booking = await Booking.findById(req.params.id);
  if (!booking) { res.status(404); throw new Error('Réservation non trouvée'); }
  if (booking.passenger.toString() !== req.user._id.toString()) {
    res.status(403); throw new Error("Ce n'est pas votre réservation");
  }
  if (['cancelled', 'refused', 'completed'].includes(booking.status)) {
    res.status(400); throw new Error('Impossible d\'annuler cette réservation');
  }

  booking.status = 'cancelled';
  booking.cancelReason = value.cancelReason || '';
  booking.cancelledAt = new Date();
  await booking.save();

  // Remettre les places — atomique
  const trip = await Trip.findOneAndUpdate(
    { _id: booking.trip },
    {
      $inc: { availableSeats: booking.seats, totalBookings: -1, totalRevenue: -booking.price },
    },
    { new: true }
  );

  // Si le trip était full, le repasser en active
  if (trip && trip.status === 'full' && trip.availableSeats > 0) {
    await Trip.findByIdAndUpdate(trip._id, { status: 'active' });
  }

  res.json({ success: true, data: booking });
});

// ─── PUT /api/bookings/:id/rate  (passager note après trajet) ───
const rateBooking = asyncHandler(async (req, res) => {
  const { error, value } = rateBookingSchema.validate(req.body);
  if (error) { res.status(400); throw new Error(error.details.map((d) => d.message).join(', ')); }

  const booking = await Booking.findById(req.params.id);
  if (!booking) { res.status(404); throw new Error('Réservation non trouvée'); }
  if (booking.passenger.toString() !== req.user._id.toString()) {
    res.status(403); throw new Error("Ce n'est pas votre réservation");
  }
  if (booking.status !== 'completed') {
    res.status(400); throw new Error('Le trajet doit être terminé pour noter');
  }
  if (booking.rating?.score) {
    res.status(400); throw new Error('Vous avez déjà noté ce trajet');
  }

  booking.rating = { score: value.score, comment: value.comment };
  await booking.save();

  // Recalculer la note moyenne du chauffeur
  const avgResult = await Booking.aggregate([
    { $match: { driver: booking.driver, 'rating.score': { $exists: true, $ne: null } } },
    { $group: { _id: null, avg: { $avg: '$rating.score' }, count: { $sum: 1 } } },
  ]);

  if (avgResult.length) {
    await mongoose.model('User').findByIdAndUpdate(booking.driver, {
      rating: Math.round(avgResult[0].avg * 10) / 10,
      totalRatings: avgResult[0].count,
    });
  }

  res.json({ success: true, data: booking });
});

module.exports = {
  createBooking,
  getMyBookings,
  getTripBookings,
  confirmBooking,
  refuseBooking,
  cancelBooking,
  rateBooking,
};
