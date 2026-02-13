const jwt = require('jsonwebtoken');
const asyncHandler = require('express-async-handler');
const User = require('../models/User');

// Protect routes – require valid JWT
const protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    res.status(401);
    throw new Error('Non autorisé, token manquant');
  }

  try {
    const decoded = jwt.verify(header.split(' ')[1], process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id);
    if (!req.user) {
      res.status(401);
      throw new Error('Utilisateur introuvable');
    }
    next();
  } catch (err) {
    res.status(401);
    throw new Error('Non autorisé, token invalide');
  }
});

// Restrict to certain roles
const authorize = (...roles) => (req, res, next) => {
  if (!req.user.roles.some((r) => roles.includes(r))) {
    res.status(403);
    throw new Error("Vous n'avez pas les permissions nécessaires");
  }
  next();
};

module.exports = { protect, authorize };
