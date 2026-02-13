const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    trip: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Trip',
      required: true,
    },
    passenger: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // Places réservées
    seats: { type: Number, required: true, min: 1, max: 4, default: 1 },

    // Localisation passager
    passengerQuarter: { type: String, required: true },     // quartier de départ (ex: "Médina Fall")
    destinationArea: { type: String, required: true },       // zone d'arrivée (ex: "Plateau")

    // Options
    hasLuggage: { type: Boolean, default: false },

    // Prix total = seats * pricePerSeat du trip
    price: { type: Number, required: true, min: 0 },

    // Statut de la réservation
    status: {
      type: String,
      enum: [
        'pending',          // en attente de confirmation chauffeur
        'confirmed',        // chauffeur a accepté
        'refused',          // chauffeur a refusé
        'cancelled',        // passager a annulé
        'completed',        // trajet terminé
        'no_show',          // passager absent
      ],
      default: 'pending',
    },

    // Détails annulation/refus
    cancelReason: String,
    refusedReason: String,

    // Notation par le passager après le trajet
    rating: {
      score: { type: Number, min: 1, max: 5 },
      comment: String,
    },

    // Infos passager snapshot (pour que le chauffeur voie même si profil change)
    passengerName: String,
    passengerPhone: String,

    // Timestamps spécifiques
    confirmedAt: Date,
    completedAt: Date,
    cancelledAt: Date,
  },
  { timestamps: true }
);

// Index pour requêtes fréquentes
bookingSchema.index({ trip: 1, status: 1 });
bookingSchema.index({ passenger: 1, status: 1 });
bookingSchema.index({ driver: 1, status: 1 });
bookingSchema.index({ trip: 1, passenger: 1 }, { unique: true }); // 1 booking par passager par trip

module.exports = mongoose.model('Booking', bookingSchema);
