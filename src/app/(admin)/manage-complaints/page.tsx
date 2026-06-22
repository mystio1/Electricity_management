"use client";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { HiOutlineSupport } from "react-icons/hi";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Select from "@/components/ui/Select";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import EmptyState from "@/components/ui/EmptyState";
import { apiFetch } from "@/utils/api";
import { formatDateTime } from "@/utils/helpers";
import toast from "react-hot-toast";

interface Complaint {
  _id: string;
  ticketId: string;
  category: string;
  subject: string;
  description: string;
  priority: string;
  status: string;
  adminResponse?: string;
  createdAt: string;
  userId?: { name: string; consumerId: string; email: string; phone: string };
}

export default function AdminComplaintsPage() {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Complaint | null>(null);
  const [response, setResponse] = useState("");
  const [status, setStatus] = useState("in_progress");
  const [submitting, setSubmitting] = useState(false);

  const fetchComplaints = async () => {
    try { const data = await apiFetch<{ complaints: Complaint[] }>("/api/complaints"); setComplaints(data.complaints); }
    catch { /* */ } finally { setLoading(false); }
  };

  useEffect(() => { fetchComplaints(); }, []);

  const handleRespond = async () => {
    if (!selected) return;
    setSubmitting(true);
    try {
      await apiFetch(`/api/complaints/${selected._id}`, {
        method: "PUT",
        body: JSON.stringify({ status, adminResponse: response }),
      });
      toast.success("Response sent!");
      setSelected(null);
      setResponse("");
      fetchComplaints();
    } catch (err: unknown) { toast.error(err instanceof Error ? err.message : "Failed"); }
    finally { setSubmitting(false); }
  };

  const priorityColors: Record<string, string> = {
    low: "text-green-500 bg-green-50 dark:bg-green-950/30",
    medium: "text-yellow-500 bg-yellow-50 dark:bg-yellow-950/30",
    high: "text-orange-500 bg-orange-50 dark:bg-orange-950/30",
    critical: "text-red-500 bg-red-50 dark:bg-red-950/30",
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Manage Complaints</h1>
        <p className="text-sm text-[var(--muted)]">{complaints.filter((c) => c.status === "open" || c.status === "in_progress").length} active complaints</p>
      </div>

      {complaints.length === 0 ? (
        <EmptyState icon={<HiOutlineSupport />} title="No complaints" description="No consumer complaints yet." />
      ) : (
        <div className="space-y-3">
          {complaints.map((c, i) => (
            <motion.div key={c._id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
              <Card hover padding="p-5" className="cursor-pointer" >
                <div onClick={() => { setSelected(c); setStatus(c.status); setResponse(c.adminResponse || ""); }}>
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-mono text-[var(--muted)]">{c.ticketId}</span>
                      <Badge status={c.status} />
                      <span className={`text-xs font-semibold capitalize px-2 py-0.5 rounded-full ${priorityColors[c.priority]}`}>{c.priority}</span>
                    </div>
                    <span className="text-xs text-[var(--muted)]">{formatDateTime(c.createdAt)}</span>
                  </div>
                  <h4 className="font-semibold">{c.subject}</h4>
                  <p className="text-sm text-[var(--muted)] mt-1 line-clamp-2">{c.description}</p>
                  <div className="flex items-center gap-4 mt-3 text-xs text-[var(--muted)]">
                    <span>By: <strong>{c.userId?.name}</strong> ({c.userId?.consumerId})</span>
                    <span className="capitalize px-2 py-0.5 rounded-full bg-[var(--muted-bg)]">{c.category.replace("_", " ")}</span>
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      <Modal isOpen={!!selected} onClose={() => setSelected(null)} title="Respond to Complaint" size="lg">
        {selected && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-[var(--muted-bg)]">
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-sm">{selected.ticketId}</span>
                <Badge status={selected.status} />
              </div>
              <h3 className="font-bold text-lg">{selected.subject}</h3>
              <p className="text-sm text-[var(--muted)] mt-2">{selected.description}</p>
              <div className="flex items-center gap-3 mt-3 text-xs text-[var(--muted)]">
                <span>From: {selected.userId?.name} ({selected.userId?.email})</span>
              </div>
            </div>

            <Select label="Update Status" value={status} onChange={(e) => setStatus(e.target.value)} options={[
              { value: "open", label: "Open" },
              { value: "in_progress", label: "In Progress" },
              { value: "resolved", label: "Resolved" },
              { value: "closed", label: "Closed" },
            ]} />

            <div className="space-y-1.5">
              <label className="block text-sm font-medium">Admin Response</label>
              <textarea
                value={response}
                onChange={(e) => setResponse(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border text-sm"
                style={{ background: "var(--input-bg)", borderColor: "var(--input-border)" }}
                rows={4}
                placeholder="Write your response to the consumer..."
              />
            </div>

            <Button onClick={handleRespond} loading={submitting} className="w-full">Send Response</Button>
          </div>
        )}
      </Modal>
    </div>
  );
}
