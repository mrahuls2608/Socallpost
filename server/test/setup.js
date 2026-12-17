import mongoose from 'mongoose';
import { beforeAll, afterAll } from 'vitest';
import { connectDb } from '../src/lib/db.js';

beforeAll(async () => {
  await connectDb(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/socallpost_test');
  await mongoose.connection.db.dropDatabase();
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
});

afterAll(async () => {
  await mongoose.disconnect();
});
