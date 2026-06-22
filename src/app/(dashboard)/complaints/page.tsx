"use client";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { HiOutlineSupport, HiOutlinePlus, HiOutlineClock, HiOutlineCheckCircle } from "react-icons/hi";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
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
  resolvedAt?: string;
  createdAt: string;
}

export default function ComplaintsPage() {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [form, setForm] = useState({ category: "incorrect_billing", subject: "", description: "", priority: "medium" });
  const [submitting, setSubmitting] = useState(false);

  const fetchComplaints = async () => {
    try {
      const data = await apiFetch<{ complaints: Complaint[] }>("/api/complaints");
      setComplaints(data.complaints);
    } catch {
      //
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchComplaints(); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiFetch("/api/complaints", { method: "POST", body: JSON.stringify(form) });
      toast.success("Complaint submitted successfully!");
      setModalOpen(false);
      setForm({ category: "incorrect_billing", subject: "", description: "", priority: "medium" });
      fetchComplaints();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to submit");
    } finally {
      setSubmitting(false);
    }
  };

  const priorityColors: Record<string, string> = {
    low: "text-green-500", medium: "text-yellow-500", high: "text-orange-500", critical: "text-red-500",
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Complaints & Support</h1>
          <p className="text-sm text-[var(--muted)]">Raise and track your complaints</p>
        </div>
        <Button onClick={() => setModalOpen(true)} icon={<HiOutlinePlus />}>New Complaint</Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card delay={0}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-yellow-100 dark:bg-yellow-900/30 flex items-center justify-center">
              <HiOutlineClock className="text-yellow-500" size={20} />
            </div>
            <div>
              <p className="text-xs text-[var(--muted)]">Open</p>
              <p className="text-xl font-bold">{complaints.filter((c) => c.status === "open" || c.status === "in_progress").length}</p>
            </div>
          </div>
        </Card>
        <Card delay={0.1}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
              <HiOutlineCheckCircle className="text-green-500" size={20} />
            </div>
            <div>
              <p className="text-xs text-[var(--muted)]">Resolved</p>
              <p className="text-xl font-bold">{complaints.filter((c) => c.status === "resolved").length}</p>
            </div>
          </div>
        </Card>
        <Card delay={0.2}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
              <HiOutlineSupport className="text-blue-500" size={20} />
            </div>
            <div>
              <p className="text-xs text-[var(--muted)]">Total</p>
              <p className="text-xl font-bold">{complaints.length}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Complaints List */}
      {complaints.length === 0 ? (
        <EmptyState
          icon={<HiOutlineSupport />}
          title="No complaints"
          description="You haven't raised any complaints yet."
          action={<Button onClick={() => setModalOpen(true)} icon={<HiOutlinePlus />}>Raise Complaint</Button>}
        />
      ) : (
        <div className="space-y-3">
          {complaints.map((c, i) => (
            <motion.div
              key={c._id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Card hover padding="p-0" className="cursor-pointer" >
                <div className="p-5" onClick={() => setSelectedComplaint(c)}>
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-mono text-[var(--muted)]">{c.ticketId}</span>
                      <Badge status={c.status} />
                      <span className={`text-xs font-semibold capitalize ${priorityColors[c.priority]}`}>{c.priority}</span>
                    </div>
                    <span className="text-xs text-[var(--muted)]">{formatDateTime(c.createdAt)}</span>
                  </div>
                  <h4 className="font-semibold mb-1">{c.subject}</h4>
                  <p className="text-sm text-[var(--muted)] line-clamp-2">{c.description}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <span className="text-xs px-2 py-0.5 rounded-full bg-[var(--muted-bg)] capitalize">{c.category.replace("_", " ")}</span>
                  </div>
                  {c.adminResponse && (
                    <div className="mt-3 p-3 rounded-lg bg-blue-50 dark:bg-blue-950/20 border border-blue-500/20">
                      <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 mb-1">Admin Response:</p>
                      <p className="text-sm">{c.adminResponse}</p>
                    </div>
                  )}
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      {/* New Complaint Modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Raise a Complaint">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Select
            label="Category"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            options={[
              { value: "incorrect_billing", label: "Incorrect Billing" },
              { value: "power_outage", label: "Power Outage" },
              { value: "meter_issue", label: "Meter Issue" },
              { value: "voltage_fluctuation", label: "Voltage Fluctuation" },
              { value: "new_connection", label: "New Connection" },
              { value: "other", label: "Other" },
            ]}
          />
          <Input label="Subject" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Brief description of the issue" required />
          <div className="space-y-1.5">
            <label className="block text-sm font-medium">Description</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border text-sm"
              style={{ background: "var(--input-bg)", borderColor: "var(--input-border)" }}
              rows={4}
              placeholder="Provide detailed description of your issue..."
              required
            />
          </div>
          <Select
            label="Priority"
            value={form.priority}
            onChange={(e) => setForm({ ...form, priority: e.target.value })}
            options={[
              { value: "low", label: "Low" },
              { value: "medium", label: "Medium" },
              { value: "high", label: "High" },
              { value: "critical", label: "Critical" },
            ]}
          />
          <Button type="submit" loading={submitting} className="w-full">Submit Complaint</Button>
        </form>
      </Modal>

      {/* View Complaint Modal */}
      <Modal isOpen={!!selectedComplaint} onClose={() => setSelectedComplaint(null)} title="Complaint Details" size="lg">
        {selectedComplaint && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <span className="font-mono text-sm">{selectedComplaint.ticketId}</span>
              <Badge status={selectedComplaint.status} />
            </div>
            <div>
              <h3 className="text-lg font-bold">{selectedComplaint.subject}</h3>
              <p className="text-sm text-[var(--muted)] mt-2">{selectedComplaint.description}</p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 rounded-xl bg-[var(--muted-bg)]">
                <p className="text-xs text-[var(--muted)]">Category</p>
                <p className="text-sm font-medium capitalize">{selectedComplaint.category.replace("_", " ")}</p>
              </div>
              <div className="p-3 rounded-xl bg-[var(--muted-bg)]">
                <p className="text-xs text-[var(--muted)]">Priority</p>
                <p className={`text-sm font-semibold capitalize ${priorityColors[selectedComplaint.priority]}`}>{selectedComplaint.priority}</p>
              </div>
              <div className="p-3 rounded-xl bg-[var(--muted-bg)]">
                <p className="text-xs text-[var(--muted)]">Created</p>
                <p className="text-sm">{formatDateTime(selectedComplaint.createdAt)}</p>
              </div>
              {selectedComplaint.resolvedAt && (
                <div className="p-3 rounded-xl bg-[var(--muted-bg)]">
                  <p className="text-xs text-[var(--muted)]">Resolved</p>
                  <p className="text-sm">{formatDateTime(selectedComplaint.resolvedAt)}</p>
                </div>
              )}
            </div>
            {selectedComplaint.adminResponse && (
              <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-950/20 border border-blue-500/20">
                <p className="text-sm font-semibold text-blue-600 dark:text-blue-400 mb-1">Admin Response</p>
                <p className="text-sm">{selectedComplaint.adminResponse}</p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
