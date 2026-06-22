"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Sidebar from "@/components/layout/Sidebar";
import Navbar from "@/components/layout/Navbar";
import Chatbot from "@/components/shared/Chatbot";
import useStore from "@/store/useStore";
import { apiFetch } from "@/utils/api";
import LoadingSpinner from "@/components/ui/LoadingSpinner";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, token, setUser, sidebarOpen, logout } = useStore();
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const init = async () => {
      if (!token) { router.push("/login"); return; }
      if (!user) {
        try {
          const data = await apiFetch<{ user: Parameters<typeof setUser>[0] }>("/api/auth/me");
          if (data.user?.role !== "admin") { router.push("/overview"); return; }
          setUser(data.user);
        } catch { logout(); router.push("/login"); }
      } else if (user.role !== "admin") {
        router.push("/overview");
        return;
      }
      setLoading(false);
    };
    init();
  }, [token, user, router, setUser, logout]);

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-[var(--background)]"><LoadingSpinner /></div>;

  return (
    <div className="min-h-screen bg-[var(--background)]">
      <Sidebar />
      <div className="transition-all duration-300" style={{ marginLeft: sidebarOpen ? 260 : 72 }}>
        <Navbar />
        <main className="p-4 md:p-6 min-h-[calc(100vh-4rem)]">{children}</main>
      </div>
      <Chatbot />
    </div>
  );
}
