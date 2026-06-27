const createApp = require('../src/app');
const connectDatabase = require('../src/config/db');

const app = createApp();

let isConnected = false;
async function ensureDbConnected() {
  if (!isConnected) {
    await connectDatabase();
    isConnected = true;
  }
}

module.exports = async (req, res) => {
  await ensureDbConnected();
  return app(req, res);
};