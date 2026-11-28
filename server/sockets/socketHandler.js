import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { config } from '../config/environment.js';

let ioInstance = null;

export const initSocket = (server) => {
  const io = new Server(server, {
    cors: {
      origin: config.clientUrl,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
      credentials: true
    },
    pingTimeout: 30000,
    pingInterval: 15000
  });

  // JWT Handshake Authentication Middleware
  io.use((socket, next) => {
    const token =
      socket.handshake.auth?.token ||
      socket.handshake.headers?.authorization?.replace(/^Bearer\s+/i, '');

    if (!token) {
      socket.user = null;
      return next();
    }

    try {
      const decoded = jwt.verify(token, config.jwtSecret);
      socket.user = decoded;
      next();
    } catch (err) {
      return next(new Error('Authentication error: Invalid or expired token'));
    }
  });

  io.on('connection', (socket) => {
    // Authenticated users automatically join their personal room
    if (socket.user && socket.user.id) {
      const userRoom = `user:${socket.user.id}`;
      socket.join(userRoom);
    }

    // Room subscription for active project monitoring
    socket.on('join_project', (projectId) => {
      if (projectId) {
        socket.join(`project:${projectId}`);
      }
    });

    socket.on('leave_project', (projectId) => {
      if (projectId) {
        socket.leave(`project:${projectId}`);
      }
    });

    // Ping / Pong diagnostics
    socket.on('ping_server', (data) => {
      socket.emit('pong_client', {
        ...data,
        userId: socket.user?.id || null,
        serverTime: new Date().toISOString()
      });
    });

    socket.on('disconnect', (reason) => {
      // Disconnect cleanly handled
    });
  });

  ioInstance = io;
  return io;
};

export const getIO = () => {
  if (!ioInstance) {
    throw new Error('Socket.IO is not initialized! Call initSocket(server) first.');
  }
  return ioInstance;
};

export const emitToUser = (userId, eventName, payload) => {
  if (ioInstance && userId) {
    ioInstance.to(`user:${userId.toString()}`).emit(eventName, payload);
    // Also emit as a generic notification if event is notification-bearing
    if (payload?.notification) {
      ioInstance.to(`user:${userId.toString()}`).emit('new_notification', payload.notification);
    }
  }
};

export const emitToProject = (projectId, eventName, payload) => {
  if (ioInstance && projectId) {
    ioInstance.to(`project:${projectId.toString()}`).emit(eventName, payload);
  }
};

export const resetSocketForTesting = () => {
  ioInstance = null;
};

export default {
  initSocket,
  getIO,
  emitToUser,
  emitToProject,
  resetSocketForTesting
};
