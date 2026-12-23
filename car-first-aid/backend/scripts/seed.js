// Usage: npm run seed [-- --replace]
// Adds made-up mechanics and parts for development. Existing data is kept
// unless --replace is given.
import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import Mechanic from '../models/mechanic.js';
import Part from '../models/part.js';
import sampleMechanics from './sampleMechanics.js';
import sampleParts from './sampleParts.js';

const replace = process.argv.includes('--replace');

try {
  await connectDB();
  for (const [Model, samples] of [[Mechanic, sampleMechanics], [Part, sampleParts]]) {
    const name = Model.collection.name;
    if (replace) await Model.deleteMany();
    if (await Model.exists({})) {
      console.log(`${name}: already has data, left alone (use --replace to overwrite it)`);
    } else {
      console.log(`${name}: added ${(await Model.insertMany(samples)).length}`);
    }
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
