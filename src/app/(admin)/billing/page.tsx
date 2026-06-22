"use client";
import { useState } from "react";
import { motion } from "framer-motion";
import { HiOutlineClipboardList, HiOutlineLightningBolt, HiOutlineCheckCircle } from "react-icons/hi";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import { apiFetch } from "@/utils/api";
import toast from "react-hot-toast";

export default function BillingPage() {
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<{ generated: number; skipped: number; errors: string[] } | null>(null);

  const runBilling = async () => {
    setRunning(true);
    setResult(null);
    try {
      const data = await apiFetch<{ generated: number; skipped: number; errors: string[] }>("/api/scheduler", { method: "POST" });
      setResult(data);
      toast.success(`Billing complete! ${data.generated} bills generated.`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Billing failed");
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Auto Billing</h1>
        <p className="text-sm text-[var(--muted)]">Generate monthly bills for all consumers</p>
      </div>

      <Card>
        <div className="text-center py-8">
          <motion.div
            animate={running ? { rotate: 360 } : { rotate: 0 }}
            transition={running ? { duration: 2, repeat: Infinity, ease: "linear" } : {}}
            className="w-24 h-24 mx-auto mb-6 rounded-3xl bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center text-white shadow-2xl shadow-orange-500/30"
          >
            <HiOutlineLightningBolt size={40} />
          </motion.div>

          <h2 className="text-2xl font-bold mb-2">Monthly Bill Generator</h2>
          <p className="text-[var(--muted)] mb-6 max-w-md mx-auto">
            This will automatically generate bills for all active consumers with pending meter readings.
            Bills are calculated based on active tariff rates with slab-based pricing.
          </p>

          <div className="grid grid-cols-3 gap-4 max-w-lg mx-auto mb-8">
            <div className="p-4 rounded-xl bg-[var(--muted-bg)]">
              <HiOutlineClipboardList className="mx-auto mb-2 text-blue-500" size={24} />
              <p className="text-xs text-[var(--muted)]">Fetch Readings</p>
            </div>
            <div className="p-4 rounded-xl bg-[var(--muted-bg)]">
              <HiOutlineLightningBolt className="mx-auto mb-2 text-orange-500" size={24} />
              <p className="text-xs text-[var(--muted)]">Calculate Bills</p>
            </div>
            <div className="p-4 rounded-xl bg-[var(--muted-bg)]">
              <HiOutlineCheckCircle className="mx-auto mb-2 text-green-500" size={24} />
              <p className="text-xs text-[var(--muted)]">Send Notifications</p>
            </div>
          </div>

          <Button onClick={runBilling} loading={running} size="lg" className="px-12">
            {running ? "Generating Bills..." : "Run Monthly Billing"}
          </Button>
        </div>
      </Card>

      {result && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <Card>
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <HiOutlineCheckCircle className="text-green-500" /> Billing Results
            </h3>
            <div className="grid grid-cols-3 gap-4 mb-4">
              <div className="p-4 rounded-xl bg-green-50 dark:bg-green-950/20 text-center">
                <p className="text-3xl font-bold text-green-500">{result.generated}</p>
                <p className="text-xs text-[var(--muted)]">Bills Generated</p>
              </div>
              <div className="p-4 rounded-xl bg-yellow-50 dark:bg-yellow-950/20 text-center">
                <p className="text-3xl font-bold text-yellow-500">{result.skipped}</p>
                <p className="text-xs text-[var(--muted)]">Skipped</p>
              </div>
              <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/20 text-center">
                <p className="text-3xl font-bold text-red-500">{result.errors.length}</p>
                <p className="text-xs text-[var(--muted)]">Errors</p>
              </div>
            </div>
            {result.errors.length > 0 && (
              <div className="space-y-1">
                {result.errors.map((err, i) => (
                  <p key={i} className="text-xs text-red-500 p-2 bg-red-50 dark:bg-red-950/20 rounded-lg">{err}</p>
                ))}
              </div>
            )}
          </Card>
        </motion.div>
      )}
    </div>
  );
}
