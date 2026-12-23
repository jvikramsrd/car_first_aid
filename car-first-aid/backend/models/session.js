import mongoose from 'mongoose';

// _id is the SHA-256 of the token in the visitor's cookie, so a leaked copy of
// this collection cannot be used to log in.
const sessionSchema = new mongoose.Schema({
  _id: String,
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  // MongoDB removes the session at this time.
  expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } }
});

export default mongoose.model('Session', sessionSchema);
