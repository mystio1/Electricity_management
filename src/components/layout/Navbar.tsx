"use client";
import { useState, useEffect, useRef } from "react";
import { useTheme } from "next-themes";
import { motion, AnimatePresence } from "framer-motion";
import {
  HiOutlineBell,
  HiOutlineSun,
  HiOutlineMoon,
  HiOutlineMenu,
  HiOutlineLogout,
  HiOutlineUser,
  HiOutlineSearch,
} from "react-icons/hi";
import useStore from "@/store/useStore";
import { apiFetch } from "@/utils/api";
import { useRouter } from "next/navigation";
import { formatDateTime } from "@/utils/helpers";

export default function Navbar() {
  const { user, sidebarOpen, toggleSidebar, unreadCount, setNotifications, logout } = useStore();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [showNotifs, setShowNotifs] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [notifications, setLocalNotifs] = useState<Array<{ _id: string; title: string; message: string; type: string; isRead: boolean; createdAt: string }>>([]);
  const notifsRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const data = await apiFetch<{ notifications: typeof notifications; unreadCount: number }>("/api/notifications");
        setLocalNotifs(data.notifications);
        setNotifications(data.notifications);
      } catch {
        // silent
      }
    };
    if (user) fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [user, setNotifications]);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (notifsRef.current && !notifsRef.current.contains(e.target as Node)) setShowNotifs(false);
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setShowProfile(false);
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const handleMarkAllRead = async () => {
    try {
      await apiFetch("/api/notifications", { method: "PUT" });
      setLocalNotifs((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setNotifications(notifications.map((n) => ({ ...n, isRead: true })));
    } catch {
      // silent
    }
  };

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  return (
    <header
      className="sticky top-0 z-30 h-16 flex items-center justify-between px-4 md:px-6 border-b transition-all duration-300"
      style={{
        background: "var(--card-bg)",
        borderColor: "var(--card-border)",
        marginLeft: sidebarOpen ? 260 : 72,
      }}
    >
      {/* Left side */}
      <div className="flex items-center gap-4">
        <button onClick={toggleSidebar} className="lg:hidden p-2 rounded-lg hover:bg-[var(--muted-bg)] transition-colors">
          <HiOutlineMenu size={22} />
        </button>
        <div className="hidden md:flex items-center gap-2 px-3 py-2 rounded-xl bg-[var(--muted-bg)] w-64">
          <HiOutlineSearch className="text-[var(--muted)]" />
          <input
            type="text"
            placeholder="Search..."
            className="bg-transparent text-sm w-full border-none outline-none focus:ring-0 focus:shadow-none"
            style={{ boxShadow: "none" }}
          />
        </div>
      </div>

      {/* Right side */}
      <div className="flex items-center gap-2">
        {/* Theme Toggle */}
        {mounted && (
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="p-2.5 rounded-xl hover:bg-[var(--muted-bg)] transition-colors relative"
          >
            <AnimatePresence mode="wait">
              {theme === "dark" ? (
                <motion.div key="sun" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.2 }}>
                  <HiOutlineSun size={20} className="text-yellow-400" />
                </motion.div>
              ) : (
                <motion.div key="moon" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }} transition={{ duration: 0.2 }}>
                  <HiOutlineMoon size={20} className="text-slate-600" />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.button>
        )}

        {/* Notifications */}
        <div ref={notifsRef} className="relative">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowNotifs(!showNotifs)}
            className="p-2.5 rounded-xl hover:bg-[var(--muted-bg)] transition-colors relative"
          >
            <HiOutlineBell size={20} />
            {unreadCount > 0 && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center"
              >
                {unreadCount > 9 ? "9+" : unreadCount}
              </motion.span>
            )}
          </motion.button>

          <AnimatePresence>
            {showNotifs && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                className="absolute right-0 top-12 w-80 max-h-96 overflow-y-auto rounded-2xl shadow-2xl border"
                style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}
              >
                <div className="flex items-center justify-between p-4 border-b" style={{ borderColor: "var(--card-border)" }}>
                  <h3 className="font-semibold">Notifications</h3>
                  {unreadCount > 0 && (
                    <button onClick={handleMarkAllRead} className="text-xs text-orange-500 hover:text-orange-600 font-medium">
                      Mark all read
                    </button>
                  )}
                </div>
                {notifications.length === 0 ? (
                  <div className="p-8 text-center text-[var(--muted)] text-sm">No notifications yet</div>
                ) : (
                  notifications.slice(0, 10).map((n) => (
                    <div
                      key={n._id}
                      className={`p-3 border-b hover:bg-[var(--muted-bg)] transition-colors ${!n.isRead ? "bg-orange-50/50 dark:bg-orange-950/20" : ""}`}
                      style={{ borderColor: "var(--card-border)" }}
                    >
                      <p className="text-sm font-medium">{n.title}</p>
                      <p className="text-xs text-[var(--muted)] mt-0.5 line-clamp-2">{n.message}</p>
                      <p className="text-[10px] text-[var(--muted)] mt-1">{formatDateTime(n.createdAt)}</p>
                    </div>
                  ))
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Profile */}
        <div ref={profileRef} className="relative">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setShowProfile(!showProfile)}
            className="flex items-center gap-2 px-2 py-1.5 rounded-xl hover:bg-[var(--muted-bg)] transition-colors"
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-orange-500 to-blue-500 flex items-center justify-center text-white font-bold text-sm">
              {user?.name?.charAt(0) || "U"}
            </div>
            <div className="hidden md:block text-left">
              <p className="text-sm font-medium leading-tight">{user?.name || "User"}</p>
              <p className="text-[10px] text-[var(--muted)] capitalize">{user?.role || "consumer"}</p>
            </div>
          </motion.button>

          <AnimatePresence>
            {showProfile && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                className="absolute right-0 top-12 w-56 rounded-2xl shadow-2xl border overflow-hidden"
                style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}
              >
                <div className="p-4 border-b" style={{ borderColor: "var(--card-border)" }}>
                  <p className="font-semibold text-sm">{user?.name}</p>
                  <p className="text-xs text-[var(--muted)]">{user?.email}</p>
                  <span className="inline-block mt-1 px-2 py-0.5 text-[10px] font-medium bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400 rounded-full capitalize">
                    {user?.role}
                  </span>
                </div>
                <div className="p-2">
                  <button
                    onClick={() => { setShowProfile(false); router.push("/profile"); }}
                    className="flex items-center gap-2 w-full px-3 py-2 text-sm rounded-lg hover:bg-[var(--muted-bg)] transition-colors"
                  >
                    <HiOutlineUser /> Profile
                  </button>
                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-2 w-full px-3 py-2 text-sm rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors"
                  >
                    <HiOutlineLogout /> Logout
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
