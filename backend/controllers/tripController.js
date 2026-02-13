const asyncHandler = require('express-async-handler');
const Trip = require('../models/Trip');
const Booking = require('../models/Booking');
const User = require('../models/User');
const { createTripSchema, cancelTripSchema, locationSchema } = require('../validations/trip');

const POPULATE_DRIVER = { path: 'driver', select: 'firstName lastName phone avatar rating' };

// ─── POST /api/trips  (chauffeur crée un trajet) ───
const createTrip = asyncHandler(async (req, res) => {
  const { error, value } = createTripSchema.validate(req.body, { abortEarly: false });
  if (error) { res.status(400); throw new Error(error.details.map((d) => d.message).join(', ')); }

  const trip = await Trip.create({
    driver: req.user._id,
    ...value,
    availableSeats: value.totalSeats,
  });

  res.status(201).json({ success: true, data: await Trip.findById(trip._id).populate(POPULATE_DRIVER) });
});

// ─── GET /api/trips/drivers  (passagers : liste des CHAUFFEURS dispo) ───
const getAvailableDrivers = asyncHandler(async (req, res) => {
  // Récupérer tous les chauffeurs actifs
  const drivers = await User.find({
    roles: 'driver',
    isActive: true,
  }).select('firstName lastName phone avatar rating totalRatings');

  // Pour chaque chauffeur, trouver son trajet actif s'il en a un
  const driversWithTrips = await Promise.all(
    drivers.map(async (driver) => {
      const activeTrip = await Trip.findOne({
        driver: driver._id,
        status: { $in: ['active', 'full'] },
      }).sort({ createdAt: -1 });

      // Compter les bookings du trajet actif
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
        // Infos trajet
        hasSchedule: !!activeTrip,
        tripId: activeTrip?._id || null,
        departure: activeTrip?.departure || null,
        destination: activeTrip?.destination || null,
        departureTime: activeTrip?.departureTime || null,
        isImmediate: activeTrip?.isImmediate ?? true,
        pricePerSeat: activeTrip?.pricePerSeat || null,
        totalSeats: activeTrip?.totalSeats || 4,
        availableSeats: activeTrip?.availableSeats ?? 4,
        isFull: activeTrip?.status === 'full',
        currentBookings,
      };
    })
  );

  res.json({ success: true, count: driversWithTrips.length, data: driversWithTrips });
});

// ─── GET /api/trips/available  (ancien endpoint — redirige vers drivers) ───
const getAvailableTrips = asyncHandler(async (req, res) => {
  const { lat, lng, radius = 20, destination } = req.query;

  const filter = {
    status: 'active',
    availableSeats: { $gte: 1 },
  };

  if (lat && lng) {
    filter['departure.coordinates'] = {
      $near: {
        $geometry: { type: 'Point', coordinates: [parseFloat(lng), parseFloat(lat)] },
        $maxDistance: parseFloat(radius) * 1000,
      },
    };
  }

  if (destination) {
    filter['destination.address'] = { $regex: destination, $options: 'i' };
  }

  const trips = await Trip.find(filter)
    .populate(POPULATE_DRIVER)
    .sort({ createdAt: -1 })
    .limit(50);

  const enriched = await Promise.all(
    trips.map(async (trip) => {
      const bookings = await Booking.countDocuments({ trip: trip._id, status: { $in: ['pending', 'confirmed'] } });
      return { ...trip.toObject(), currentBookings: bookings };
    })
  );

  res.json({ success: true, count: enriched.length, data: enriched });
});

// ─── GET /api/trips/my-active  (chauffeur : son trajet actif actuel) ───
const getMyActiveTrip = asyncHandler(async (req, res) => {
  const trip = await Trip.findOne({
    driver: req.user._id,
    status: { $in: ['active', 'full', 'departed'] },
  }).populate(POPULATE_DRIVER).sort({ createdAt: -1 });

  if (!trip) {
    return res.json({ success: true, data: null });
  }

  // Inclure les bookings
  const bookings = await Booking.find({ trip: trip._id })
    .populate('passenger', 'firstName lastName phone')
    .sort({ createdAt: -1 });

  res.json({ success: true, data: { ...trip.toObject(), bookings } });
});

// ─── GET /api/trips  (mes trajets — chauffeur voit ses trips) ───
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

// ─── PUT /api/trips/:id/depart  (chauffeur démarre le trajet) ───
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

  // Passer les bookings pending en refused (trop tard)
  await Booking.updateMany(
    { trip: trip._id, status: 'pending' },
    { status: 'refused', refusedReason: 'Trajet déjà parti' }
  );

  res.json({ success: true, data: trip });
});

// ─── PUT /api/trips/:id/complete  (chauffeur termine) ───
const completeTrip = asyncHandler(async (req, res) => {
  const trip = await Trip.findById(req.params.id);
  if (!trip) { res.status(404); throw new Error('Trajet non trouvé'); }
  if (trip.driver.toString() !== req.user._id.toString()) {
    res.status(403); throw new Error("Vous n'êtes pas le chauffeur");
  }
  if (trip.status !== 'departed') {
    res.status(400); throw new Error('Le trajet doit être en route');
  }

  trip.status = 'completed';
  trip.endTime = new Date();
  await trip.save();

  await Booking.updateMany(
    { trip: trip._id, status: 'confirmed' },
    { status: 'completed', completedAt: new Date() }
  );

  res.json({ success: true, data: trip });
});

// ─── PUT /api/trips/:id/cancel  (chauffeur annule) ───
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

  trip.status = 'cancelled';
  trip.cancelReason = value.cancelReason || '';
  trip.endTime = new Date();
  await trip.save();

  await Booking.updateMany(
    { trip: trip._id, status: { $in: ['pending', 'confirmed'] } },
    { status: 'cancelled', cancelReason: 'Trajet annulé par le chauffeur', cancelledAt: new Date() }
  );

  res.json({ success: true, data: trip });
});

// ─── PUT /api/trips/location  (mise à jour position User) ───
const updateLocation = asyncHandler(async (req, res) => {
  const { error, value } = locationSchema.validate(req.body);
  if (error) { res.status(400); throw new Error(error.details.map((d) => d.message).join(', ')); }

  await User.findByIdAndUpdate(req.user._id, {
    location: { type: 'Point', coordinates: [value.longitude, value.latitude] },
  });
  res.json({ success: true, message: 'Position mise à jour' });
});

// ─── GET /api/trips/stats  (stats chauffeur via Booking) ───
const getMyStats = asyncHandler(async (req, res) => {
  const driverId = req.user._id;

  const [tripStats, bookingStats] = await Promise.all([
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
  const bs = bookingStats[0] || { totalPassengers: 0, totalBookings: 0, avgRating: null };

  res.json({
    success: true,
    data: {
      totalTrips: ts.totalTrips,
      completedTrips: ts.completedTrips,
      totalRevenue: ts.totalRevenue,
      totalPassengers: bs.totalPassengers,
      totalBookings: bs.totalBookings,
      avgRating: bs.avgRating ? Math.round(bs.avgRating * 10) / 10 : null,
    },
  });
});

module.exports = {
  createTrip,
  getAvailableDrivers,
  getAvailableTrips,
  getMyActiveTrip,
  getMyTrips,
  getTrip,
  departTrip,
  completeTrip,
  cancelTrip,
  updateLocation,
  getMyStats,
};
