/**
 * Seed script — crée des passagers + chauffeurs + véhicules (PAS de trajets)
 * Les trajets sont créés automatiquement par le premier passager qui réserve
 * Usage : node seed.js
 */
const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

const User = require('./models/User');
const Vehicle = require('./models/Vehicle');
const Trip = require('./models/Trip');
const Booking = require('./models/Booking');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/allo-dakar';

// ── Passagers ──
const passengers = [
  { firstName: 'Moussa', lastName: 'Diop', phone: '775555555', password: 'passager1', roles: ['passenger'] },
  { firstName: 'Fatou', lastName: 'Ndiaye', phone: '775555556', password: 'passager2', roles: ['passenger'] },
  { firstName: 'Amadou', lastName: 'Sow', phone: '775555557', password: 'passager3', roles: ['passenger'] },
  { firstName: 'Aissatou', lastName: 'Ba', phone: '775555558', password: 'passager4', roles: ['passenger'] },
];

// ── Chauffeurs ──
const drivers = [
  { firstName: 'Ibrahima', lastName: 'Fall', phone: '771111111', password: 'chauffeur1', roles: ['passenger', 'driver'], licenseNumber: 'SN-DRV-001' },
  { firstName: 'Ousmane', lastName: 'Diallo', phone: '771111112', password: 'chauffeur2', roles: ['passenger', 'driver'], licenseNumber: 'SN-DRV-002' },
  { firstName: 'Cheikh', lastName: 'Niang', phone: '771111113', password: 'chauffeur3', roles: ['passenger', 'driver'], licenseNumber: 'SN-DRV-003' },
  { firstName: 'Mamadou', lastName: 'Sy', phone: '771111114', password: 'chauffeur4', roles: ['passenger', 'driver'], licenseNumber: 'SN-DRV-004' },
];

// ── Véhicules ──
const vehicles = [
  { make: 'Toyota', model: 'Corolla', plateNumber: 'DK 1234 AB', year: 2019, color: 'Blanc' },
  { make: 'Renault', model: 'Clio', plateNumber: 'TH 5678 CD', year: 2020, color: 'Gris' },
  { make: 'Peugeot', model: '308', plateNumber: 'DK 9012 EF', year: 2018, color: 'Noir' },
  { make: 'Toyota', model: 'Yaris', plateNumber: 'TH 3456 GH', year: 2021, color: 'Bleu' },
];

const THIES = [-16.9260, 14.7886];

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

    // Résumé
    console.log('\n════════════════════════════════════');
    console.log('  SEED TERMINÉ — AlloDakar');
    console.log('════════════════════════════════════');
    console.log('\nComptes passagers :');
    createdPassengers.forEach((p) => console.log(`   ${p.firstName} ${p.lastName} — ${p.phone} / ${passengers.find(pp => pp.phone === p.phone).password}`));
    console.log('\nComptes chauffeurs :');
    createdDrivers.forEach((d) => console.log(`   ${d.firstName} ${d.lastName} — ${d.phone} / ${drivers.find(dd => dd.phone === d.phone).password}`));
    console.log('\nPrix fixe : 5 000 FCFA / place');
    console.log('Trajet : Thiès → Dakar (créé automatiquement par le 1er passager)');
    console.log('');

  } catch (err) {
    console.error('Seed error:', err);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected');
  }
}

seed();
