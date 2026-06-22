"use client";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  HiOutlineUserGroup, HiOutlineDocumentText, HiOutlineCash,
  HiOutlineExclamation, HiOutlineChartBar, HiOutlineLightningBolt,
  HiOutlineCheckCircle, HiOutlineClock,
} from "react-icons/hi";
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import StatCard from "@/components/ui/StatCard";
import Card from "@/components/ui/Card";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import { apiFetch } from "@/utils/api";
import { formatCurrency } from "@/utils/helpers";

interface AdminStats {
  stats: {
    totalConsumers: number;
    activeConsumers: number;
    totalBills: number;
    paidBills: number;
    overdueBills: number;
    pendingBills: number;
    totalRevenue: number;
    openComplaints: number;
    totalReadings: number;
    collectionRate: string | number;
  };
  monthlyRevenue: { _id: string; revenue: number; count: number }[];
  monthlyConsumption: { _id: string; totalUnits: number; avgUnits: number; readings: number }[];
}

export default function AdminDashboard() {
  const [data, setData] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const result = await apiFetch<AdminStats>("/api/admin/stats");
        setData(result);
      } catch { /* */ } finally { setLoading(false); }
    };
    fetchData();
  }, []);

  if (loading) return <LoadingSpinner />;
  if (!data) return null;

  const { stats } = data;

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold">Admin Dashboard</h1>
        <p className="text-sm text-[var(--muted)]">System overview and management</p>
      </motion.div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Consumers" value={stats.totalConsumers.toString()} icon={<HiOutlineUserGroup size={22} />} color="blue" delay={0} />
        <StatCard title="Total Revenue" value={formatCurrency(stats.totalRevenue)} icon={<HiOutlineCash size={22} />} color="green" delay={0.1} />
        <StatCard title="Collection Rate" value={`${stats.collectionRate}%`} icon={<HiOutlineChartBar size={22} />} color="orange" delay={0.2} />
        <StatCard title="Open Complaints" value={stats.openComplaints.toString()} icon={<HiOutlineExclamation size={22} />} color="red" delay={0.3} />
      </div>

      {/* Bill Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Bills", value: stats.totalBills, icon: <HiOutlineDocumentText />, color: "text-blue-500 bg-blue-50 dark:bg-blue-950/30" },
          { label: "Paid Bills", value: stats.paidBills, icon: <HiOutlineCheckCircle />, color: "text-green-500 bg-green-50 dark:bg-green-950/30" },
          { label: "Pending Bills", value: stats.pendingBills, icon: <HiOutlineClock />, color: "text-yellow-500 bg-yellow-50 dark:bg-yellow-950/30" },
          { label: "Overdue Bills", value: stats.overdueBills, icon: <HiOutlineExclamation />, color: "text-red-500 bg-red-50 dark:bg-red-950/30" },
        ].map((item, i) => (
          <motion.div
            key={item.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 + i * 0.05 }}
            className="rounded-xl border p-4"
            style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}
          >
            <div className={`w-10 h-10 rounded-xl ${item.color} flex items-center justify-center text-lg mb-2`}>
              {item.icon}
            </div>
            <p className="text-2xl font-bold">{item.value}</p>
            <p className="text-xs text-[var(--muted)]">{item.label}</p>
          </motion.div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card delay={0.5}>
          <h3 className="font-semibold mb-4">Revenue Trend</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.monthlyRevenue}>
                <defs>
                  <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--card-border)" />
                <XAxis dataKey="_id" tick={{ fontSize: 11, fill: "var(--muted)" }} />
                <YAxis tick={{ fontSize: 11, fill: "var(--muted)" }} />
                <Tooltip contentStyle={{ background: "var(--card-bg)", border: "1px solid var(--card-border)", borderRadius: "12px", fontSize: "12px" }} />
                <Area type="monotone" dataKey="revenue" stroke="#22c55e" fill="url(#revenueGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card delay={0.6}>
          <h3 className="font-semibold mb-4">Monthly Consumption</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.monthlyConsumption}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--card-border)" />
                <XAxis dataKey="_id" tick={{ fontSize: 11, fill: "var(--muted)" }} />
                <YAxis tick={{ fontSize: 11, fill: "var(--muted)" }} />
                <Tooltip contentStyle={{ background: "var(--card-bg)", border: "1px solid var(--card-border)", borderRadius: "12px", fontSize: "12px" }} />
                <Bar dataKey="totalUnits" fill="#f97316" radius={[6, 6, 0, 0]} name="Total Units" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card delay={0.7}>
        <h3 className="font-semibold mb-4 flex items-center gap-2">
          <HiOutlineLightningBolt className="text-orange-500" /> System Overview
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-[var(--muted-bg)] text-center">
            <p className="text-3xl font-bold gradient-text">{stats.activeConsumers}</p>
            <p className="text-xs text-[var(--muted)] mt-1">Active Consumers</p>
          </div>
          <div className="p-4 rounded-xl bg-[var(--muted-bg)] text-center">
            <p className="text-3xl font-bold text-blue-500">{stats.totalReadings}</p>
            <p className="text-xs text-[var(--muted)] mt-1">Total Readings</p>
          </div>
          <div className="p-4 rounded-xl bg-[var(--muted-bg)] text-center">
            <p className="text-3xl font-bold text-green-500">{stats.paidBills}</p>
            <p className="text-xs text-[var(--muted)] mt-1">Payments Received</p>
          </div>
          <div className="p-4 rounded-xl bg-[var(--muted-bg)] text-center">
            <p className="text-3xl font-bold text-red-500">{stats.openComplaints}</p>
            <p className="text-xs text-[var(--muted)] mt-1">Pending Complaints</p>
          </div>
        </div>
      </Card>
    </div>
  );
}
