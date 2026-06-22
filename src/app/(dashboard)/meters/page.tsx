"use client";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { HiOutlineLightningBolt } from "react-icons/hi";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import EmptyState from "@/components/ui/EmptyState";
import { apiFetch } from "@/utils/api";
import { formatDate } from "@/utils/helpers";
import useStore from "@/store/useStore";

interface MeterReading {
  _id: string;
  meterNumber: string;
  previousReading: number;
  currentReading: number;
  unitsConsumed: number;
  readingDate: string;
  readingType: string;
  status: string;
  notes?: string;
}

export default function MetersPage() {
  const { user } = useStore();
  const [readings, setReadings] = useState<MeterReading[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReadings = async () => {
      try {
        const data = await apiFetch<{ readings: MeterReading[] }>("/api/meters");
        setReadings(data.readings);
      } catch {
        // handle
      } finally {
        setLoading(false);
      }
    };
    fetchReadings();
  }, []);

  const lastReading = readings[0];
  const totalUnits = readings.reduce((s, r) => s + r.unitsConsumed, 0);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Meter Readings</h1>
        <p className="text-sm text-[var(--muted)]">Your electricity consumption recorded by the utility provider</p>
      </div>

      {/* Meter Info Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card delay={0}>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/20">
              <HiOutlineLightningBolt size={22} />
            </div>
            <div>
              <p className="text-xs text-[var(--muted)]">Meter Number</p>
              <p className="font-mono font-bold text-sm">{user?.meterNumber}</p>
            </div>
          </div>
        </Card>
        <Card delay={0.1}>
          <div className="text-center">
            <p className="text-xs text-[var(--muted)]">Current Reading</p>
            <p className="text-2xl font-bold">{lastReading?.currentReading || 0}</p>
            <p className="text-xs text-[var(--muted)]">{lastReading ? formatDate(lastReading.readingDate) : "No readings yet"}</p>
          </div>
        </Card>
        <Card delay={0.2}>
          <div className="text-center">
            <p className="text-xs text-[var(--muted)]">Last Units Consumed</p>
            <p className="text-2xl font-bold text-orange-500">{lastReading?.unitsConsumed || 0} kWh</p>
            {lastReading && <Badge status={lastReading.status} />}
          </div>
        </Card>
        <Card delay={0.3}>
          <div className="text-center">
            <p className="text-xs text-[var(--muted)]">Total Consumption</p>
            <p className="text-2xl font-bold text-green-500">{totalUnits} kWh</p>
            <p className="text-xs text-[var(--muted)]">{readings.length} readings</p>
          </div>
        </Card>
      </div>

      {/* Info banner */}
      <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-950/20 border border-blue-500/20 flex items-start gap-3">
        <span className="text-blue-500 text-lg mt-0.5">ℹ</span>
        <div>
          <p className="text-sm font-medium text-blue-700 dark:text-blue-400">Readings are recorded by your utility provider</p>
          <p className="text-xs text-blue-600/70 dark:text-blue-400/70 mt-0.5">
            A field operator visits your location monthly to capture your meter reading. If you notice any discrepancy, please raise a complaint.
          </p>
        </div>
      </div>

      {/* Readings History */}
      <Card>
        <h3 className="font-semibold mb-4">Reading History</h3>
        {readings.length === 0 ? (
          <EmptyState
            icon={<HiOutlineLightningBolt />}
            title="No meter readings yet"
            description="Your meter readings will appear here once the utility provider records them."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[var(--muted)] border-b" style={{ borderColor: "var(--card-border)" }}>
                  <th className="pb-3 font-medium">Date</th>
                  <th className="pb-3 font-medium">Previous</th>
                  <th className="pb-3 font-medium">Current</th>
                  <th className="pb-3 font-medium">Units Consumed</th>
                  <th className="pb-3 font-medium">Type</th>
                  <th className="pb-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {readings.map((r, i) => (
                  <motion.tr
                    key={r._id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.03 }}
                    className="border-b last:border-0 hover:bg-[var(--muted-bg)] transition-colors"
                    style={{ borderColor: "var(--card-border)" }}
                  >
                    <td className="py-3">{formatDate(r.readingDate)}</td>
                    <td className="py-3">{r.previousReading}</td>
                    <td className="py-3 font-semibold">{r.currentReading}</td>
                    <td className="py-3">
                      <span className="font-bold text-orange-500">{r.unitsConsumed} kWh</span>
                    </td>
                    <td className="py-3 capitalize">{r.readingType}</td>
                    <td className="py-3"><Badge status={r.status} /></td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
