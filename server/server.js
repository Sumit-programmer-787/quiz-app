require('dotenv').config();
const createApp = require('./src/app');
const connectDatabase = require('./src/config/db');

const PORT = process.env.PORT || 5000;

async function start() {
  try {
    await connectDatabase();
    const app = createApp();
    app.listen(PORT, () => console.log(`API listening on port ${PORT}`));
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

start();
