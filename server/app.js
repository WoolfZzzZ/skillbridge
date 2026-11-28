import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { config } from './config/environment.js';
import { sendSuccess } from './utils/apiResponse.js';
import { notFoundHandler, errorHandler } from './middleware/errorMiddleware.js';
import authRoutes from './routes/authRoutes.js';
import projectRoutes from './routes/projectRoutes.js';
import proposalRoutes from './routes/proposalRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import { securityHeaders, createRateLimiter } from './middleware/securityMiddleware.js';

const app = express();

// Security Headers
app.use(securityHeaders);

// CORS & Body Parsing
app.use(cors({
  origin: config.clientUrl,
  credentials: true
}));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Auth Rate Limiting (100 requests per 15m)
const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 100,
  message: 'Too many authentication attempts, please try again in 15 minutes.'
});
app.use('/api/auth', authLimiter);

// Health Check Endpoint
app.get('/api/health', (req, res) => {
  const dbState = mongoose.connection.readyState;
  const dbStates = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting'
  };

  return sendSuccess(res, {
    project: 'SkillBridge — Freelance Project Marketplace API',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    environment: config.nodeEnv,
    database: {
      status: dbStates[dbState] || 'unknown',
      host: mongoose.connection.host || 'none',
      name: mongoose.connection.name || 'none'
    },
    uptime: Math.floor(process.uptime()) + ' seconds'
  }, 'SkillBridge API is healthy and operational');
});

// Root welcome endpoint
app.get('/', (req, res) => {
  return sendSuccess(res, {
    project: 'SkillBridge — Freelance Project Marketplace API',
    version: '1.0.0',
    documentation: '/api/docs',
    health: '/api/health'
  }, 'Welcome to SkillBridge API');
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/proposals', proposalRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/dashboard', dashboardRoutes);

// Global 404 & Error Handlers
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
