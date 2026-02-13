const asyncHandler = require('express-async-handler');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Vehicle = require('../models/Vehicle');
const { registerSchema, loginSchema, refreshSchema } = require('../validations/auth');

const signAccess = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE || '15m' });

const signRefresh = (id) =>
  jwt.sign({ id }, process.env.JWT_REFRESH_SECRET, { expiresIn: process.env.JWT_REFRESH_EXPIRE || '7d' });

// POST /api/auth/register
const register = asyncHandler(async (req, res) => {
  const { error, value } = registerSchema.validate(req.body, { abortEarly: false });
  if (error) {
    res.status(400);
    throw new Error(error.details.map((d) => d.message).join(', '));
  }

  const { firstName, lastName, phone, email, password, roles, plateNumber, make, model } = value;

  if (await User.findOne({ phone })) {
    res.status(400);
    throw new Error('Ce numéro de téléphone est déjà utilisé');
  }

  const user = await User.create({
    firstName,
    lastName,
    phone,
    email,
    password,
    roles: roles || ['passenger'],
  });

  // Si chauffeur → créer véhicule
  if (roles?.includes('driver') && plateNumber) {
    await Vehicle.create({ driver: user._id, make, model, plateNumber });
  }

  const accessToken = signAccess(user._id);
  const refreshToken = signRefresh(user._id);

  user.refreshToken = refreshToken;
  await user.save();

  res.status(201).json({ user, accessToken, refreshToken });
});

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { error, value } = loginSchema.validate(req.body);
  if (error) {
    res.status(400);
    throw new Error(error.details.map((d) => d.message).join(', '));
  }

  const user = await User.findOne({ phone: value.phone }).select('+password +refreshToken');
  if (!user || !(await user.matchPassword(value.password))) {
    res.status(401);
    throw new Error('Téléphone ou mot de passe incorrect');
  }

  const accessToken = signAccess(user._id);
  const refreshToken = signRefresh(user._id);

  user.refreshToken = refreshToken;
  await user.save();

  // Renvoyer le user sans champs sensibles
  const cleanUser = await User.findById(user._id);
  res.json({ user: cleanUser, accessToken, refreshToken });
});

// POST /api/auth/refresh
const refresh = asyncHandler(async (req, res) => {
  const { error, value } = refreshSchema.validate(req.body);
  if (error) {
    res.status(400);
    throw new Error('Refresh token requis');
  }

  let decoded;
  try {
    decoded = jwt.verify(value.refreshToken, process.env.JWT_REFRESH_SECRET);
  } catch {
    res.status(401);
    throw new Error('Refresh token invalide ou expiré');
  }

  const user = await User.findById(decoded.id).select('+refreshToken');
  if (!user || user.refreshToken !== value.refreshToken) {
    res.status(401);
    throw new Error('Refresh token invalide');
  }

  const accessToken = signAccess(user._id);
  const refreshToken = signRefresh(user._id);
  user.refreshToken = refreshToken;
  await user.save();

  res.json({ accessToken, refreshToken });
});

// POST /api/auth/logout
const logout = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(req.user._id, { refreshToken: null });
  res.json({ message: 'Déconnexion réussie' });
});

// GET /api/auth/me
const getMe = asyncHandler(async (req, res) => {
  res.json(req.user);
});

module.exports = { register, login, refresh, logout, getMe };
