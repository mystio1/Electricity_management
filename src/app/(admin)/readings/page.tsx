"use client";
import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { HiOutlineLightningBolt, HiOutlinePlus, HiOutlineSearch } from "react-icons/hi";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import EmptyState from "@/components/ui/EmptyState";
import { apiFetch } from "@/utils/api";
import { formatDate } from "@/utils/helpers";
import toast from "react-hot-toast";

interface Consumer {
  _id: string;
  consumerId: string;
  name: string;
  meterNumber: string;
  connectionType: string;
}

interface MeterReading {
  _id: string;
  meterNumber: string;
  previousReading: number;
  currentReading: number;
  unitsConsumed: number;
  readingDate: string;
  readingType: string;
  status: string;
  userId?: { name: string; consumerId: string; meterNumber: string };
}

export default function AdminReadingsPage() {
  const [readings, setReadings] = useState<MeterReading[]>([]);
  const [consumers, setConsumers] = useState<Consumer[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedConsumer, setSelectedConsumer] = useState<Consumer | null>(null);
  const [lastReading, setLastReading] = useState(0);
  const [form, setForm] = useState({ currentReading: "", readingType: "manual", notes: "" });
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState("");

  const fetchData = useCallback(async () => {
    try {
      const [readingsData, consumersData] = await Promise.all([
        apiFetch<{ readings: MeterReading[] }>("/api/meters?limit=50"),
        apiFetch<{ consumers: Consumer[] }>("/api/consumers?limit=100"),
      ]);
      setReadings(readingsData.readings);
      setConsumers(consumersData.consumers);
    } catch {
      // handle
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const openAddReading = async (consumer: Consumer) => {
    setSelectedConsumer(consumer);
    // Fetch last reading for this consumer
    try {
      const data = await apiFetch<{ readings: MeterReading[] }>(`/api/meters?userId=${consumer._id}&limit=1`);
      const last = data.readings[0];
      setLastReading(last ? last.currentReading : 0);
    } catch {
      setLastReading(0);
    }
    setForm({ currentReading: "", readingType: "manual", notes: "" });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedConsumer) return;
    setSubmitting(true);
    try {
      await apiFetch("/api/meters", {
        method: "POST",
        body: JSON.stringify({
          userId: selectedConsumer._id,
          currentReading: parseFloat(form.currentReading),
          readingType: form.readingType,
          notes: form.notes,
        }),
      });
      toast.success(`Reading added for ${selectedConsumer.name}!`);
      setModalOpen(false);
      fetchData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to submit reading");
    } finally {
      setSubmitting(false);
    }
  };

  const filteredConsumers = consumers.filter((c) =>
    !search || c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.consumerId.toLowerCase().includes(search.toLowerCase()) ||
    c.meterNumber.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Meter Readings</h1>
        <p className="text-sm text-[var(--muted)]">Record monthly meter readings for consumers</p>
      </div>

      {/* Consumer selection to add reading */}
      <Card>
        <h3 className="font-semibold mb-4 flex items-center gap-2">
          <HiOutlinePlus className="text-orange-500" /> Add Monthly Reading
        </h3>
        <div className="mb-4 relative">
          <HiOutlineSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search consumer by name, ID, or meter number..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm"
            style={{ background: "var(--input-bg)", borderColor: "var(--input-border)" }}
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-80 overflow-y-auto">
          {filteredConsumers.map((c) => (
            <motion.div
              key={c._id}
              whileHover={{ scale: 1.02 }}
              className="p-4 rounded-xl border cursor-pointer hover:border-orange-500/50 transition-all flex items-center justify-between"
              style={{ background: "var(--muted-bg)", borderColor: "var(--card-border)" }}
              onClick={() => openAddReading(c)}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-500 to-blue-500 flex items-center justify-center text-white text-sm font-bold">
                  {c.name.charAt(0)}
                </div>
                <div>
                  <p className="font-medium text-sm">{c.name}</p>
                  <p className="text-xs text-[var(--muted)] font-mono">{c.meterNumber}</p>
                </div>
              </div>
              <Button size="sm">
                <HiOutlinePlus /> Add
              </Button>
            </motion.div>
          ))}
        </div>
      </Card>

      {/* Recent Readings */}
      <Card>
        <h3 className="font-semibold mb-4">Recent Readings</h3>
        {readings.length === 0 ? (
          <EmptyState
            icon={<HiOutlineLightningBolt />}
            title="No meter readings"
            description="Select a consumer above to record their first meter reading."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[var(--muted)] border-b" style={{ borderColor: "var(--card-border)" }}>
                  <th className="pb-3 font-medium">Consumer</th>
                  <th className="pb-3 font-medium">Meter No</th>
                  <th className="pb-3 font-medium">Date</th>
                  <th className="pb-3 font-medium">Previous</th>
                  <th className="pb-3 font-medium">Current</th>
                  <th className="pb-3 font-medium">Units</th>
                  <th className="pb-3 font-medium">Type</th>
                  <th className="pb-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {readings.map((r, i) => (
                  <motion.tr
                    key={r._id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.02 }}
                    className="border-b last:border-0 hover:bg-[var(--muted-bg)] transition-colors"
                    style={{ borderColor: "var(--card-border)" }}
                  >
                    <td className="py-3">
                      <p className="font-medium">{r.userId?.name || "N/A"}</p>
                      <p className="text-xs text-[var(--muted)]">{r.userId?.consumerId}</p>
                    </td>
                    <td className="py-3 font-mono text-xs">{r.meterNumber}</td>
                    <td className="py-3">{formatDate(r.readingDate)}</td>
                    <td className="py-3">{r.previousReading}</td>
                    <td className="py-3 font-semibold">{r.currentReading}</td>
                    <td className="py-3"><span className="font-bold text-orange-500">{r.unitsConsumed} kWh</span></td>
                    <td className="py-3 capitalize">{r.readingType}</td>
                    <td className="py-3"><Badge status={r.status} /></td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Add Reading Modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={`Add Reading - ${selectedConsumer?.name}`}>
        {selectedConsumer && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-[var(--muted-bg)]">
                <p className="text-xs text-[var(--muted)]">Consumer</p>
                <p className="font-semibold text-sm">{selectedConsumer.name}</p>
                <p className="text-xs text-[var(--muted)] font-mono">{selectedConsumer.consumerId}</p>
              </div>
              <div className="p-4 rounded-xl bg-[var(--muted-bg)]">
                <p className="text-xs text-[var(--muted)]">Meter Number</p>
                <p className="font-mono font-bold">{selectedConsumer.meterNumber}</p>
                <p className="text-xs text-[var(--muted)] capitalize">{selectedConsumer.connectionType}</p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-950/20 border border-blue-500/20">
              <p className="text-xs text-[var(--muted)] mb-1">Previous Reading</p>
              <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{lastReading}</p>
            </div>

            <Input
              label="Current Reading *"
              type="number"
              value={form.currentReading}
              onChange={(e) => setForm({ ...form, currentReading: e.target.value })}
              placeholder="Enter current meter reading"
              required
            />

            <Select
              label="Reading Type"
              value={form.readingType}
              onChange={(e) => setForm({ ...form, readingType: e.target.value })}
              options={[
                { value: "manual", label: "Manual (Field Visit)" },
                { value: "smart", label: "Smart Meter (Auto)" },
                { value: "estimated", label: "Estimated" },
              ]}
            />

            <div className="space-y-1.5">
              <label className="block text-sm font-medium">Notes (Optional)</label>
              <textarea
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border text-sm"
                style={{ background: "var(--input-bg)", borderColor: "var(--input-border)" }}
                rows={2}
                placeholder="Any notes about this reading..."
              />
            </div>

            {form.currentReading && parseFloat(form.currentReading) > lastReading && (
              <div className="p-3 rounded-xl bg-green-50 dark:bg-green-950/20 border border-green-500/20">
                <p className="text-sm">Units consumed this month: <strong className="text-green-600 dark:text-green-400">{parseFloat(form.currentReading) - lastReading} kWh</strong></p>
              </div>
            )}

            <Button type="submit" loading={submitting} className="w-full">Submit Reading</Button>
          </form>
        )}
      </Modal>
    </div>
  );
}
