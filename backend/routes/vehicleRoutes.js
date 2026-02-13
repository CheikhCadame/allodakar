const router = require('express').Router();
const { protect, authorize } = require('../middleware/auth');
const { createVehicle, getMyVehicle, updateMyVehicle } = require('../controllers/vehicleController');

router.use(protect, authorize('driver'));

router.post('/', createVehicle);
router.route('/mine').get(getMyVehicle).put(updateMyVehicle);

module.exports = router;
