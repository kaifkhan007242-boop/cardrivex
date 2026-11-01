import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import vehicleRoutes from './routes/vehicleRoutes.js';
import pricingRoutes from './routes/pricingRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { isSupabaseConfigured } from './config/supabase.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Security & Middleware
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());

// Health Check Endpoint (Phase 1 Baseline)
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: "Taxi API is running",
    supabaseConnected: isSupabaseConfigured
  });
});

// Phase 2 Routes
app.use('/api/vehicles', vehicleRoutes);
app.use('/api/pricing', pricingRoutes);

// Error Handling Middlewares
app.use(notFoundHandler);
app.use(errorHandler);

// Start Server
app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
});

export default app;
