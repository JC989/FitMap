
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import session from 'express-session';
import cors from 'cors';

import authRouter from './routes/auth.js';
import gymsRouter from './routes/gyms.js';
import municipalEntitiesRouter from './routes/municipalEntities.js';
import usersRouter from './routes/users.js';
import equipmentTypesRouter from './routes/equipmentTypes.js';
import equipmentInventoryRouter from './routes/equipmentInventory.js';
import reviewsRouter from './routes/reviews.js';
import maintenanceRequestsRouter from './routes/maintenanceRequests.js';
import trainerBookingsRouter from './routes/trainerBookings.js';
import promotionsRouter from './routes/promotions.js';
import reportsRouter from './routes/reports.js';
import chatRouter from './routes/chat.js';

import {
  securityHeaders,
  protectOrigin,
  handleApiError
} from './middleware/security.js';

// Built React app (client/dist). It exists after `npm run build` in client,
// which the Dockerfile does. In local dev, Vite serves the frontend instead.
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDist = path.resolve(__dirname, '../client/dist');
const clientIndex = path.join(clientDist, 'index.html');

const isApiPath = (urlPath) =>
  urlPath === '/api' || urlPath.startsWith('/api/');

export function createApp({
  sessionStore,
  sessionSecret = process.env.SESSION_SECRET,
  secureCookies = process.env.NODE_ENV === 'production'
} = {}) {
  if (!sessionSecret) {
    throw new Error('SESSION_SECRET is required');
  }

  if (!sessionStore) {
    throw new Error('A session store is required');
  }

  const app = express();
  app.set('trust proxy', 1);

  app.use(cors({
    origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
    credentials: true
  }));

  app.disable('x-powered-by');

  app.use(securityHeaders);
  app.use('/api', protectOrigin);

  app.use(express.json({
    limit: '100kb'
  }));

  app.use(session({
    store: sessionStore,
    name: 'fitmap.sid',
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: secureCookies,
      sameSite: 'lax',
      maxAge: 24 * 60 * 60 * 1000
    }
  }));

  app.use('/api/auth', authRouter);
  app.use('/api/gyms', gymsRouter);
  app.use('/api/municipal-entities', municipalEntitiesRouter);
  app.use('/api/users', usersRouter);
  app.use('/api/equipment-types', equipmentTypesRouter);
  app.use('/api/inventory', equipmentInventoryRouter);
  app.use('/api/reviews', reviewsRouter);
  app.use('/api/maintenance-requests', maintenanceRequestsRouter);
  app.use('/api/trainer-bookings', trainerBookingsRouter);
  app.use('/api/promotions', promotionsRouter);
  app.use('/api/reports', reportsRouter);
  app.use('/api/chat', chatRouter);

  if (fs.existsSync(clientIndex)) {
    // One service for the website and the API (Render), so login cookies stay same-origin.
    // OpenStreetMap tiles need a Referer header, so website pages use a looser
    // referrer policy than the API's no-referrer.
    app.use((req, res, next) => {
      if (!isApiPath(req.path)) {
        res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
      }
      next();
    });

    app.use(express.static(clientDist));

    // Send page URLs like /explore or /gyms/3 to React Router
    app.use((req, res, next) => {
      if (req.method !== 'GET' || isApiPath(req.path)) {
        return next();
      }
      res.sendFile(clientIndex);
    });
  } else {
    app.get('/', (req, res) => {
      res.status(200).send(
        '<h1 style="text-align: center; margin-top: 50px;"> FitMap API is running! </h1>'
      );
    });
  }

  app.use(handleApiError);

  return app;
}
