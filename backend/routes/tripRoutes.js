const router = require('express').Router();
const { protect, authorize } = require('../middleware/auth');
const {
  createTrip, getAvailableDrivers, getAvailableTrips, getMyActiveTrip,
  getMyTrips, getTrip, departTrip, completeTrip, cancelTrip, updateLocation, getMyStats,
} = require('../controllers/tripController');

router.use(protect);

// Passager : voir les chauffeurs dispo
router.get('/drivers', getAvailableDrivers);
router.get('/available', getAvailableTrips);

// Chauffeur : gérer ses trajets
router.route('/').get(authorize('driver'), getMyTrips).post(authorize('driver'), createTrip);
router.get('/my-active', authorize('driver'), getMyActiveTrip);
router.get('/stats', authorize('driver'), getMyStats);
router.put('/location', updateLocation);

router.get('/:id', getTrip);
router.put('/:id/depart', authorize('driver'), departTrip);
router.put('/:id/complete', authorize('driver'), completeTrip);
router.put('/:id/cancel', authorize('driver'), cancelTrip);

module.exports = router;
