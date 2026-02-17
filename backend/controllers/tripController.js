const asyncHandler = require('express-async-handler');
const Trip = require('../models/Trip');
const Booking = require('../models/Booking');
const User = require('../models/User');
const { cancelTripSchema, locationSchema } = require('../validations/trip');
const { sendPushToMany } = require('../utils/sendPushNotification');

const PRICE_PER_SEAT = 5000; // Prix fixe

const POPULATE_DRIVER = { path: 'driver', select: 'firstName lastName phone avatar rating' };

// ─── GET /api/trips/drivers  (passagers : liste des CHAUFFEURS) ───
const getAvailableDrivers = asyncHandler(async (req, res) => {
  const drivers = await User.find({
    roles: 'driver',
    isActive: true,
  }).select('firstName lastName phone avatar rating totalRatings');

  const driversWithTrips = await Promise.all(
    drivers.map(async (driver) => {
      const activeTrip = await Trip.findOne({
        driver: driver._id,
        status: { $in: ['active', 'full'] },
      }).sort({ createdAt: -1 });

      let currentBookings = 0;
      if (activeTrip) {
        currentBookings = await Booking.countDocuments({
          trip: activeTrip._id,
          status: { $in: ['pending', 'confirmed'] },
        });
      }

      return {
        _id: driver._id,
        firstName: driver.firstName,
        lastName: driver.lastName,
        phone: driver.phone,
        avatar: driver.avatar,
        rating: driver.rating,
        totalRatings: driver.totalRatings,
        hasSchedule: !!activeTrip,
        tripId: activeTrip?._id || null,
        departureTime: activeTrip?.departureTime || null,
        totalSeats: activeTrip?.totalSeats || 4,
        availableSeats: activeTrip?.availableSeats ?? 4,
        isFull: activeTrip?.status === 'full',
        currentBookings,
      };
    })
  );

  res.json({ success: true, count: driversWithTrips.length, data: driversWithTrips });
});

// ─── GET /api/trips/my-active  (chauffeur : son trajet actif) ───
const getMyActiveTrip = asyncHandler(async (req, res) => {
  const trip = await Trip.findOne({
    driver: req.user._id,
    status: { $in: ['active', 'full', 'departed'] },
  }).populate(POPULATE_DRIVER).sort({ createdAt: -1 });

  if (!trip) {
    return res.json({ success: true, data: null });
  }

  const bookings = await Booking.find({ trip: trip._id })
    .populate('passenger', 'firstName lastName phone')
    .sort({ createdAt: -1 });

  res.json({ success: true, data: { ...trip.toObject(), bookings } });
});

// ─── GET /api/trips  (mes trajets — chauffeur) ───
const getMyTrips = asyncHandler(async (req, res) => {
  const trips = await Trip.find({ driver: req.user._id })
    .populate(POPULATE_DRIVER)
    .sort({ createdAt: -1 });

  res.json({ success: true, data: trips });
});

// ─── GET /api/trips/:id ───
const getTrip = asyncHandler(async (req, res) => {
  const trip = await Trip.findById(req.params.id).populate(POPULATE_DRIVER);
  if (!trip) { res.status(404); throw new Error('Trajet non trouvé'); }

  const bookings = await Booking.find({ trip: trip._id })
    .populate('passenger', 'firstName lastName phone')
    .sort({ createdAt: -1 });

  res.json({ success: true, data: { ...trip.toObject(), bookings } });
});

// ─── PUT /api/trips/:id/depart ───
const departTrip = asyncHandler(async (req, res) => {
  const trip = await Trip.findById(req.params.id);
  if (!trip) { res.status(404); throw new Error('Trajet non trouvé'); }
  if (trip.driver.toString() !== req.user._id.toString()) {
    res.status(403); throw new Error("Vous n'êtes pas le chauffeur de ce trajet");
  }
  if (!['active', 'full'].includes(trip.status)) {
    res.status(400); throw new Error('Le trajet doit être actif ou complet pour démarrer');
  }

  trip.status = 'departed';
  trip.startTime = new Date();
  await trip.save();

  // Notif aux passagers (pending + confirmed)
  const activeBookings = await Booking.find({ trip: trip._id, status: { $in: ['pending', 'confirmed'] } }).select('passenger');
  const passengerIds = activeBookings.map((b) => b.passenger);
  if (passengerIds.length) {
    sendPushToMany(passengerIds, 'Trajet démarré', 'Votre chauffeur est en route !', { type: 'trip_departed' });
  }

  res.json({ success: true, data: trip });
});

