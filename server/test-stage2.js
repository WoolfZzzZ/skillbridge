import http from 'http';
import app from './app.js';
import { config } from './config/environment.js';
import { connectDB, disconnectDB } from './config/db.js';
import { initSocket } from './sockets/socketHandler.js';
import { io as ClientIO } from 'socket.io-client';

async function testStage2() {
  console.log('--- Testing Stage 2: Backend + MongoDB + Socket.IO ---');
  let httpServer;
  let clientSocket;

  try {
    // 1. Test Database connection
    console.log('[Test 1] Connecting to MongoDB...');
    const conn = await connectDB();
    console.log(`[PASS] MongoDB connected successfully to ${conn.connection.name}`);

    // 2. Start HTTP server
    console.log('[Test 2] Starting HTTP Server & Socket.IO...');
    httpServer = http.createServer(app);
    initSocket(httpServer);

    const testPort = 5055; // Use dedicated test port to avoid collision
    await new Promise((resolve) => httpServer.listen(testPort, resolve));
    console.log(`[PASS] Server listening on port ${testPort}`);

    // 3. Test HTTP /api/health endpoint
    console.log('[Test 3] Testing GET /api/health endpoint...');
    const healthResponse = await fetch(`http://localhost:${testPort}/api/health`);
    const healthJson = await healthResponse.json();
    console.log('Health Response Status:', healthResponse.status);
    console.log('Health Response Body:', JSON.stringify(healthJson, null, 2));

    if (healthResponse.status === 200 && healthJson.data?.status === 'healthy' && healthJson.data?.database?.status === 'connected') {
      console.log('[PASS] GET /api/health returned healthy status and connected database!');
    } else {
      throw new Error('Health check response validation failed');
    }

    // 4. Test Socket.IO connection and Ping/Pong
    console.log('[Test 4] Testing Socket.IO connection and ping/pong handshake...');
    await new Promise((resolve, reject) => {
      clientSocket = ClientIO(`http://localhost:${testPort}`, {
        transports: ['websocket']
      });

      const timer = setTimeout(() => {
        reject(new Error('Socket.IO connection/ping timeout'));
      }, 5000);

      clientSocket.on('connect', () => {
        console.log(`[PASS] Client connected to Socket.IO with ID: ${clientSocket.id}`);
        clientSocket.emit('ping_server', { test: true });
      });

      clientSocket.on('pong_client', (data) => {
        console.log('[PASS] Received pong_client event from server:', data);
        clearTimeout(timer);
        resolve();
      });

      clientSocket.on('connect_error', (err) => {
        clearTimeout(timer);
        reject(err);
      });
    });

    console.log('--- ALL STAGE 2 TESTS PASSED SUCCESSFULLY! ---');
  } catch (error) {
    console.error('[FAIL] Stage 2 test failed:', error);
    process.exitCode = 1;
  } finally {
    if (clientSocket) clientSocket.disconnect();
    if (httpServer) {
      await new Promise((resolve) => httpServer.close(resolve));
      console.log('Test HTTP server closed');
    }
    await disconnectDB();
  }
}

testStage2();
