const asyncHandler = require('express-async-handler');
const Vehicle = require('../models/Vehicle');
const { vehicleSchema } = require('../validations/vehicle');

// POST /api/vehicles
const createVehicle = asyncHandler(async (req, res) => {
  const { error, value } = vehicleSchema.validate(req.body, { abortEarly: false });
  if (error) { res.status(400); throw new Error(error.details.map((d) => d.message).join(', ')); }

  if (await Vehicle.findOne({ driver: req.user._id })) {
    res.status(400);
    throw new Error('Vous avez déjà un véhicule enregistré');
  }

  const vehicle = await Vehicle.create({ driver: req.user._id, ...value });
  res.status(201).json(vehicle);
});

// GET /api/vehicles/mine
const getMyVehicle = asyncHandler(async (req, res) => {
  const vehicle = await Vehicle.findOne({ driver: req.user._id });
  if (!vehicle) { res.status(404); throw new Error('Aucun véhicule'); }
  res.json(vehicle);
});

// PUT /api/vehicles/mine
const updateMyVehicle = asyncHandler(async (req, res) => {
  const { error, value } = vehicleSchema.validate(req.body, { abortEarly: false });
  if (error) { res.status(400); throw new Error(error.details.map((d) => d.message).join(', ')); }

  const vehicle = await Vehicle.findOneAndUpdate(
    { driver: req.user._id },
    value,
    { new: true, runValidators: true }
  );
  if (!vehicle) { res.status(404); throw new Error('Aucun véhicule'); }
  res.json(vehicle);
});

module.exports = { createVehicle, getMyVehicle, updateMyVehicle };
