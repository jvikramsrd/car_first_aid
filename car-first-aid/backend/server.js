import 'dotenv/config';
import app from './app.js';
import connectDB from './config/db.js';
import mongoose from 'mongoose';
import Logger from './utils/logger.js';

for (const name of ['MONGODB_URI', 'JWT_SECRET']) {
  if (!process.env[name]) {
    Logger.warn(`${name} is not set: accounts, history, mechanics and parts will be unavailable`);
  }
}

const port = process.env.PORT || 5000;
const server = app.listen(port, () => Logger.info(`Server running on port ${port}`));

server.on('error', (error) => {
  Logger.error(`Could not start the server: ${error.message}`);
  process.exit(1);
});

// Warm the connection up; requests retry it themselves if this fails.
if (process.env.MONGODB_URI) {
  connectDB()
    .then(() => Logger.info('MongoDB connected'))
    .catch((error) => Logger.error(`MongoDB connection failed: ${error.message}`));
}

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
  });
}
