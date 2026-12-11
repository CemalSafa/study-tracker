// server.js is the entry point: connect to MongoDB first, then start listening.
// If the connection fails, the process exits with a non-zero code instead of
// running an API that cannot reach its database.

import mongoose from 'mongoose';
import app from './app.js';
import config from './config.js';

try {
  await mongoose.connect(config.mongodbUri);
  console.log('Connected to MongoDB');
} catch (err) {
  console.error('Could not connect to MongoDB:', err.message);
  process.exit(1);
}

// 0.0.0.0 = listen on every network interface, so other containers
// (nginx) can reach the API, not only the container itself.
app.listen(config.port, '0.0.0.0', () => {
  console.log(`API listening on port ${config.port} (${config.nodeEnv})`);
});
