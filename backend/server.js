require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { connectDB } = require('./config/db');
const { errorHandler, notFound } = require('./middleware/errorHandler');

// Route imports
const authRoutes         = require('./routes/auth');
const leadsRoutes        = require('./routes/leads');
const clientsRoutes      = require('./routes/clients');
const applicationsRoutes = require('./routes/applications');
const tasksRoutes        = require('./routes/tasks');
const appointmentsRoutes = require('./routes/appointments');
const employeesRoutes    = require('./routes/employees');
const paymentsRoutes     = require('./routes/payments');
const campaignsRoutes    = require('./routes/campaigns');
const dashboardRoutes    = require('./routes/dashboard');
const usersRoutes        = require('./routes/users');

const app = express();

// ── MIDDLEWARE ────────────────────────────────────────────────────────────────
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Request logger (dev)
if (process.env.NODE_ENV === 'development') {
  app.use((req, _res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    next();
  });
}

// ── HEALTH CHECK ──────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'Victoria Visa CRM API', timestamp: new Date().toISOString() }));
app.get('/', (_req, res) => res.json({ message: '🛫 Victoria Visa Consultants CRM API v1.0', docs: '/health' }));

// ── ROUTES ────────────────────────────────────────────────────────────────────
app.use('/api/auth',         authRoutes);
app.use('/api/leads',        leadsRoutes);
app.use('/api/clients',      clientsRoutes);
app.use('/api/applications', applicationsRoutes);
app.use('/api/tasks',        tasksRoutes);
app.use('/api/appointments', appointmentsRoutes);
app.use('/api/employees',    employeesRoutes);
app.use('/api/payments',     paymentsRoutes);
app.use('/api/campaigns',    campaignsRoutes);
app.use('/api/dashboard',    dashboardRoutes);
app.use('/api/users',        usersRoutes);

// ── ERROR HANDLING ────────────────────────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

// ── START ─────────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;

// For local development - only start if this is the main module
if (require.main === module) {
  const start = async () => {
    await connectDB();

    // Start cron jobs
    if (process.env.NODE_ENV !== 'test') require('./cron');

    app.listen(PORT, () => {
      console.log(`\n🚀 Victoria Visa CRM API running on port ${PORT}`);
      console.log(`   Environment : ${process.env.NODE_ENV || 'development'}`);
      console.log(`   Frontend URL: ${process.env.FRONTEND_URL || 'http://localhost:3000'}`);
      console.log(`   Health check: http://localhost:${PORT}/health\n`);
    });
  };

  start().catch(err => {
    console.error('❌ Failed to start server:', err);
    process.exit(1);
  });
}

// Export for Vercel serverless
module.exports = app;
