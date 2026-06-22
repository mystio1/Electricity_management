"use client";
import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import {
  HiOutlineDocumentText,
  HiOutlineCreditCard,
  HiOutlineLightningBolt,
  HiOutlineClock,
  HiOutlineArrowRight,
} from "react-icons/hi";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from "recharts";
import Link from "next/link";
import StatCard from "@/components/ui/StatCard";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import { apiFetch } from "@/utils/api";
import { formatCurrency, formatDate } from "@/utils/helpers";
import useStore from "@/store/useStore";

interface BillData {
  _id: string;
  billNumber: string;
  totalAmount: number;
  unitsConsumed: number;
  status: string;
  dueDate: string;
  billingPeriodStart: string;
}

interface AnalyticsData {
  monthlyUsage: { month: string; units: number }[];
  monthlyBills: { month: string; amount: number; units: number }[];
  prediction: { units: number; bill: number };
  averageUsage: number;
  totalUnits: number;
  savingsTips: string[];
}

export default function OverviewPage() {
  const { user } = useStore();
  const [bills, setBills] = useState<BillData[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const [billsData, analyticsData] = await Promise.all([
        apiFetch<{ bills: BillData[] }>("/api/bills?limit=5"),
        apiFetch<AnalyticsData>("/api/analytics"),
      ]);
      setBills(billsData.bills);
      setAnalytics(analyticsData);
    } catch {
      // silently handle
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Refresh dashboard when payment is made
  useEffect(() => {
    const handler = () => { fetchData(); };
    window.addEventListener("payment-success", handler);
    return () => window.removeEventListener("payment-success", handler);
  }, [fetchData]);

  if (loading) return <LoadingSpinner />;

  const latestBill = bills[0];
  const pendingBills = bills.filter((b) => b.status !== "paid");
  const totalDue = pendingBills.reduce((s, b) => s + b.totalAmount, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold">
          Welcome back, <span className="gradient-text">{user?.name?.split(" ")[0]}</span>
        </h1>
        <p className="text-[var(--muted)] text-sm mt-1">Here&apos;s your electricity usage overview</p>
      </motion.div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Current Bill"
          value={latestBill ? formatCurrency(latestBill.totalAmount) : "No bills"}
          icon={<HiOutlineDocumentText size={22} />}
          color="orange"
          delay={0}
        />
        <StatCard
          title="Total Due"
          value={formatCurrency(totalDue)}
          icon={<HiOutlineCreditCard size={22} />}
          color="red"
          delay={0.1}
        />
        <StatCard
          title="Units Consumed"
          value={latestBill ? `${latestBill.unitsConsumed} kWh` : "0 kWh"}
          icon={<HiOutlineLightningBolt size={22} />}
          color="blue"
          delay={0.2}
        />
        <StatCard
          title="Next Due Date"
          value={latestBill ? formatDate(latestBill.dueDate) : "N/A"}
          icon={<HiOutlineClock size={22} />}
          color="green"
          delay={0.3}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card delay={0.2}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">Usage Trend</h3>
            <span className="text-xs text-[var(--muted)]">Last 12 months</span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics?.monthlyUsage || []}>
                <defs>
                  <linearGradient id="usageGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f97316" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--card-border)" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: "var(--muted)" }} />
                <YAxis tick={{ fontSize: 11, fill: "var(--muted)" }} />
                <Tooltip
                  contentStyle={{
                    background: "var(--card-bg)",
                    border: "1px solid var(--card-border)",
                    borderRadius: "12px",
                    fontSize: "12px",
                  }}
                />
                <Area type="monotone" dataKey="units" stroke="#f97316" fill="url(#usageGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card delay={0.3}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">Bill History</h3>
            <span className="text-xs text-[var(--muted)]">Monthly comparison</span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics?.monthlyBills || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--card-border)" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: "var(--muted)" }} />
                <YAxis tick={{ fontSize: 11, fill: "var(--muted)" }} />
                <Tooltip
                  contentStyle={{
                    background: "var(--card-bg)",
                    border: "1px solid var(--card-border)",
                    borderRadius: "12px",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="amount" fill="#3b82f6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Bottom Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Bills */}
        <Card className="lg:col-span-2" delay={0.4}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">Recent Bills</h3>
            <Link href="/bills" className="text-sm text-orange-500 hover:text-orange-600 flex items-center gap-1">
              View all <HiOutlineArrowRight />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[var(--muted)] border-b" style={{ borderColor: "var(--card-border)" }}>
                  <th className="pb-3 font-medium">Bill No</th>
                  <th className="pb-3 font-medium">Period</th>
                  <th className="pb-3 font-medium">Units</th>
                  <th className="pb-3 font-medium">Amount</th>
                  <th className="pb-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {bills.slice(0, 5).map((bill) => (
                  <tr key={bill._id} className="border-b last:border-0 hover:bg-[var(--muted-bg)] transition-colors" style={{ borderColor: "var(--card-border)" }}>
                    <td className="py-3 font-mono text-xs">{bill.billNumber}</td>
                    <td className="py-3">{formatDate(bill.billingPeriodStart)}</td>
                    <td className="py-3">{bill.unitsConsumed} kWh</td>
                    <td className="py-3 font-semibold">{formatCurrency(bill.totalAmount)}</td>
                    <td className="py-3"><Badge status={bill.status} /></td>
                  </tr>
                ))}
                {bills.length === 0 && (
                  <tr><td colSpan={5} className="py-8 text-center text-[var(--muted)]">No bills yet</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Predictions & Tips */}
        <Card delay={0.5}>
          <h3 className="font-semibold mb-4">AI Insights</h3>
          {analytics?.prediction && (
            <div className="space-y-4 mb-6">
              <div className="p-3 rounded-xl bg-gradient-to-r from-orange-500/10 to-orange-600/5 border border-orange-500/20">
                <p className="text-xs text-[var(--muted)] mb-1">Predicted Next Bill</p>
                <p className="text-xl font-bold text-orange-500">{formatCurrency(analytics.prediction.bill)}</p>
                <p className="text-xs text-[var(--muted)]">~{analytics.prediction.units} units expected</p>
              </div>
              <div className="p-3 rounded-xl bg-gradient-to-r from-blue-500/10 to-blue-600/5 border border-blue-500/20">
                <p className="text-xs text-[var(--muted)] mb-1">Average Usage</p>
                <p className="text-xl font-bold text-blue-500">{analytics.averageUsage} kWh</p>
                <p className="text-xs text-[var(--muted)]">per month</p>
              </div>
            </div>
          )}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[var(--muted)] uppercase tracking-wide">Saving Tips</p>
            {analytics?.savingsTips?.slice(0, 3).map((tip, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.6 + i * 0.1 }}
                className="flex items-start gap-2 text-xs text-[var(--muted)] p-2 rounded-lg bg-[var(--muted-bg)]"
              >
                <span className="text-green-500 mt-0.5">💡</span>
                {tip}
              </motion.div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
