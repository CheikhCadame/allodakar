/**
 * Seed script — crée 4 passagers + 4 chauffeurs + véhicules + trajets + bookings
 * Usage : node seed.js
 * ⚠️  Efface toutes les collections avant de seeder
 */
const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

const User = require('./models/User');
const Vehicle = require('./models/Vehicle');
const Trip = require('./models/Trip');
const Booking = require('./models/Booking');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/allo-dakar';

// ── 4 Passagers ──
const passengers = [
  { firstName: 'Moussa', lastName: 'Diop', phone: '771234501', password: 'passer123', roles: ['passenger'] },
  { firstName: 'Fatou', lastName: 'Ndiaye', phone: '771234502', password: 'passer123', roles: ['passenger'] },
  { firstName: 'Amadou', lastName: 'Sow', phone: '771234503', password: 'passer123', roles: ['passenger'] },
  { firstName: 'Aissatou', lastName: 'Ba', phone: '771234504', password: 'passer123', roles: ['passenger'] },
];

// ── 4 Chauffeurs ──
const drivers = [
  { firstName: 'Ibrahima', lastName: 'Fall', phone: '771234601', password: 'driver123', roles: ['passenger', 'driver'], licenseNumber: 'SN-DRV-001' },
  { firstName: 'Ousmane', lastName: 'Diallo', phone: '771234602', password: 'driver123', roles: ['passenger', 'driver'], licenseNumber: 'SN-DRV-002' },
  { firstName: 'Cheikh', lastName: 'Niang', phone: '771234603', password: 'driver123', roles: ['passenger', 'driver'], licenseNumber: 'SN-DRV-003' },
  { firstName: 'Mamadou', lastName: 'Sy', phone: '771234604', password: 'driver123', roles: ['passenger', 'driver'], licenseNumber: 'SN-DRV-004' },
];

// ── 4 Véhicules ──
const vehicles = [
  { make: 'Toyota', model: 'Corolla', plateNumber: 'DK 1234 AB', year: 2019, color: 'Blanc' },
  { make: 'Renault', model: 'Clio', plateNumber: 'TH 5678 CD', year: 2020, color: 'Gris' },
  { make: 'Peugeot', model: '308', plateNumber: 'DK 9012 EF', year: 2018, color: 'Noir' },
  { make: 'Toyota', model: 'Yaris', plateNumber: 'TH 3456 GH', year: 2021, color: 'Bleu' },
];

// ── Coordonnées ──
const THIES = [-16.9260, 14.7886];   // [lng, lat]
const DAKAR_PLATEAU = [-17.4467, 14.6928];
const PARCELLES = [-17.4280, 14.7620];
const RUFISQUE = [-17.2667, 14.7167];
const DIAMNIADIO = [-17.1833, 14.7500];

