"use client";
import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { HiOutlineUserGroup, HiOutlineSearch, HiOutlinePencil, HiOutlineBan } from "react-icons/hi";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import EmptyState from "@/components/ui/EmptyState";
import { apiFetch } from "@/utils/api";
import { formatDate } from "@/utils/helpers";
import toast from "react-hot-toast";

interface Consumer {
  _id: string;
  consumerId: string;
  name: string;
  email: string;
  phone: string;
  meterNumber: string;
  connectionType: string;
  address: string;
  city: string;
  isActive: boolean;
  createdAt: string;
}

export default function ConsumersPage() {
  const [consumers, setConsumers] = useState<Consumer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [editConsumer, setEditConsumer] = useState<Consumer | null>(null);
  const [editForm, setEditForm] = useState({ name: "", phone: "", address: "", city: "" });

  const fetchConsumers = useCallback(async () => {
    try {
      const url = search ? `/api/consumers?search=${encodeURIComponent(search)}` : "/api/consumers";
      const data = await apiFetch<{ consumers: Consumer[] }>(url);
      setConsumers(data.consumers);
    } catch { /* */ } finally { setLoading(false); }
  }, [search]);

  useEffect(() => { fetchConsumers(); }, [fetchConsumers]);

  const handleEdit = (c: Consumer) => {
    setEditConsumer(c);
    setEditForm({ name: c.name, phone: c.phone, address: c.address, city: c.city });
  };

  const handleSave = async () => {
    if (!editConsumer) return;
    try {
      await apiFetch(`/api/consumers/${editConsumer._id}`, { method: "PUT", body: JSON.stringify(editForm) });
      toast.success("Consumer updated!");
      setEditConsumer(null);
      fetchConsumers();
    } catch (err: unknown) { toast.error(err instanceof Error ? err.message : "Failed"); }
  };

  const handleToggle = async (id: string, isActive: boolean) => {
    try {
      if (isActive) {
        await apiFetch(`/api/consumers/${id}`, { method: "DELETE" });
        toast.success("Consumer deactivated");
      } else {
        await apiFetch(`/api/consumers/${id}`, { method: "PUT", body: JSON.stringify({ isActive: true }) });
        toast.success("Consumer activated");
      }
      fetchConsumers();
    } catch { toast.error("Failed"); }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Consumers</h1>
          <p className="text-sm text-[var(--muted)]">{consumers.length} registered consumers</p>
        </div>
      </div>

      {/* Search */}
      <div className="flex gap-3">
        <div className="flex-1 relative">
          <HiOutlineSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, consumer ID, or meter number..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm"
            style={{ background: "var(--input-bg)", borderColor: "var(--input-border)" }}
          />
        </div>
      </div>

      {consumers.length === 0 ? (
        <EmptyState icon={<HiOutlineUserGroup />} title="No consumers found" description="No consumers match your search." />
      ) : (
        <Card padding="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[var(--muted)] border-b" style={{ borderColor: "var(--card-border)" }}>
                  <th className="p-4 font-medium">Consumer</th>
                  <th className="p-4 font-medium">Contact</th>
                  <th className="p-4 font-medium">Meter</th>
                  <th className="p-4 font-medium">Type</th>
                  <th className="p-4 font-medium">Status</th>
                  <th className="p-4 font-medium">Joined</th>
                  <th className="p-4 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {consumers.map((c, i) => (
                  <motion.tr
                    key={c._id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.03 }}
                    className="border-b last:border-0 hover:bg-[var(--muted-bg)] transition-colors"
                    style={{ borderColor: "var(--card-border)" }}
                  >
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-orange-500 to-blue-500 flex items-center justify-center text-white text-xs font-bold">
                          {c.name.charAt(0)}
                        </div>
                        <div>
                          <p className="font-medium">{c.name}</p>
                          <p className="text-xs text-[var(--muted)] font-mono">{c.consumerId}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <p className="text-xs">{c.email}</p>
                      <p className="text-xs text-[var(--muted)]">{c.phone}</p>
                    </td>
                    <td className="p-4 font-mono text-xs">{c.meterNumber}</td>
                    <td className="p-4 capitalize text-xs">{c.connectionType}</td>
                    <td className="p-4"><Badge status={c.isActive ? "verified" : "closed"} label={c.isActive ? "Active" : "Inactive"} /></td>
                    <td className="p-4 text-xs">{formatDate(c.createdAt)}</td>
                    <td className="p-4">
                      <div className="flex items-center gap-1">
                        <button onClick={() => handleEdit(c)} className="p-1.5 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-950/20 text-blue-500"><HiOutlinePencil /></button>
                        <button onClick={() => handleToggle(c._id, c.isActive)} className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/20 text-red-500"><HiOutlineBan /></button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal isOpen={!!editConsumer} onClose={() => setEditConsumer(null)} title="Edit Consumer">
        <div className="space-y-4">
          <Input label="Name" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
          <Input label="Phone" value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} />
          <Input label="Address" value={editForm.address} onChange={(e) => setEditForm({ ...editForm, address: e.target.value })} />
          <Input label="City" value={editForm.city} onChange={(e) => setEditForm({ ...editForm, city: e.target.value })} />
          <Button onClick={handleSave} className="w-full">Save Changes</Button>
        </div>
      </Modal>
    </div>
  );
}
