const asyncHandler = require('express-async-handler');
const User = require('../models/User');
const Booking = require('../models/Booking');

// PUT /api/users/profile
const updateProfile = asyncHandler(async (req, res) => {
  const { firstName, lastName, email, avatar } = req.body;
  const user = await User.findById(req.user._id);

  if (firstName) user.firstName = firstName;
  if (lastName) user.lastName = lastName;
  if (email !== undefined) user.email = email;
  if (avatar) user.avatar = avatar;

  await user.save();
  res.json(user);
});

// PUT /api/users/become-driver
const becomeDriver = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (user.roles.includes('driver')) {
    res.status(400);
    throw new Error('Vous êtes déjà chauffeur');
  }
  user.roles.push('driver');
  await user.save();
  res.json(user);
});

// PUT /api/users/push-token
const updatePushToken = asyncHandler(async (req, res) => {
  const { pushToken } = req.body;
  await User.findByIdAndUpdate(req.user._id, { pushToken });
  res.json({ message: 'Push token mis à jour' });
});

// GET /api/users/stats
const getProfileStats = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const user = await User.findById(userId);

  const [bookingStats] = await Booking.aggregate([
    { $match: { passenger: userId, status: 'completed' } },
    {
      $group: {
        _id: null,
        totalTrips: { $sum: 1 },
        avgRating: { $avg: '$rating.score' },
      },
    },
  ]);

  const stats = bookingStats || { totalTrips: 0, avgRating: null };
  const createdAt = user.createdAt || new Date();
  const years = Math.max(0, Math.floor((Date.now() - new Date(createdAt).getTime()) / (365.25 * 24 * 60 * 60 * 1000)));
  const yearLabel = years < 1 ? 'Nouveau' : String(years);

  res.json({
    success: true,
    data: {
      totalTrips: stats.totalTrips,
      avgRating: stats.avgRating ? Math.round(stats.avgRating * 10) / 10 : null,
      years: yearLabel,
    },
  });
});

module.exports = { updateProfile, becomeDriver, updatePushToken, getProfileStats };
