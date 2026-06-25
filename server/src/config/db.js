const mongoose = require('mongoose');

/**
 * Opens the MongoDB connection once at boot. We fail fast (exit the process)
 * if the database is unreachable, rather than letting the server start in a
 * half-working state where every route would 500 on first query.
 */
async function connectDatabase() {
  const connectionUri = process.env.MONGO_URI;

  if (!connectionUri) {
    throw new Error('MONGO_URI is not set — check your .env file');
  }

  mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB connection lost.');
  });

  await mongoose.connect(connectionUri);
  console.log(`MongoDB connected -> ${mongoose.connection.name}`);
}

module.exports = connectDatabase;
