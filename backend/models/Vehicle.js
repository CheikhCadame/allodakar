const mongoose = require('mongoose');

const vehicleSchema = new mongoose.Schema(
  {
    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    make: { type: String, required: true, trim: true },
    model: { type: String, required: true, trim: true },
    plateNumber: { type: String, required: true, unique: true, uppercase: true, trim: true },
    year: Number,
    color: { type: String, trim: true },
    documents: [
      {
        type: { type: String },     // licence, insurance…
        url: String,
        verified: { type: Boolean, default: false },
      },
    ],
    isApproved: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Vehicle', vehicleSchema);
