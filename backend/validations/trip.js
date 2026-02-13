const Joi = require('joi');

const coordsSchema = Joi.object({
  type: Joi.string().valid('Point').default('Point'),
  coordinates: Joi.array().items(Joi.number()).length(2).required(),
});

// Chauffeur crée un trajet
const createTripSchema = Joi.object({
  departure: Joi.object({
    address: Joi.string().required(),
    coordinates: coordsSchema.required(),
  }).required(),
  destination: Joi.object({
    address: Joi.string().required(),
    coordinates: coordsSchema.required(),
  }).required(),
  totalSeats: Joi.number().integer().min(1).max(8).default(4),
  pricePerSeat: Joi.number().positive().required(),
  departureTime: Joi.date().iso().min('now').allow(null).optional(),
  isImmediate: Joi.boolean().default(true),
  distance: Joi.number().positive().optional(),
  estimatedDuration: Joi.number().positive().optional(),
});

const cancelTripSchema = Joi.object({
  cancelReason: Joi.string().allow('').optional(),
});

const locationSchema = Joi.object({
  latitude: Joi.number().min(-90).max(90).required(),
  longitude: Joi.number().min(-180).max(180).required(),
});

module.exports = { createTripSchema, cancelTripSchema, locationSchema };
