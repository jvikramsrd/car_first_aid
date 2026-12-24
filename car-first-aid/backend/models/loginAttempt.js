import mongoose from 'mongoose';

// Counts password guesses and reset emails, see services/throttle.js. It lives in the database
// because serverless instances do not share memory.
const loginAttemptSchema = new mongoose.Schema({
  _id: String,
  count: { type: Number, required: true },
  expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } }
});

export default mongoose.model('LoginAttempt', loginAttemptSchema);
