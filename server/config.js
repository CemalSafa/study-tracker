// The ONLY server file that reads process.env (seed.js may read the connection string too).
// It reads the environment once, converts the values and exports one frozen object.
//
// Where the variables come from:
// - development: `npm run dev` starts Node with --env-file=.env (server/.env)
// - Docker Compose: compose.yaml passes them to the container (no .env inside the image)

const REQUIRED = ['MONGODB_URI'];

const missing = REQUIRED.filter((name) => !process.env[name]);
if (missing.length > 0) {
  console.error(`Missing required environment variable(s): ${missing.join(', ')}`);
  console.error('Copy server/.env.example to server/.env and fill it in (or set them in compose.yaml).');
  process.exit(1);
}

const port = Number(process.env.PORT ?? 3000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error(`PORT must be a whole number between 1 and 65535, got "${process.env.PORT}"`);
  process.exit(1);
}

const config = Object.freeze({
  port,
  mongodbUri: process.env.MONGODB_URI,
  nodeEnv: process.env.NODE_ENV ?? 'development',
});

export default config;
