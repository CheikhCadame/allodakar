const Joi = require('joi');

const PLATE_REGEX = /^[A-Z]{2}[\s-]?\d{4}[\s-]?[A-Z]{1,2}$/;

const vehicleSchema = Joi.object({
  make: Joi.string().trim().required(),
  model: Joi.string().trim().required(),
  plateNumber: Joi.string().pattern(PLATE_REGEX).required()
    .messages({ 'string.pattern.base': 'Plaque sénégalaise invalide (ex: DK 1234 AB)' }),
  year: Joi.number().integer().min(1990).max(new Date().getFullYear() + 1).optional(),
  color: Joi.string().trim().optional(),
});

module.exports = { vehicleSchema };
