
import './config/dotenv.js';
import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import { pool } from './config/database.js';
import { createApp } from './app.js';

if (!process.env.SESSION_SECRET) {
  throw new Error('SESSION_SECRET is required');
}

const PgSession = connectPgSimple(session);

const sessionStore = new PgSession({
  pool,
  createTableIfMissing: true
});

const app = createApp({
  sessionStore
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