async function seed() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB');

    // Nettoyage
    await Promise.all([
      User.deleteMany({}),
      Vehicle.deleteMany({}),
      Trip.deleteMany({}),
      Booking.deleteMany({}),
    ]);
    console.log('Collections cleared');

    // Créer les passagers
    const createdPassengers = await User.create(passengers);
    console.log(`${createdPassengers.length} passagers créés`);

    // Créer les chauffeurs
    const createdDrivers = await User.create(drivers);
    console.log(`${createdDrivers.length} chauffeurs créés`);

    // Mettre les positions des chauffeurs (autour de Thiès)
    for (let i = 0; i < createdDrivers.length; i++) {
      await User.findByIdAndUpdate(createdDrivers[i]._id, {
        location: {
          type: 'Point',
          coordinates: [THIES[0] + (Math.random() - 0.5) * 0.02, THIES[1] + (Math.random() - 0.5) * 0.02],
        },
        rating: [4.5, 4.8, 4.2, 4.9][i],
        totalRatings: [12, 25, 8, 30][i],
      });
    }

    // Créer les véhicules
    for (let i = 0; i < vehicles.length; i++) {
      await Vehicle.create({
        driver: createdDrivers[i]._id,
        ...vehicles[i],
        isApproved: true,
      });
    }
    console.log(`${vehicles.length} véhicules créés`);

    // Créer des trajets
    const tripsData = [
      {
        driver: createdDrivers[0]._id,
        departure: { address: 'Gare routière Thiès', coordinates: { type: 'Point', coordinates: THIES } },
        destination: { address: 'Plateau, Dakar', coordinates: { type: 'Point', coordinates: DAKAR_PLATEAU } },
        totalSeats: 4, availableSeats: 3, pricePerSeat: 2500,
        isImmediate: true, status: 'active',
        totalBookings: 1, totalRevenue: 2500,
      },
      {
        driver: createdDrivers[1]._id,
        departure: { address: 'Hersent, Thiès', coordinates: { type: 'Point', coordinates: [THIES[0] + 0.005, THIES[1] - 0.003] } },
        destination: { address: 'Parcelles Assainies, Dakar', coordinates: { type: 'Point', coordinates: PARCELLES } },
        totalSeats: 4, availableSeats: 4, pricePerSeat: 2000,
        isImmediate: false, departureTime: getFutureDate(2),
        status: 'active',
      },
      {
        driver: createdDrivers[2]._id,
        departure: { address: 'Médina Fall, Thiès', coordinates: { type: 'Point', coordinates: [THIES[0] - 0.004, THIES[1] + 0.002] } },
        destination: { address: 'Rufisque', coordinates: { type: 'Point', coordinates: RUFISQUE } },
        totalSeats: 3, availableSeats: 1, pricePerSeat: 1500,
        isImmediate: true, status: 'active',
        totalBookings: 2, totalRevenue: 3000,
      },
      {
        driver: createdDrivers[3]._id,
        departure: { address: 'Randoulène, Thiès', coordinates: { type: 'Point', coordinates: [THIES[0] + 0.008, THIES[1] + 0.005] } },
        destination: { address: 'Diamniadio', coordinates: { type: 'Point', coordinates: DIAMNIADIO } },
        totalSeats: 4, availableSeats: 4, pricePerSeat: 1000,
        isImmediate: false, departureTime: getFutureDate(4),
        status: 'active',
      },
    ];

    const createdTrips = await Trip.create(tripsData);
    console.log(`${createdTrips.length} trajets créés`);

    // Créer des bookings de test
    const bookingsData = [
      {
        trip: createdTrips[0]._id,
        passenger: createdPassengers[0]._id,
        driver: createdDrivers[0]._id,
        seats: 1, passengerQuarter: 'Diakhao', destinationArea: 'Plateau',
        hasLuggage: false, price: 2500, status: 'confirmed',
        passengerName: 'Moussa Diop', passengerPhone: '771234501',
        confirmedAt: new Date(),
      },
      {
        trip: createdTrips[2]._id,
        passenger: createdPassengers[1]._id,
        driver: createdDrivers[2]._id,
        seats: 1, passengerQuarter: 'Grand Standing', destinationArea: 'Rufisque',
        hasLuggage: true, price: 1500, status: 'confirmed',
        passengerName: 'Fatou Ndiaye', passengerPhone: '771234502',
        confirmedAt: new Date(),
      },
      {
        trip: createdTrips[2]._id,
        passenger: createdPassengers[2]._id,
        driver: createdDrivers[2]._id,
        seats: 1, passengerQuarter: 'Nguinth', destinationArea: 'Rufisque',
        hasLuggage: false, price: 1500, status: 'pending',
        passengerName: 'Amadou Sow', passengerPhone: '771234503',
      },
    ];

    const createdBookings = await Booking.create(bookingsData);
    console.log(`${createdBookings.length} réservations créées`);

    // Résumé
    console.log('\n════════════════════════════════════');
    console.log('  SEED TERMINÉ');
    console.log('════════════════════════════════════');
    console.log('\n📱 Comptes passagers (mdp: passer123) :');
    createdPassengers.forEach((p) => console.log(`   ${p.firstName} ${p.lastName} — ${p.phone}`));
    console.log('\n🚗 Comptes chauffeurs (mdp: driver123) :');
    createdDrivers.forEach((d) => console.log(`   ${d.firstName} ${d.lastName} — ${d.phone}`));
    console.log('\n🗺️  Trajets actifs :');
    createdTrips.forEach((t) => console.log(`   ${t.departure.address} → ${t.destination.address} | ${t.pricePerSeat} FCFA | ${t.availableSeats}/${t.totalSeats} places`));
    console.log('');

  } catch (err) {
    console.error('Seed error:', err);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected');
  }
}

function getFutureDate(hours) {
  const d = new Date();
  d.setHours(d.getHours() + hours);
  return d;
}

seed();
