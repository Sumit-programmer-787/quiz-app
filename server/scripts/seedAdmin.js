/**
 * Run with: node scripts/seedAdmin.js
 * Creates (or promotes) an admin account from env vars / CLI args, since the
 * public registration endpoint deliberately never issues the 'admin' role.
 *
 * Usage:
 *   ADMIN_EMAIL=admin@quiz.app ADMIN_PASSWORD=changeme123 node scripts/seedAdmin.js
 */
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../src/models/User');

async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL || 'admin@quiz.app';
  const password = process.env.ADMIN_PASSWORD || 'admin12345';
  const displayName = process.env.ADMIN_NAME || 'Quiz Admin';

  await mongoose.connect(process.env.MONGO_URI);

  let account = await User.findOne({ email });
  if (account) {
    account.role = 'admin';
    await account.save();
    console.log(`Existing account ${email} promoted to admin.`);
  } else {
    const passwordHash = await User.hashPassword(password);
    account = await User.create({ displayName, email, passwordHash, role: 'admin' });
    console.log(`Admin account created: ${email} / ${password}`);
  }

  await mongoose.disconnect();
}

seedAdmin().catch((err) => {
  console.error('Seeding failed:', err);
  process.exit(1);
});
