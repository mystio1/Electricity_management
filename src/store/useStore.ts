import { create } from "zustand";

interface User {
  _id: string;
  consumerId: string;
  name: string;
  email: string;
  phone: string;
  role: "admin" | "consumer" | "operator";
  address: string;
  city: string;
  state: string;
  pincode: string;
  meterNumber: string;
  connectionType: string;
  sanctionedLoad: number;
  avatar?: string;
}

interface Notification {
  _id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
}

interface AppState {
  user: User | null;
  token: string | null;
  notifications: Notification[];
  unreadCount: number;
  sidebarOpen: boolean;

  setUser: (user: User | null) => void;
  setToken: (token: string | null) => void;
  setNotifications: (n: Notification[]) => void;
  setUnreadCount: (c: number) => void;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  logout: () => void;
}

const useStore = create<AppState>((set) => ({
  user: null,
  token: typeof window !== "undefined" ? localStorage.getItem("token") : null,
  notifications: [],
  unreadCount: 0,
  sidebarOpen: true,

  setUser: (user) => set({ user }),
  setToken: (token) => {
    if (token) localStorage.setItem("token", token);
    else localStorage.removeItem("token");
    set({ token });
  },
  setNotifications: (notifications) =>
    set({ notifications, unreadCount: notifications.filter((n) => !n.isRead).length }),
  setUnreadCount: (unreadCount) => set({ unreadCount }),
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
  logout: () => {
    localStorage.removeItem("token");
    set({ user: null, token: null, notifications: [], unreadCount: 0 });
  },
}));

export default useStore;
