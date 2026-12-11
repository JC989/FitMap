import './config/dotenv.js'; // Load environment variables from .env file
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

const app = express(); // Create an instance of the Express application
app.use(cors()); // Enable Cross-Origin Resource Sharing (CORS) for all routes
// Serve static files from the 'public' directory
app.use(express.json())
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

// Start the server and listen on port 3000
const PORT = process.env.PORT || 3000

//Listen for incoming requests
app.listen(PORT, () => {
    console.log(`Server listening on http://localhost:${PORT}`)
})
