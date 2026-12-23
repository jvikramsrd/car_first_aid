// Usage: npm run make-admin -- someone@example.com
import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import User from '../models/user.js';

const email = process.argv[2]?.toLowerCase();

try {
  if (!email) throw new Error('Usage: npm run make-admin -- <email>');
  await connectDB();
  const user = await User.findOneAndUpdate({ email }, { role: 'admin' });
  if (!user) throw new Error(`No account found for ${email}`);
  console.log(`${email} is now an admin`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
