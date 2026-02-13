const asyncHandler = require('express-async-handler');
const User = require('../models/User');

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

module.exports = { updateProfile, becomeDriver, updatePushToken };
