import mongoose from 'mongoose';

// _id is the SHA-256 of the token in the emailed link, as with sessions.
const passwordResetSchema = new mongoose.Schema({
  _id: String,
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } }
});

export default mongoose.model('PasswordReset', passwordResetSchema);
