"use client";

import { useEffect, useState } from "react";
import { Bell, X, CheckCircle, XCircle, Calendar, MessageSquare } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { formatDistanceToNow } from "date-fns";

interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  jobTitle?: string;
  company?: string;
  isRead: boolean;
  createdAt: string;
}

export function NotificationModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);

  // Load on mount (so the unread badge is correct) and refresh whenever the panel opens.
  useEffect(() => {
    fetchNotifications();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/notifications?limit=20");
      const data = await res.json();
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch (error) {
      console.error("Failed to fetch notifications:", error);
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (id: string) => {
    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notificationId: id, isRead: true }),
      });
      setNotifications(
        notifications.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount(Math.max(0, unreadCount - 1));
    } catch (error) {
      console.error("Failed to mark as read:", error);
    }
  };

  const deleteNotification = async (id: string) => {
    try {
      await fetch(`/api/notifications?id=${id}`, { method: "DELETE" });
      setNotifications(notifications.filter((n) => n.id !== id));
    } catch (error) {
      console.error("Failed to delete notification:", error);
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case "selected":
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case "rejected":
        return <XCircle className="w-5 h-5 text-red-500" />;
      case "interview":
        return <Calendar className="w-5 h-5 text-blue-500" />;
      case "hiring_update":
        return <MessageSquare className="w-5 h-5 text-purple-500" />;
      default:
        return <Bell className="w-5 h-5 text-[var(--muted)]" />;
    }
  };

  const getNotificationColor = (type: string) => {
    switch (type) {
      case "selected":
        return "bg-green-50 dark:bg-green-500/10 border-green-200 dark:border-green-500/20";
      case "rejected":
        return "bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/20";
      case "interview":
        return "bg-blue-50 dark:bg-blue-500/10 border-blue-200 dark:border-blue-500/20";
      case "hiring_update":
        return "bg-purple-50 dark:bg-purple-500/10 border-purple-200 dark:border-purple-500/20";
      default:
        return "bg-[var(--surface-2)] border-[var(--border)]";
    }
  };

  return (
    <>
      {/* Notification Bell Button */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen(!isOpen)}
        className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-transparent hover:border-[var(--border)] hover:bg-[var(--surface-2)] transition-colors cursor-pointer"
      >
        <Bell className="w-[18px] h-[18px] text-[var(--text-2)]" />
        {unreadCount > 0 && (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 bg-[var(--danger)] text-white text-[10px] font-semibold rounded-full flex items-center justify-center ring-2 ring-[var(--surface)] tabular-nums"
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </motion.div>
        )}
      </motion.button>

      {/* Notification Modal */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 bg-black/10 dark:bg-black/40 backdrop-blur-[2px] z-40"
            />

            {/* Modal Panel */}
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              className="fixed top-[4.5rem] right-4 w-[calc(100vw-2rem)] sm:w-96 max-h-[600px] bg-[var(--surface)] rounded-2xl shadow-[var(--shadow-lg)] border border-[var(--border)] z-50 overflow-hidden flex flex-col"
            >
              {/* Header */}
              <div className="px-5 py-4 border-b border-[var(--border)] bg-[var(--surface)] flex items-center justify-between sticky top-0">
                <div>
                  <h2 className="text-[15px] font-semibold text-[var(--text)]">Notifications</h2>
                  {unreadCount > 0 && (
                    <p className="text-[11px] font-medium text-[var(--muted-2)]">
                      {unreadCount} unread
                    </p>
                  )}
                </div>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1 hover:bg-[var(--surface-3)] rounded-lg transition-colors"
                >
                  <X className="w-5 h-5 text-[var(--text-2)]" />
                </button>
              </div>

              {/* Notifications List */}
              <div className="overflow-y-auto flex-1">
                {loading ? (
                  <div className="p-6 text-center text-[var(--muted-2)]">Loading...</div>
                ) : notifications.length === 0 ? (
                  <div className="p-8 text-center">
                    <Bell className="w-10 h-10 text-[var(--muted)] mx-auto mb-3" />
                    <p className="text-[14px] font-bold text-[var(--text)]">No notifications</p>
                    <p className="text-[12px] text-[var(--muted-2)] mt-1">
                      You're all caught up!
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-[var(--border)]">
                    {notifications.map((notif) => (
                      <motion.div
                        key={notif.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        className={`p-4 border-l-4 ${getNotificationColor(notif.type)} hover:bg-opacity-75 transition-all cursor-pointer group`}
                        onClick={() => !notif.isRead && markAsRead(notif.id)}
                      >
                        <div className="flex items-start gap-3">
                          <div className="flex-shrink-0 mt-0.5">{getIcon(notif.type)}</div>

                          <div className="flex-1 min-w-0">
                            <h3 className="text-[13px] font-bold text-[var(--text)]">
                              {notif.title}
                            </h3>
                            <p className="text-[12px] text-[var(--muted-2)] mt-1 line-clamp-2">
                              {notif.message}
                            </p>
                            {notif.jobTitle && (
                              <p className="text-[11px] font-medium text-[var(--text)] mt-2">
                                {notif.jobTitle} at {notif.company}
                              </p>
                            )}
                            <p className="text-[10px] text-[var(--muted)] mt-2">
                              {formatDistanceToNow(new Date(notif.createdAt), {
                                addSuffix: true,
                              })}
                            </p>
                          </div>

                          {!notif.isRead && (
                            <div className="w-2 h-2 rounded-full bg-blue-500 flex-shrink-0 mt-1.5" />
                          )}

                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteNotification(notif.id);
                            }}
                            className="p-1 opacity-0 group-hover:opacity-100 hover:bg-black/10 dark:hover:bg-white/10 rounded transition-all"
                          >
                            <X className="w-4 h-4 text-[var(--muted)]" />
                          </button>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>

              {/* Footer */}
              {notifications.length > 0 && (
                <div className="p-4 border-t border-[var(--border)] text-center">
                  <button
                    onClick={fetchNotifications}
                    className="text-[12px] font-bold text-blue-500 hover:text-blue-600 transition-colors"
                  >
                    Refresh
                  </button>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
