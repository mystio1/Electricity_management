"use client";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { HiOutlineBell, HiOutlineCheckCircle, HiOutlineDocumentText, HiOutlineCreditCard, HiOutlineExclamation, HiOutlineCog } from "react-icons/hi";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import EmptyState from "@/components/ui/EmptyState";
import { apiFetch } from "@/utils/api";
import { formatDateTime } from "@/utils/helpers";
import useStore from "@/store/useStore";
import toast from "react-hot-toast";

interface Notification {
  _id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
}

const typeIcons: Record<string, React.ReactNode> = {
  bill_generated: <HiOutlineDocumentText className="text-blue-500" size={20} />,
  payment_success: <HiOutlineCreditCard className="text-green-500" size={20} />,
  due_reminder: <HiOutlineExclamation className="text-yellow-500" size={20} />,
  complaint_update: <HiOutlineCheckCircle className="text-purple-500" size={20} />,
  system: <HiOutlineCog className="text-gray-500" size={20} />,
  alert: <HiOutlineExclamation className="text-red-500" size={20} />,
};

export default function NotificationsPage() {
  const { setNotifications: setStoreNotifs } = useStore();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const data = await apiFetch<{ notifications: Notification[] }>("/api/notifications");
        setNotifications(data.notifications);
      } catch { /* */ } finally { setLoading(false); }
    };
    fetch();
  }, []);

  const markAllRead = async () => {
    try {
      await apiFetch("/api/notifications", { method: "PUT" });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setStoreNotifs(notifications.map((n) => ({ ...n, isRead: true })));
      toast.success("All marked as read");
    } catch { /* */ }
  };

  if (loading) return <LoadingSpinner />;

  const unread = notifications.filter((n) => !n.isRead);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Notifications</h1>
          <p className="text-sm text-[var(--muted)]">{unread.length} unread notification{unread.length !== 1 ? "s" : ""}</p>
        </div>
        {unread.length > 0 && (
          <Button variant="outline" size="sm" onClick={markAllRead}>Mark All Read</Button>
        )}
      </div>

      {notifications.length === 0 ? (
        <EmptyState icon={<HiOutlineBell />} title="No notifications" description="You're all caught up! New notifications will appear here." />
      ) : (
        <div className="space-y-2">
          {notifications.map((n, i) => (
            <motion.div
              key={n._id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.03 }}
            >
              <Card hover padding="p-4" className={`${!n.isRead ? "border-l-4 border-l-orange-500" : ""}`}>
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[var(--muted-bg)] flex items-center justify-center flex-shrink-0">
                    {typeIcons[n.type] || <HiOutlineBell size={20} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h4 className={`text-sm ${!n.isRead ? "font-bold" : "font-medium"}`}>{n.title}</h4>
                      <span className="text-xs text-[var(--muted)] whitespace-nowrap ml-2">{formatDateTime(n.createdAt)}</span>
                    </div>
                    <p className="text-sm text-[var(--muted)] mt-0.5">{n.message}</p>
                  </div>
                  {!n.isRead && <span className="w-2.5 h-2.5 rounded-full bg-orange-500 flex-shrink-0 mt-2" />}
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
