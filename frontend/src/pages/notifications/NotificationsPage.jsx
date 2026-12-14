import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Bell, Check, CheckCheck, Trash2 } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Select from '../../components/common/Select';
import EmptyState from '../../components/common/EmptyState';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { NOTIFICATION_TYPES } from '../../data/notificationsData';
import {
  deleteNotification,
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../services/notificationService';
import { formatDateTime } from '../../utils/formatters';

export default function NotificationsPage() {
  const outletContext = useOutletContext();
  const syncLayoutNotifications = outletContext?.setNotifications;
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [readFilter, setReadFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('');
  const [deletingNotif, setDeletingNotif] = useState(null);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getNotifications({ limit: 50 });
      const loaded = res.notifications || [];
      setNotifications(loaded);
      syncLayoutNotifications?.(loaded);
    } catch (err) {
      setError(err?.message || 'Failed to load notifications.');
    } finally {
      setLoading(false);
    }
  }, [syncLayoutNotifications]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const filteredNotifications = useMemo(() => {
    return notifications.filter((n) => {
      const matchesRead =
        readFilter === 'all' ||
        (readFilter === 'unread' && !n.isRead) ||
        (readFilter === 'read' && n.isRead);
      const matchesType = !typeFilter || n.type === typeFilter;
      return matchesRead && matchesType;
    });
  }, [notifications, readFilter, typeFilter]);

  const handleMarkRead = async (id) => {
    try {
      await markNotificationRead(id);
      const markOne = (prev) =>
        prev.map((n) => ((n._id || n.id) === id ? { ...n, isRead: true } : n));
      setNotifications(markOne);
      syncLayoutNotifications?.(markOne);
    } catch (err) {
      setError(err?.message || 'Unable to update notification.');
    }
  };

  const markAllRead = async () => {
    try {
      await markAllNotificationsRead();
      const markAll = (prev) => prev.map((n) => ({ ...n, isRead: true }));
      setNotifications(markAll);
      syncLayoutNotifications?.(markAll);
    } catch (err) {
      setError(err?.message || 'Unable to mark all notifications as read.');
    }
  };

  const handleDelete = async () => {
    if (!deletingNotif) return;
    const id = deletingNotif._id || deletingNotif.id;
    try {
      await deleteNotification(id);
      const removeOne = (prev) => prev.filter((n) => (n._id || n.id) !== id);
      setNotifications(removeOne);
      syncLayoutNotifications?.(removeOne);
      setDeletingNotif(null);
    } catch (err) {
      setError(err?.message || 'Unable to delete notification.');
      setDeletingNotif(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        subtitle={`Intent alerts, pipeline updates, and task reminders (${unreadCount} unread).`}
        actions={
          <Button
            variant="secondary"
            size="sm"
            icon={CheckCheck}
            onClick={markAllRead}
            disabled={unreadCount === 0}
          >
            Mark All as Read
          </Button>
        }
      />

      <Card noPadding>
        <div className="p-4 border-b border-[#EDF2F7] dark:border-[#263449] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {[
              { id: 'all', label: `All (${notifications.length})` },
              { id: 'unread', label: `Unread (${unreadCount})` },
              { id: 'read', label: `Read (${notifications.length - unreadCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setReadFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  readFilter === tab.id
                    ? 'bg-[#5B5CE2] dark:bg-[#818CF8] text-white dark:text-[#0B1120]'
                    : 'bg-[#F1F5F9] dark:bg-[#1B2940] text-[#475569] dark:text-[#CBD5E1] hover:bg-[#E2E8F0] dark:hover:bg-[#263449]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="w-full sm:w-52">
            <Select
              aria-label="Filter by notification type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              placeholder="All Types"
              options={NOTIFICATION_TYPES}
            />
          </div>
        </div>

        {error && (
          <div className="mx-4 mt-4 rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-[#FB7185]">
            {error}
          </div>
        )}

        {loading ? (
          <div className="py-12">
            <LoadingSpinner label="Loading notifications..." />
          </div>
        ) : filteredNotifications.length > 0 ? (
          <div className="divide-y divide-[#EDF2F7] dark:divide-[#263449]">
            {filteredNotifications.map((notif) => (
              <div
                key={notif._id || notif.id}
                className={`px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                  notif.isRead ? 'bg-white dark:bg-[#151F32]' : 'bg-brand-50/40 dark:bg-[#252B55]/45'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                      notif.isRead ? 'bg-[#F1F5F9] dark:bg-[#1B2940] text-[#64748B] dark:text-[#94A3B8]' : 'bg-[#EEF2FF] dark:bg-[#252B55] text-[#5B5CE2] dark:text-[#818CF8]'
                    }`}
                  >
                    <Bell className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      {!notif.isRead && (
                        <span className="w-2 h-2 rounded-full bg-[#5B5CE2] dark:bg-[#818CF8]" aria-label="Unread" />
                      )}
                      <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{notif.title}</h3>
                      <Badge variant={notif.type === 'Task Due' ? 'danger' : notif.type === 'High Intent' ? 'success' : 'primary'}>
                        {notif.type}
                      </Badge>
                    </div>
                    <p className="text-xs text-[#475569] dark:text-[#CBD5E1] mt-1">{notif.description}</p>
                    <p className="text-[11px] text-[#94A3B8] dark:text-[#64748B] mt-1.5 tabular-nums">
                      {formatDateTime(notif.createdAt || notif.timestamp)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  {!notif.isRead && (
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={Check}
                      onClick={() => handleMarkRead(notif._id || notif.id)}
                    >
                      Mark Read
                    </Button>
                  )}
                  <button
                    type="button"
                    title="Delete notification"
                    onClick={() => setDeletingNotif(notif)}
                    className="p-2 rounded-lg text-[#94A3B8] hover:text-rose-600 dark:hover:text-[#FB7185] hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Bell}
            title="No notifications"
            description="You're all caught up for this filter."
          />
        )}
      </Card>

      <ConfirmDialog
        isOpen={Boolean(deletingNotif)}
        onClose={() => setDeletingNotif(null)}
        onConfirm={handleDelete}
        title="Remove Notification"
        message={`Remove "${deletingNotif?.title}" from notifications?`}
      />
    </div>
  );
}
