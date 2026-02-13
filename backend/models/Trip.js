const mongoose = require('mongoose');

const pointSchema = {
  type: { type: String, enum: ['Point'], default: 'Point' },
  coordinates: { type: [Number], required: true }, // [lng, lat]
};

const tripSchema = new mongoose.Schema(
  {
    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // Itinéraire du chauffeur
    departure: {
      address: { type: String, required: true },
      coordinates: pointSchema,
    },
    destination: {
      address: { type: String, required: true },
      coordinates: pointSchema,
    },

    // Système multi-passagers
    totalSeats: { type: Number, required: true, min: 1, max: 8, default: 4 },
    availableSeats: { type: Number, required: true, min: 0, max: 8, default: 4 },
    pricePerSeat: { type: Number, required: true, min: 0 },

    // Horaire
    departureTime: { type: Date, default: null }, // null = départ immédiat
    isImmediate: { type: Boolean, default: true },

    // Statuts adaptés chauffeur
    status: {
      type: String,
      enum: [
        'active',           // chauffeur visible, accepte des réservations
        'full',             // toutes les places prises
        'departed',         // en route
        'completed',        // arrivé à destination
        'cancelled',        // annulé par le chauffeur
      ],
      default: 'active',
    },

    // Infos complémentaires
    distance: Number,          // km estimé
    estimatedDuration: Number, // minutes estimé
    startTime: Date,           // heure de départ réelle
    endTime: Date,             // heure d'arrivée réelle
    cancelReason: String,

    // Statistiques du trajet
    totalBookings: { type: Number, default: 0 },
    totalRevenue: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Indexes géo + recherche
tripSchema.index({ 'departure.coordinates': '2dsphere' });
tripSchema.index({ 'destination.coordinates': '2dsphere' });
tripSchema.index({ status: 1, driver: 1 });
tripSchema.index({ status: 1, availableSeats: 1 });
tripSchema.index({ departureTime: 1 });

module.exports = mongoose.model('Trip', tripSchema);
