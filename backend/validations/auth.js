const Joi = require('joi');

const PLATE_REGEX = /^[A-Z]{2}[\s-]?\d{4}[\s-]?[A-Z]{1,2}$/;

const registerSchema = Joi.object({
  firstName: Joi.string().trim().min(2).max(50).required()
    .messages({ 'any.required': 'Le prénom est requis' }),
  lastName: Joi.string().trim().min(2).max(50).required()
    .messages({ 'any.required': 'Le nom est requis' }),
  phone: Joi.string().pattern(/^(\+221)?[0-9]{9}$/).required()
    .messages({
      'string.pattern.base': 'Numéro de téléphone sénégalais invalide',
      'any.required': 'Le téléphone est requis',
    }),
  email: Joi.string().email().allow('').optional(),
  password: Joi.string().min(6).required()
    .messages({ 'string.min': 'Mot de passe min 6 caractères' }),
  roles: Joi.array().items(Joi.string().valid('passenger', 'driver')).optional(),
  // Champs véhicule conditionnels (chauffeur)
  plateNumber: Joi.string().pattern(PLATE_REGEX).optional()
    .messages({ 'string.pattern.base': 'Plaque sénégalaise invalide (ex: DK 1234 AB)' }),
  make: Joi.string().trim().optional(),
  model: Joi.string().trim().optional(),
}).custom((value, helpers) => {
  // Si rôle driver, les champs véhicule deviennent obligatoires
  if (value.roles?.includes('driver')) {
    if (!value.plateNumber) return helpers.error('any.custom', { message: 'Plaque requise pour les chauffeurs' });
    if (!value.make) return helpers.error('any.custom', { message: 'Marque requise pour les chauffeurs' });
    if (!value.model) return helpers.error('any.custom', { message: 'Modèle requis pour les chauffeurs' });
  }
  return value;
});

const loginSchema = Joi.object({
  phone: Joi.string().required(),
  password: Joi.string().required(),
});

const refreshSchema = Joi.object({
  refreshToken: Joi.string().required(),
});

module.exports = { registerSchema, loginSchema, refreshSchema };
