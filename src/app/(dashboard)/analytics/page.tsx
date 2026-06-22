"use client";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import { HiOutlineChartBar, HiOutlineTrendingUp, HiOutlineExclamation, HiOutlineLightBulb } from "react-icons/hi";
import Card from "@/components/ui/Card";
import StatCard from "@/components/ui/StatCard";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import { apiFetch } from "@/utils/api";
import { formatCurrency } from "@/utils/helpers";

interface AnalyticsData {
  monthlyUsage: { month: string; units: number }[];
  monthlyBills: { month: string; amount: number; units: number }[];
  prediction: { units: number; bill: number };
  peakUsage: { date: string; units: number } | null;
  anomalies: { date: string; units: number; avgUnits: number; deviation: number }[];
  averageUsage: number;
  totalUnits: number;
  savingsTips: string[];
}

const COLORS = ["#f97316", "#3b82f6", "#22c55e", "#eab308", "#a855f7", "#ef4444"];

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const result = await apiFetch<AnalyticsData>("/api/analytics");
        setData(result);
      } catch {
        // handle
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return <LoadingSpinner />;
  if (!data) return null;

  // Prepare comparison data
  const comparisonData = data.monthlyUsage.map((item, i) => ({
    month: item.month,
    units: item.units,
    bill: data.monthlyBills[i]?.amount || 0,
  }));

  // Pie chart data for usage distribution
  const usageDistribution = data.monthlyUsage.slice(-6).map((item) => ({
    name: item.month,
    value: item.units,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Analytics & Insights</h1>
        <p className="text-sm text-[var(--muted)]">AI-powered electricity usage analysis</p>
      </div>

      {/* Key Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Average Usage" value={`${data.averageUsage} kWh`} icon={<HiOutlineChartBar size={22} />} color="orange" delay={0} />
        <StatCard title="Predicted Next Bill" value={formatCurrency(data.prediction.bill)} icon={<HiOutlineTrendingUp size={22} />} color="blue" delay={0.1} />
        <StatCard title="Total Consumption" value={`${data.totalUnits} kWh`} icon={<HiOutlineChartBar size={22} />} color="green" delay={0.2} />
        <StatCard
          title="Anomalies Detected"
          value={data.anomalies.length.toString()}
          icon={<HiOutlineExclamation size={22} />}
          color={data.anomalies.length > 0 ? "red" : "green"}
          delay={0.3}
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card delay={0.2}>
          <h3 className="font-semibold mb-4">Usage Trend</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.monthlyUsage}>
                <defs>
                  <linearGradient id="usageGrad2" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f97316" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--card-border)" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: "var(--muted)" }} />
                <YAxis tick={{ fontSize: 11, fill: "var(--muted)" }} />
                <Tooltip contentStyle={{ background: "var(--card-bg)", border: "1px solid var(--card-border)", borderRadius: "12px", fontSize: "12px" }} />
                <Area type="monotone" dataKey="units" stroke="#f97316" fill="url(#usageGrad2)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card delay={0.3}>
          <h3 className="font-semibold mb-4">Usage vs Bill Amount</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={comparisonData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--card-border)" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: "var(--muted)" }} />
                <YAxis yAxisId="left" tick={{ fontSize: 11, fill: "var(--muted)" }} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: "var(--muted)" }} />
                <Tooltip contentStyle={{ background: "var(--card-bg)", border: "1px solid var(--card-border)", borderRadius: "12px", fontSize: "12px" }} />
                <Legend />
                <Line yAxisId="left" type="monotone" dataKey="units" stroke="#f97316" strokeWidth={2} dot={{ r: 4 }} name="Units (kWh)" />
                <Line yAxisId="right" type="monotone" dataKey="bill" stroke="#3b82f6" strokeWidth={2} dot={{ r: 4 }} name="Bill (₹)" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card delay={0.4}>
          <h3 className="font-semibold mb-4">Monthly Comparison</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.monthlyBills}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--card-border)" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: "var(--muted)" }} />
                <YAxis tick={{ fontSize: 11, fill: "var(--muted)" }} />
                <Tooltip contentStyle={{ background: "var(--card-bg)", border: "1px solid var(--card-border)", borderRadius: "12px", fontSize: "12px" }} />
                <Bar dataKey="amount" radius={[6, 6, 0, 0]}>
                  {data.monthlyBills.map((_, index) => (
                    <Cell key={index} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card delay={0.5}>
          <h3 className="font-semibold mb-4">Usage Distribution</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={usageDistribution} cx="50%" cy="50%" innerRadius={50} outerRadius={90} paddingAngle={3} dataKey="value">
                  {usageDistribution.map((_, index) => (
                    <Cell key={index} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: "var(--card-bg)", border: "1px solid var(--card-border)", borderRadius: "12px", fontSize: "12px" }} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card delay={0.6}>
          <h3 className="font-semibold mb-4">AI Predictions</h3>
          <div className="space-y-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.7 }}
              className="p-4 rounded-xl bg-gradient-to-r from-orange-500/10 to-orange-600/5 border border-orange-500/20"
            >
              <p className="text-xs text-[var(--muted)]">Predicted Next Month</p>
              <p className="text-3xl font-bold text-orange-500">{data.prediction.units} kWh</p>
              <p className="text-sm text-[var(--muted)]">Estimated bill: {formatCurrency(data.prediction.bill)}</p>
            </motion.div>

            {data.peakUsage && (
              <div className="p-4 rounded-xl bg-gradient-to-r from-red-500/10 to-red-600/5 border border-red-500/20">
                <p className="text-xs text-[var(--muted)]">Peak Usage Detected</p>
                <p className="text-xl font-bold text-red-500">{data.peakUsage.units} kWh</p>
                <p className="text-xs text-[var(--muted)]">{new Date(data.peakUsage.date).toLocaleDateString("en-IN")}</p>
              </div>
            )}

            {data.anomalies.length > 0 && (
              <div className="p-4 rounded-xl bg-gradient-to-r from-yellow-500/10 to-yellow-600/5 border border-yellow-500/20">
                <p className="text-xs text-[var(--muted)] flex items-center gap-1">
                  <HiOutlineExclamation className="text-yellow-500" /> Anomaly Alert
                </p>
                <p className="text-sm mt-1">{data.anomalies.length} unusual consumption pattern(s) detected</p>
                <p className="text-xs text-[var(--muted)]">Could indicate faulty wiring or theft</p>
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Saving Tips */}
      <Card delay={0.7}>
        <h3 className="font-semibold mb-4 flex items-center gap-2">
          <HiOutlineLightBulb className="text-yellow-500" /> Energy Saving Recommendations
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {data.savingsTips.map((tip, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8 + i * 0.1 }}
              className="p-4 rounded-xl bg-[var(--muted-bg)] flex items-start gap-3"
            >
              <span className="text-green-500 text-lg mt-0.5">💡</span>
              <p className="text-sm text-[var(--muted)]">{tip}</p>
            </motion.div>
          ))}
        </div>
      </Card>
    </div>
  );
}
