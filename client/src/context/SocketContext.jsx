import React, { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext.jsx';
import { useToast } from './ToastContext.jsx';
import { notificationService } from '../services/notificationService.js';

const SocketContext = createContext(null);

const SOCKET_SERVER_URL = import.meta.env.VITE_API_URL
  ? import.meta.env.VITE_API_URL.replace('/api', '')
  : 'http://localhost:5000';

export const SocketProvider = ({ children }) => {
  const { user, token, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const socketRef = useRef(null);

  // Fetch initial notifications and unread count
  const refreshNotifications = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const res = await notificationService.getNotifications({ limit: 10 });
      if (res.success && res.data) {
        setNotifications(res.data.notifications || []);
        setUnreadCount(res.data.unreadCount || 0);
      }
    } catch (err) {
      console.warn('Failed to load notifications:', err);
    }
  }, [isAuthenticated]);

  const markAsRead = useCallback(async (notificationId) => {
    try {
      const res = await notificationService.markAsRead(notificationId);
      if (res.success) {
        setNotifications((prev) =>
          prev.map((n) => (n._id === notificationId ? { ...n, isRead: true } : n))
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
    } catch (err) {
      console.error('Error marking notification as read:', err);
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    try {
      const res = await notificationService.markAllAsRead();
      if (res.success) {
        setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
        setUnreadCount(0);
      }
    } catch (err) {
      console.error('Error marking all notifications as read:', err);
    }
  }, []);

  // Manage socket connection lifecycle
  useEffect(() => {
    if (!isAuthenticated || !token) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
        setSocket(null);
        setIsConnected(false);
      }
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    refreshNotifications();

    const newSocket = io(SOCKET_SERVER_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
      reconnectionDelay: 2000
    });

    socketRef.current = newSocket;
    setSocket(newSocket);

    newSocket.on('connect', () => {
      setIsConnected(true);
    });

    newSocket.on('disconnect', (reason) => {
      setIsConnected(false);
    });

    newSocket.on('connect_error', (err) => {
      console.warn('Socket connection error:', err.message);
      setIsConnected(false);
    });

    // Real-Time Event Handlers

    // 1. Client receives a new proposal
    newSocket.on('new_proposal', (data) => {
      setUnreadCount((prev) => prev + 1);
      if (data.notification) {
        setNotifications((prev) => [data.notification, ...prev]);
      }
      toast.info(
        data.notification?.message || `A new proposal was submitted for "${data.projectTitle}"`,
        'New Proposal Received',
        {
          link: data.proposal?.project ? `/projects/${data.proposal.project}` : `/marketplace`,
          type: 'proposal'
        }
      );
    });

    // 2. Freelancer proposal accepted
    newSocket.on('proposal_accepted', (data) => {
      setUnreadCount((prev) => prev + 1);
      if (data.notification) {
        setNotifications((prev) => [data.notification, ...prev]);
      }
      toast.success(
        data.notification?.message || `Congratulations! Your proposal for "${data.project?.title}" was accepted!`,
        'Proposal Accepted! 🎉',
        {
          link: data.project?._id ? `/projects/${data.project._id}` : `/proposals/my`,
          type: 'success'
        }
      );
    });

    // 3. Freelancer proposal rejected
    newSocket.on('proposal_rejected', (data) => {
      setUnreadCount((prev) => prev + 1);
      if (data.notification) {
        setNotifications((prev) => [data.notification, ...prev]);
      }
      toast.info(
        data.notification?.message || `Your proposal for "${data.project?.title}" was not selected.`,
        'Proposal Update',
        {
          link: `/proposals/my`,
          type: 'info'
        }
      );
    });

    // 4. Project status change
    newSocket.on('project_status_changed', (data) => {
      setUnreadCount((prev) => prev + 1);
      if (data.notification) {
        setNotifications((prev) => [data.notification, ...prev]);
      }
      toast.info(
        data.message || `Project status changed to ${data.status}`,
        'Project Status Updated',
        {
          link: data.projectId ? `/projects/${data.projectId}` : `/marketplace`,
          type: 'info'
        }
      );
    });

    // 5. Work submitted deliverables
    newSocket.on('work_submitted', (data) => {
      setUnreadCount((prev) => prev + 1);
      if (data.notification) {
        setNotifications((prev) => [data.notification, ...prev]);
      }
      toast.info(
        data.notification?.message || `Work deliverables submitted for "${data.projectTitle}"`,
        'Deliverables Handed Over',
        {
          link: `/projects/${data.projectId}`,
          type: 'proposal'
        }
      );
    });

    return () => {
      newSocket.disconnect();
      socketRef.current = null;
      setSocket(null);
      setIsConnected(false);
    };
  }, [isAuthenticated, token, refreshNotifications, toast]);

  return (
    <SocketContext.Provider
      value={{
        socket,
        isConnected,
        notifications,
        unreadCount,
        markAsRead,
        markAllAsRead,
        refreshNotifications
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};

export default SocketContext;
