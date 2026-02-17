const router = require('express').Router();
const { protect } = require('../middleware/auth');
const { updateProfile, becomeDriver, updatePushToken, getProfileStats } = require('../controllers/userController');

router.use(protect);

router.get('/stats', getProfileStats);
router.put('/profile', updateProfile);
router.put('/become-driver', becomeDriver);
router.put('/push-token', updatePushToken);

module.exports = router;
