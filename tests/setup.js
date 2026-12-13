const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
let replSet;
jest.setTimeout(300000);
beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ binary: { version: '7.0.24' }, replSet: { count: 1 } });
  process.env.MONGO_URI = replSet.getUri();
  process.env.JWT_SECRET = 'test-secret-for-jest';
  await mongoose.connect(process.env.MONGO_URI);
});
afterEach(async () => {
  if (mongoose.connection.readyState !== 1) return;
  for (const collection of Object.values(mongoose.connection.collections)) await collection.deleteMany({});
});
afterAll(async () => {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  if (replSet) await replSet.stop();
});
