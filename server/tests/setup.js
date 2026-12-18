import 'dotenv/config';

process.env.NODE_ENV = 'test';
process.env.PORT = '5001';
process.env.JWT_SECRET = 'test-jwt-secret-that-is-at-least-32-characters-long';
process.env.JWT_EXPIRES_IN = '1h';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/campusfix-test';

// MongoDB 8.3+ binaries can fail on some Windows machines; 7.0.x is widely compatible.
process.env.MONGOMS_VERSION = process.env.MONGOMS_VERSION || '7.0.14';