// ─── PUT /api/trips/:id/complete ───
const completeTrip = asyncHandler(async (req, res) => {
  const trip = await Trip.findById(req.params.id);
  if (!trip) { res.status(404); throw new Error('Trajet non trouvé'); }
  if (trip.driver.toString() !== req.user._id.toString()) {
    res.status(403); throw new Error("Vous n'êtes pas le chauffeur");
  }
  if (trip.status !== 'departed') {
    res.status(400); throw new Error('Le trajet doit être en route');
  }

  // Récupérer tous les passagers actifs avant de changer le statut
  const activeBookings = await Booking.find({ trip: trip._id, status: { $in: ['pending', 'confirmed'] } }).select('passenger');
  const completedPassengerIds = activeBookings.map((b) => b.passenger);

  trip.status = 'completed';
  trip.endTime = new Date();
  await trip.save();

  // Toutes les réservations actives (pending + confirmed) → terminées
  await Booking.updateMany(
    { trip: trip._id, status: { $in: ['pending', 'confirmed'] } },
    { status: 'completed', completedAt: new Date() }
  );

  // Notif aux passagers
  if (completedPassengerIds.length) {
    sendPushToMany(completedPassengerIds, 'Trajet terminé', 'Vous êtes arrivé ! N\'oubliez pas de noter votre chauffeur.', { type: 'trip_completed' });
  }

  res.json({ success: true, data: trip });
});

// ─── PUT /api/trips/:id/cancel ───
const cancelTrip = asyncHandler(async (req, res) => {
  const { error, value } = cancelTripSchema.validate(req.body);
  if (error) { res.status(400); throw new Error(error.details.map((d) => d.message).join(', ')); }

  const trip = await Trip.findById(req.params.id);
  if (!trip) { res.status(404); throw new Error('Trajet non trouvé'); }
  if (trip.driver.toString() !== req.user._id.toString()) {
    res.status(403); throw new Error("Vous n'êtes pas le chauffeur de ce trajet");
  }
  if (['completed', 'cancelled'].includes(trip.status)) {
    res.status(400); throw new Error("Impossible d'annuler ce trajet");
  }

  // Récupérer les passagers avant annulation
  const affectedBookings = await Booking.find({ trip: trip._id, status: { $in: ['pending', 'confirmed'] } }).select('passenger');
  const affectedIds = affectedBookings.map((b) => b.passenger);

  trip.status = 'cancelled';
  trip.cancelReason = value.cancelReason || '';
  trip.endTime = new Date();
  await trip.save();

  await Booking.updateMany(
    { trip: trip._id, status: { $in: ['pending', 'confirmed'] } },
    { status: 'cancelled', cancelReason: 'Trajet annulé par le chauffeur', cancelledAt: new Date() }
  );

  // Notif aux passagers affectés
  if (affectedIds.length) {
    sendPushToMany(affectedIds, 'Trajet annulé', 'Le chauffeur a annulé le trajet. Vous pouvez réserver un autre.', { type: 'trip_cancelled' });
  }

  res.json({ success: true, data: trip });
});

// ─── PUT /api/trips/location ───
const updateLocation = asyncHandler(async (req, res) => {
  const { error, value } = locationSchema.validate(req.body);
  if (error) { res.status(400); throw new Error(error.details.map((d) => d.message).join(', ')); }

  await User.findByIdAndUpdate(req.user._id, {
    location: { type: 'Point', coordinates: [value.longitude, value.latitude] },
  });
  res.json({ success: true, message: 'Position mise à jour' });
});

// ─── GET /api/trips/stats ───
const getMyStats = asyncHandler(async (req, res) => {
  const driverId = req.user._id;

  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [tripStats, dailyStats, monthlyStats, bookingStats] = await Promise.all([
    Trip.aggregate([
      { $match: { driver: driverId } },
      {
        $group: {
          _id: null,
          totalTrips: { $sum: 1 },
          completedTrips: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
          totalRevenue: { $sum: '$totalRevenue' },
        },
      },
    ]),
    Trip.aggregate([
      { $match: { driver: driverId, status: 'completed', updatedAt: { $gte: startOfDay } } },
      { $group: { _id: null, dailyRevenue: { $sum: '$totalRevenue' } } },
    ]),
    Trip.aggregate([
      { $match: { driver: driverId, status: 'completed', updatedAt: { $gte: startOfMonth } } },
      { $group: { _id: null, monthlyRevenue: { $sum: '$totalRevenue' } } },
    ]),
    Booking.aggregate([
      { $match: { driver: driverId, status: 'completed' } },
      {
        $group: {
          _id: null,
          totalPassengers: { $sum: '$seats' },
          totalBookings: { $sum: 1 },
          avgRating: { $avg: '$rating.score' },
        },
      },
    ]),
  ]);

  const ts = tripStats[0] || { totalTrips: 0, completedTrips: 0, totalRevenue: 0 };
  const ds = dailyStats[0] || { dailyRevenue: 0 };
  const ms = monthlyStats[0] || { monthlyRevenue: 0 };
  const bs = bookingStats[0] || { totalPassengers: 0, totalBookings: 0, avgRating: null };

  res.json({
    success: true,
    data: {
      totalTrips: ts.totalTrips,
      completedTrips: ts.completedTrips,
      totalRevenue: ts.totalRevenue,
      dailyRevenue: ds.dailyRevenue,
      monthlyRevenue: ms.monthlyRevenue,
      totalPassengers: bs.totalPassengers,
      totalBookings: bs.totalBookings,
      avgRating: bs.avgRating ? Math.round(bs.avgRating * 10) / 10 : null,
    },
  });
});

module.exports = {
  getAvailableDrivers,
  getMyActiveTrip,
  getMyTrips,
  getTrip,
  departTrip,
  completeTrip,
  cancelTrip,
  updateLocation,
  getMyStats,
};
