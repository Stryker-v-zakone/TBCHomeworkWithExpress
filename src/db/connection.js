const mongoose = require('mongoose');

const DEFAULT_MONGODB_URI = 'mongodb://127.0.0.1:27017/tbc_homework';

/**
 * Connects Mongoose to the configured MongoDB database.
 */
async function connectDB(uri = process.env.MONGODB_URI || DEFAULT_MONGODB_URI) {
  await mongoose.connect(uri);
  return mongoose.connection;
}

/**
 * Gracefully closes the active Mongoose connection if open.
 */
async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

module.exports = { connectDB, disconnectDB };
