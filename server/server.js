import http from 'http';
import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { config } from './config/environment.js';
import { initSocket } from './sockets/socketHandler.js';

const startServer = async () => {
  try {
    console.log('[Server] Initializing SkillBridge backend service...');

    // 1. Connect to Database
    await connectDB();

    // 2. Create HTTP server & initialize Socket.IO
    const httpServer = http.createServer(app);
    initSocket(httpServer);

    // 3. Start listening on configured port (default 5000)
    httpServer.listen(config.port, () => {
      console.log(`===================================================`);
      console.log(` SkillBridge Backend Server running on port ${config.port}`);
      console.log(` Environment: ${config.nodeEnv}`);
      console.log(` Health Check: http://localhost:${config.port}/api/health`);
      console.log(` Socket.IO: Initialized & listening for connections`);
      console.log(`===================================================`);
    });

    // Graceful shutdown handling
    const shutdown = async (signal) => {
      console.log(`\n[Server] Received ${signal}. Starting graceful shutdown...`);
      httpServer.close(async () => {
        console.log('[Server] HTTP and WebSocket listeners closed.');
        await disconnectDB();
        console.log('[Server] Graceful shutdown complete. Exiting.');
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));

  } catch (err) {
    console.error('[Server] Critical failure during startup:', err);
    process.exit(1);
  }
};

startServer();
