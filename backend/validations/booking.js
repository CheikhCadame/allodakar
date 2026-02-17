const Joi = require('joi');

const createBookingSchema = Joi.object({
  driverId: Joi.string().hex().length(24).required()
    .messages({ 'any.required': 'Le chauffeur est requis' }),
  seats: Joi.number().integer().min(1).max(4).default(1),
  passengerQuarter: Joi.string().trim().min(2).required()
    .messages({ 'any.required': 'Le quartier de départ est requis' }),
  destinationArea: Joi.string().trim().min(2).required()
    .messages({ 'any.required': 'La zone de destination est requise' }),
  hasLuggage: Joi.boolean().default(false),
  departureTime: Joi.date().iso().allow(null).optional(),
});

const cancelBookingSchema = Joi.object({
  cancelReason: Joi.string().allow('').optional(),
});

const rateBookingSchema = Joi.object({
  score: Joi.number().integer().min(1).max(5).required(),
  comment: Joi.string().allow('').optional(),
});

module.exports = { createBookingSchema, cancelBookingSchema, rateBookingSchema };
