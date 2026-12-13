import './config/dotenv.js'; // Load environment variables from .env file
import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import { pool } from './config/database.js';
import authRouter from './routes/auth.js';
import express from 'express';
import gymsRouter from './routes/gyms.js'; // Import the gyms router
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
import cors from 'cors';
import {
  securityHeaders,
  protectOrigin,
  handleApiError
} from './middleware/security.js';


const app = express();
const PgSession = connectPgSimple(session);

if (!process.env.SESSION_SECRET) {
  throw new Error('SESSION_SECRET is required');
}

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
  store: new PgSession({
    pool,
    createTableIfMissing: true
  }),
  name: 'fitmap.sid',
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 24 * 60 * 60 * 1000
  }
}));
app.use('/api/auth', authRouter);
app.use('/api/gyms', gymsRouter)
app.use('/api/municipal-entities', municipalEntitiesRouter)
app.use('/api/users', usersRouter)
app.use('/api/equipment-types', equipmentTypesRouter)
app.use('/api/inventory', equipmentInventoryRouter)
app.use('/api/reviews', reviewsRouter)
app.use('/api/maintenance-requests', maintenanceRequestsRouter)
app.use('/api/trainer-bookings', trainerBookingsRouter)
app.use('/api/promotions', promotionsRouter)
app.use('/api/reports', reportsRouter)
app.use('/api/chat', chatRouter)

// Define a route for the root URL
app.get('/', (req, res) => {
    res.status(200).send('<h1 style="text-align: center; margin-top: 50px;"> FitMap API is running! </h1>')
})

// Return sanitized errors for all API routes
app.use(handleApiError);

// Start the server and listen on port 3000
const PORT = process.env.PORT || 3000

//Listen for incoming requests
app.listen(PORT, () => {
    console.log(`Server listening on http://localhost:${PORT}`)
})
