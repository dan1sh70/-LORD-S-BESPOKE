import mongoose from 'mongoose';
import dotenv from 'dotenv';
import fs from 'fs';
import os from 'os';
import path from 'path';
import app from './app.js';
import User from './models/User.js';
import { seedDatabase } from './utils/seed.js';

dotenv.config();

const connectAndBootstrap = async () => {
  const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/tailor_erp';
  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 2500 });
    console.log('MongoDB connected successfully to ERP Core');
  } catch (err) {
    if (process.env.NODE_ENV === 'production') {
      console.error('MongoDB connection error:', err);
      process.exit(1);
    }
    console.warn('Local MongoDB unavailable; starting in-memory MongoDB for dev session...');
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    let systemBinary = process.env.MONGOMS_SYSTEM_BINARY;
    if (!systemBinary) {
      const cacheDir = path.join(os.homedir(), '.cache', 'mongodb-binaries');
      if (fs.existsSync(cacheDir)) {
        const cached = fs.readdirSync(cacheDir).find((f) => f.startsWith('mongod-') && f.endsWith('.exe'));
        if (cached) systemBinary = path.join(cacheDir, cached);
      }
    }
    const memoryServer = await MongoMemoryServer.create(
      systemBinary ? { binary: { systemBinary } } : undefined
    );
    await mongoose.connect(memoryServer.getUri());
    console.log('In-memory MongoDB connected');
  }

  const userCount = await User.countDocuments();
  if (userCount === 0) {
    console.log('Empty database detected — seeding 21 demo personas & initial ERP data...');
    await seedDatabase({ exitOnComplete: false, skipConnect: true });
  }
};

const PORT = process.env.PORT || 5000;
connectAndBootstrap().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
});
