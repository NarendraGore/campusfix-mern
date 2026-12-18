import mongoose from 'mongoose';

let mongoServer;

function getDatabaseName(uri) {
  const withoutScheme = uri.replace(/^mongodb(?:\+srv)?:\/\//, '');
  const slashIndex = withoutScheme.indexOf('/');
  if (slashIndex === -1) return '';
  return withoutScheme.slice(slashIndex + 1).split('?')[0];
}

function assertSafeTestDatabase(uri) {
  const dbName = getDatabaseName(uri);
  if (dbName !== 'campusfix_test') {
    throw new Error(
      `Refusing to run tests against database "${dbName || '(none)'}". TEST_MONGO_URI must use the database name campusfix_test.`
    );
  }
}

export async function connectTestDB() {
  const externalUri = process.env.TEST_MONGO_URI;

  if (externalUri) {
    assertSafeTestDatabase(externalUri);
    await mongoose.connect(externalUri);
  } else {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
  }

  const models = Object.values(mongoose.models);
  await Promise.all(models.map((model) => model.init()));
}

export async function clearTestDB() {
  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
}

export async function disconnectTestDB() {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
}
