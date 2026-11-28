import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { notificationService } from '../services/notificationService.js';
import { useSocket } from '../context/SocketContext.jsx';
import {
  Bell,
  CheckCheck,
  Clock,
  Sparkles,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2,
  ArrowRight,
  Filter,
  Check
} from 'lucide-react';

const NotificationsPage = () => {
  const { markAsRead, markAllAsRead, unreadCount } = useSocket();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('ALL');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const navigate = useNavigate();

  const fetchNotifications = async (targetPage = 1, tab = activeTab) => {
    setLoading(true);
    try {
      const params = { page: targetPage, limit: 15 };
      if (tab === 'UNREAD') params.unreadOnly = true;
      if (tab === 'PROPOSALS') params.type = 'PROPOSAL_RECEIVED';

      const res = await notificationService.getNotifications(params);
      if (res.success && res.data) {
        setNotifications(res.data.notifications || []);
        if (res.data.pagination) {
          setTotalPages(res.data.pagination.totalPages || 1);
          setPage(res.data.pagination.currentPage || 1);
        }
      }
    } catch (err) {
      console.error('Failed to load notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications(1, activeTab);
  }, [activeTab]);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setPage(1);
  };

  const handleNotificationClick = async (notif) => {
    if (!notif.isRead) {
      await markAsRead(notif._id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === notif._id ? { ...n, isRead: true } : n))
      );
    }
    const projId = notif.project?._id || notif.project;
    if (projId) {
      navigate(`/projects/${projId}`);
    }
  };

  const handleMarkOneRead = async (e, id) => {
    e.stopPropagation();
    await markAsRead(id);
    setNotifications((prev) =>
      prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
    );
  };

  const handleMarkAllRead = async () => {
    await markAllAsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const getIcon = (type) => {
    switch (type) {
      case 'PROPOSAL_RECEIVED':
        return <Sparkles className="w-5 h-5 text-amber-500" />;
      case 'PROPOSAL_ACCEPTED':
        return <CheckCircle2 className="w-5 h-5 text-emerald-500" />;
      case 'PROPOSAL_REJECTED':
        return <XCircle className="w-5 h-5 text-rose-500" />;
      case 'PROJECT_STATUS_UPDATED':
      case 'PROJECT_COMPLETED':
        return <AlertCircle className="w-5 h-5 text-indigo-500" />;
      default:
        return <Bell className="w-5 h-5 text-slate-500" />;
    }
  };

  const formatTime = (dateString) => {
    if (!dateString) return '';
    const diff = Date.now() - new Date(dateString).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-6 border-b border-slate-200 gap-4">
        <div>
          <div className="flex items-center space-x-3">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Notifications</h1>
            {unreadCount > 0 && (
              <span className="px-2.5 py-0.5 text-xs font-bold rounded-full bg-rose-50 text-rose-600 border border-rose-100">
                {unreadCount} unread
              </span>
            )}
          </div>
          <p className="text-sm text-slate-500 mt-1">Real-time updates regarding your projects, bids, and proposals</p>
        </div>

        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllRead}
            className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-sm transition"
          >
            <CheckCheck className="w-4 h-4 text-indigo-600" />
            <span>Mark All as Read</span>
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex space-x-2 border-b border-slate-200 pb-3">
        {[
          { label: 'All', value: 'ALL' },
          { label: 'Unread', value: 'UNREAD' },
          { label: 'Proposals', value: 'PROPOSALS' }
        ].map((tab) => (
          <button
            key={tab.value}
            onClick={() => handleTabChange(tab.value)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
              activeTab === tab.value
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Notifications List */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center space-y-3">
          <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
          <p className="text-xs text-slate-500 font-medium">Loading notifications...</p>
        </div>
      ) : notifications.length === 0 ? (
        <div className="py-20 bg-white rounded-2xl border border-slate-200 text-center p-8 space-y-3">
          <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
            <Bell className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-800">No Notifications</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {activeTab === 'UNREAD'
              ? 'You have caught up with all notifications.'
              : 'When you receive proposals, bids, or project status updates, they will appear here in real time.'}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 shadow-sm overflow-hidden">
          {notifications.map((notif) => (
            <div
              key={notif._id}
              onClick={() => handleNotificationClick(notif)}
              className={`p-5 hover:bg-slate-50 transition cursor-pointer flex items-start space-x-4 ${
                !notif.isRead ? 'bg-indigo-50/30' : ''
              }`}
            >
              <div className="p-3 rounded-2xl bg-slate-100 shrink-0 mt-0.5">
                {getIcon(notif.type)}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-2">
                  <p className={`text-sm ${!notif.isRead ? 'font-bold text-slate-900' : 'font-medium text-slate-700'}`}>
                    {notif.message}
                  </p>
                  {!notif.isRead && (
                    <span className="w-2 h-2 rounded-full bg-indigo-600 shrink-0" />
                  )}
                </div>

                <div className="flex items-center space-x-4 mt-2 text-xs text-slate-400">
                  <span className="flex items-center">
                    <Clock className="w-3.5 h-3.5 mr-1" />
                    {formatTime(notif.createdAt)}
                  </span>
                  {notif.project?.title && (
                    <span className="truncate max-w-xs text-slate-500">
                      Project: <strong className="text-slate-700">{notif.project.title}</strong>
                    </span>
                  )}
                </div>
              </div>

              <div className="shrink-0 flex items-center space-x-2">
                {!notif.isRead && (
                  <button
                    onClick={(e) => handleMarkOneRead(e, notif._id)}
                    title="Mark as read"
                    className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-slate-100 rounded-lg transition"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                )}
                <div className="text-slate-400">
                  <ArrowRight className="w-4 h-4" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-4">
          <button
            disabled={page <= 1}
            onClick={() => fetchNotifications(page - 1)}
            className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Previous
          </button>
          <span className="text-xs text-slate-500">
            Page {page} of {totalPages}
          </span>
          <button
            disabled={page >= totalPages}
            onClick={() => fetchNotifications(page + 1)}
            className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Next
          </button>
        </div>
      )}

    </div>
  );
};

export default NotificationsPage;
