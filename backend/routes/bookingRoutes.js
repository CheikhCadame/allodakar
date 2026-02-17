const router = require('express').Router();
const { protect, authorize } = require('../middleware/auth');
const {
  createBooking, getMyBookings, getTripBookings,
  confirmBooking, refuseBooking, cancelBooking, deleteBooking, rateBooking,
} = require('../controllers/bookingController');

router.use(protect);

// Passager
router.post('/', createBooking);
router.get('/', getMyBookings);
router.put('/:id/cancel', cancelBooking);
router.delete('/:id', deleteBooking);
router.put('/:id/rate', rateBooking);

// Chauffeur
router.get('/trip/:tripId', authorize('driver'), getTripBookings);
router.put('/:id/confirm', authorize('driver'), confirmBooking);
router.put('/:id/refuse', authorize('driver'), refuseBooking);

module.exports = router;
