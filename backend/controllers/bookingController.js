const asyncHandler = require('express-async-handler');
const mongoose = require('mongoose');
const Trip = require('../models/Trip');
const Booking = require('../models/Booking');
const User = require('../models/User');
const { createBookingSchema, cancelBookingSchema, rateBookingSchema } = require('../validations/booking');
const { sendPushNotification } = require('../utils/sendPushNotification');

const PRICE_PER_SEAT = 5000; // Prix fixe

// Coordonnées fixes Thiès → Dakar
const THIES_COORDS = { type: 'Point', coordinates: [-16.9260, 14.7886] };
const DAKAR_COORDS = { type: 'Point', coordinates: [-17.4467, 14.6928] };

// ─── POST /api/bookings  (passager réserve — crée le Trip auto si besoin) ───
const createBooking = asyncHandler(async (req, res) => {
  const { error, value } = createBookingSchema.validate(req.body, { abortEarly: false });
  if (error) { res.status(400); throw new Error(error.details.map((d) => d.message).join(', ')); }

  const { driverId, seats, passengerQuarter, destinationArea, hasLuggage, departureTime } = value;

  // Vérifier que le chauffeur existe et est bien chauffeur
  const driver = await User.findById(driverId);
  if (!driver || !driver.roles.includes('driver')) {
    res.status(404); throw new Error('Chauffeur non trouvé');
  }

  // Chercher un trip actif existant pour ce chauffeur
  let trip = await Trip.findOne({
    driver: driverId,
    status: { $in: ['active', 'full'] },
  });

  if (!trip) {
    // PAS de trip → le 1er passager le crée automatiquement
    if (!departureTime) {
      res.status(400); throw new Error("L'heure de départ est requise (vous êtes le premier passager)");
    }

    trip = await Trip.create({
      driver: driverId,
      departure: { address: 'Thiès', coordinates: THIES_COORDS },
      destination: { address: 'Dakar', coordinates: DAKAR_COORDS },
      totalSeats: 4,
      availableSeats: 4,
      pricePerSeat: PRICE_PER_SEAT,
      departureTime: new Date(departureTime),
      isImmediate: false,
      status: 'active',
    });
  }

  // Vérifier que le passager n'a pas déjà réservé
  const existing = await Booking.findOne({
    trip: trip._id,
    passenger: req.user._id,
    status: { $nin: ['cancelled', 'refused'] },
  });
  if (existing) { res.status(400); throw new Error('Vous avez déjà une réservation pour ce trajet'); }

  // Atomique : décrémenter les places
  const updatedTrip = await Trip.findOneAndUpdate(
    {
      _id: trip._id,
      status: { $in: ['active', 'full'] },
      availableSeats: { $gte: seats },
    },
    {
      $inc: { availableSeats: -seats, totalBookings: 1 },
    },
    { new: true }
  );

  if (!updatedTrip) {
    const check = await Trip.findById(trip._id);
    if (!check) { res.status(404); throw new Error('Trajet non trouvé'); }
    if (check.availableSeats < seats) {
      res.status(400);
      throw new Error(`Seulement ${check.availableSeats} place(s) disponible(s)`);
    }
    res.status(400); throw new Error('Impossible de réserver ce trajet');
  }

  const price = seats * PRICE_PER_SEAT;

  const booking = await Booking.create({
    trip: updatedTrip._id,
    passenger: req.user._id,
    driver: driverId,
    seats,
    passengerQuarter,
    destinationArea,
    hasLuggage,
    price,
    passengerName: `${req.user.firstName} ${req.user.lastName}`,
    passengerPhone: req.user.phone,
  });

  // Mettre à jour le revenu
  await Trip.findByIdAndUpdate(updatedTrip._id, { $inc: { totalRevenue: price } });

  // Si plus de places → full
  if (updatedTrip.availableSeats === 0) {
    await Trip.findByIdAndUpdate(updatedTrip._id, { status: 'full' });
  }

  const populated = await Booking.findById(booking._id)
    .populate('passenger', 'firstName lastName phone')
    .populate('driver', 'firstName lastName phone')
    .populate('trip', 'departure destination pricePerSeat departureTime');

  // Notif au chauffeur
  sendPushNotification(
    driverId,
    'Nouvelle réservation',
    `${req.user.firstName} a réservé ${seats} place(s) depuis ${passengerQuarter}`,
    { type: 'new_booking', bookingId: booking._id.toString() }
  );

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

// ─── GET /api/bookings/trip/:tripId ───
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

// ─── PUT /api/bookings/:id/confirm ───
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

  // Notif au passager
  sendPushNotification(
    booking.passenger.toString(),
    'Réservation confirmée',
    `Votre réservation de ${booking.seats} place(s) a été confirmée !`,
    { type: 'booking_confirmed', bookingId: booking._id.toString() }
  );

  res.json({ success: true, data: booking });
});

