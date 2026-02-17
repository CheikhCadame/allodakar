const Trip = require('../models/Trip');
const Booking = require('../models/Booking');
const { sendPushToMany, sendPushNotification } = require('../utils/sendPushNotification');

const AUTO_COMPLETE_MINUTES = 60; // 1 heure après le départ

/**
 * Auto-départ : si l'heure de départ est passée, le trajet démarre tout seul
 */
async function autoDepartTrips() {
  try {
    const now = new Date();

    const tripsToDepart = await Trip.find({
      status: { $in: ['active', 'full'] },
      departureTime: { $lte: now },
    });

    for (const trip of tripsToDepart) {
      trip.status = 'departed';
      trip.startTime = now;
      await trip.save();

      // Notif aux passagers
      const activeBookings = await Booking.find({
        trip: trip._id,
        status: { $in: ['pending', 'confirmed'] },
      }).select('passenger');
      const passengerIds = activeBookings.map((b) => b.passenger);

      if (passengerIds.length) {
        sendPushToMany(
          passengerIds,
          'Trajet démarré',
          'Le chauffeur est en route ! Bon voyage.',
          { type: 'trip_departed' }
        );
      }

      // Notif au chauffeur
      sendPushNotification(
        trip.driver.toString(),
        'Trajet démarré automatiquement',
        "C'est l'heure ! Votre trajet a démarré automatiquement.",
        { type: 'trip_auto_departed' }
      );

      console.log(`[Auto-depart] Trip ${trip._id} démarré automatiquement (heure prévue: ${trip.departureTime})`);
    }

    if (tripsToDepart.length > 0) {
      console.log(`[Auto-depart] ${tripsToDepart.length} trajet(s) démarré(s)`);
    }
  } catch (err) {
    console.error('[Auto-depart] Erreur:', err.message);
  }
}

/**
 * Auto-complétion : si un trajet est en route depuis plus d'1h, il se termine tout seul
 */
async function autoCompleteTrips() {
  try {
    const cutoff = new Date(Date.now() - AUTO_COMPLETE_MINUTES * 60 * 1000);

    const expiredTrips = await Trip.find({
      status: 'departed',
      startTime: { $lte: cutoff },
    });

    for (const trip of expiredTrips) {
      const activeBookings = await Booking.find({
        trip: trip._id,
        status: { $in: ['pending', 'confirmed'] },
      }).select('passenger');
      const passengerIds = activeBookings.map((b) => b.passenger);

      trip.status = 'completed';
      trip.endTime = new Date();
      await trip.save();

      await Booking.updateMany(
        { trip: trip._id, status: { $in: ['pending', 'confirmed'] } },
        { status: 'completed', completedAt: new Date() }
      );

      if (passengerIds.length) {
        sendPushToMany(
          passengerIds,
          'Trajet terminé',
          "Vous êtes arrivé ! N'oubliez pas de noter votre chauffeur.",
          { type: 'trip_completed' }
        );
      }

      sendPushNotification(
        trip.driver.toString(),
        'Trajet terminé automatiquement',
        'Votre trajet a été finalisé automatiquement après 1h de route.',
        { type: 'trip_auto_completed' }
      );

      console.log(`[Auto-complete] Trip ${trip._id} terminé automatiquement`);
    }

    if (expiredTrips.length > 0) {
      console.log(`[Auto-complete] ${expiredTrips.length} trajet(s) terminé(s)`);
    }
  } catch (err) {
    console.error('[Auto-complete] Erreur:', err.message);
  }
}

/**
 * Job principal — tourne toutes les 60 secondes
 */
function runJobs() {
  autoDepartTrips();
  autoCompleteTrips();
}

function startAutoCompleteJob() {
  console.log(`[Jobs] Démarré — auto-départ à l'heure prévue, auto-complétion après ${AUTO_COMPLETE_MINUTES}min`);
  setInterval(runJobs, 60 * 1000);
  runJobs();
}

module.exports = { startAutoCompleteJob };