// ─── PUT /api/bookings/:id/refuse ───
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

  // Notif au passager
  sendPushNotification(
    booking.passenger.toString(),
    'Réservation refusée',
    `Votre réservation a été refusée. Vous pouvez rappeler le chauffeur.`,
    { type: 'booking_refused', bookingId: booking._id.toString() }
  );

  const trip = await Trip.findOneAndUpdate(
    { _id: booking.trip },
    { $inc: { availableSeats: booking.seats, totalBookings: -1, totalRevenue: -booking.price } },
    { new: true }
  );

  if (trip && trip.status === 'full' && trip.availableSeats > 0) {
    await Trip.findByIdAndUpdate(trip._id, { status: 'active' });
  }

  res.json({ success: true, data: booking });
});

// ─── PUT /api/bookings/:id/cancel ───
const cancelBooking = asyncHandler(async (req, res) => {
  const { error, value } = cancelBookingSchema.validate(req.body);
  if (error) { res.status(400); throw new Error(error.details.map((d) => d.message).join(', ')); }

  const booking = await Booking.findById(req.params.id);
  if (!booking) { res.status(404); throw new Error('Réservation non trouvée'); }
  if (booking.passenger.toString() !== req.user._id.toString()) {
    res.status(403); throw new Error("Ce n'est pas votre réservation");
  }
  if (['cancelled', 'refused', 'completed'].includes(booking.status)) {
    res.status(400); throw new Error("Impossible d'annuler cette réservation");
  }

  booking.status = 'cancelled';
  booking.cancelReason = value.cancelReason || '';
  booking.cancelledAt = new Date();
  await booking.save();

  // Notif au chauffeur
  sendPushNotification(
    booking.driver.toString(),
    'Réservation annulée',
    `Un passager a annulé sa réservation (${booking.seats} place(s) libérées)`,
    { type: 'booking_cancelled', bookingId: booking._id.toString() }
  );

  const trip = await Trip.findOneAndUpdate(
    { _id: booking.trip },
    { $inc: { availableSeats: booking.seats, totalBookings: -1, totalRevenue: -booking.price } },
    { new: true }
  );

  if (trip && trip.status === 'full' && trip.availableSeats > 0) {
    await Trip.findByIdAndUpdate(trip._id, { status: 'active' });
  }

  res.json({ success: true, data: booking });
});

// ─── DELETE /api/bookings/:id  (passager supprime une résa annulée/refusée/terminée) ───
const deleteBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) { res.status(404); throw new Error('Réservation non trouvée'); }
  if (booking.passenger.toString() !== req.user._id.toString()) {
    res.status(403); throw new Error("Ce n'est pas votre réservation");
  }
  if (!['cancelled', 'refused', 'completed'].includes(booking.status)) {
    res.status(400); throw new Error('Seules les réservations terminées/annulées/refusées peuvent être supprimées');
  }

  await Booking.findByIdAndDelete(booking._id);
  res.json({ success: true, message: 'Réservation supprimée' });
});

// ─── PUT /api/bookings/:id/rate ───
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
  deleteBooking,
  rateBooking,
};
