"use client";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { HiOutlineCash, HiOutlinePlus, HiOutlinePencil, HiOutlineTrash } from "react-icons/hi";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import { apiFetch } from "@/utils/api";
import { formatCurrency } from "@/utils/helpers";
import toast from "react-hot-toast";

interface Slab {
  minUnits: number;
  maxUnits: number;
  ratePerUnit: number;
}

interface Tariff {
  _id: string;
  name: string;
  connectionType: string;
  slabs: Slab[];
  fixedCharge: number;
  taxPercentage: number;
  lateFeePerDay: number;
  dueDays: number;
  isActive: boolean;
}

export default function TariffsPage() {
  const [tariffs, setTariffs] = useState<Tariff[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editTariff, setEditTariff] = useState<Tariff | null>(null);
  const [form, setForm] = useState({
    name: "", connectionType: "domestic", fixedCharge: "50", taxPercentage: "18", lateFeePerDay: "10", dueDays: "15", isActive: true,
    slabs: [{ minUnits: 0, maxUnits: 100, ratePerUnit: 5 }, { minUnits: 100, maxUnits: 300, ratePerUnit: 7 }, { minUnits: 300, maxUnits: 9999, ratePerUnit: 10 }],
  });

  const fetchTariffs = async () => {
    try { const data = await apiFetch<{ tariffs: Tariff[] }>("/api/admin/tariffs"); setTariffs(data.tariffs); }
    catch { /* */ } finally { setLoading(false); }
  };

  useEffect(() => { fetchTariffs(); }, []);

  const openCreate = () => {
    setEditTariff(null);
    setForm({
      name: "", connectionType: "domestic", fixedCharge: "50", taxPercentage: "18", lateFeePerDay: "10", dueDays: "15", isActive: true,
      slabs: [{ minUnits: 0, maxUnits: 100, ratePerUnit: 5 }, { minUnits: 100, maxUnits: 300, ratePerUnit: 7 }, { minUnits: 300, maxUnits: 9999, ratePerUnit: 10 }],
    });
    setModalOpen(true);
  };

  const openEdit = (t: Tariff) => {
    setEditTariff(t);
    setForm({
      name: t.name, connectionType: t.connectionType,
      fixedCharge: t.fixedCharge.toString(), taxPercentage: t.taxPercentage.toString(),
      lateFeePerDay: t.lateFeePerDay.toString(), dueDays: t.dueDays.toString(),
      isActive: t.isActive, slabs: t.slabs,
    });
    setModalOpen(true);
  };

  const handleSave = async () => {
    const body = {
      name: form.name, connectionType: form.connectionType,
      fixedCharge: parseFloat(form.fixedCharge), taxPercentage: parseFloat(form.taxPercentage),
      lateFeePerDay: parseFloat(form.lateFeePerDay), dueDays: parseInt(form.dueDays),
      isActive: form.isActive, slabs: form.slabs,
    };
    try {
      if (editTariff) {
        await apiFetch(`/api/admin/tariffs/${editTariff._id}`, { method: "PUT", body: JSON.stringify(body) });
        toast.success("Tariff updated!");
      } else {
        await apiFetch("/api/admin/tariffs", { method: "POST", body: JSON.stringify(body) });
        toast.success("Tariff created!");
      }
      setModalOpen(false);
      fetchTariffs();
    } catch (err: unknown) { toast.error(err instanceof Error ? err.message : "Failed"); }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiFetch(`/api/admin/tariffs/${id}`, { method: "DELETE" });
      toast.success("Tariff deleted");
      fetchTariffs();
    } catch { toast.error("Failed to delete"); }
  };

  const updateSlab = (index: number, field: keyof Slab, value: number) => {
    const newSlabs = [...form.slabs];
    newSlabs[index] = { ...newSlabs[index], [field]: value };
    setForm({ ...form, slabs: newSlabs });
  };

  const addSlab = () => {
    const last = form.slabs[form.slabs.length - 1];
    setForm({ ...form, slabs: [...form.slabs, { minUnits: last.maxUnits, maxUnits: last.maxUnits + 200, ratePerUnit: last.ratePerUnit + 3 }] });
  };

  const removeSlab = (index: number) => {
    if (form.slabs.length <= 1) return;
    setForm({ ...form, slabs: form.slabs.filter((_, i) => i !== index) });
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Tariff Rates</h1>
          <p className="text-sm text-[var(--muted)]">Manage slab-based pricing dynamically</p>
        </div>
        <Button onClick={openCreate} icon={<HiOutlinePlus />}>New Tariff</Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {tariffs.map((t, i) => (
          <motion.div key={t._id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Card hover>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold">{t.name}</h3>
                <Badge status={t.isActive ? "verified" : "closed"} label={t.isActive ? "Active" : "Inactive"} />
              </div>
              <p className="text-xs text-[var(--muted)] capitalize mb-4">{t.connectionType} Connection</p>

              {/* Slabs */}
              <div className="space-y-2 mb-4">
                {t.slabs.map((s, j) => (
                  <div key={j} className="flex justify-between items-center p-2 rounded-lg bg-[var(--muted-bg)] text-sm">
                    <span className="text-[var(--muted)]">{s.minUnits}-{s.maxUnits} units</span>
                    <span className="font-bold text-orange-500">{formatCurrency(s.ratePerUnit)}/unit</span>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs text-[var(--muted)]">
                <div className="p-2 rounded-lg bg-[var(--muted-bg)]">
                  <p>Fixed Charge</p><p className="font-semibold text-[var(--foreground)]">{formatCurrency(t.fixedCharge)}</p>
                </div>
                <div className="p-2 rounded-lg bg-[var(--muted-bg)]">
                  <p>Tax</p><p className="font-semibold text-[var(--foreground)]">{t.taxPercentage}%</p>
                </div>
                <div className="p-2 rounded-lg bg-[var(--muted-bg)]">
                  <p>Late Fee</p><p className="font-semibold text-[var(--foreground)]">{formatCurrency(t.lateFeePerDay)}/day</p>
                </div>
                <div className="p-2 rounded-lg bg-[var(--muted-bg)]">
                  <p>Due Days</p><p className="font-semibold text-[var(--foreground)]">{t.dueDays} days</p>
                </div>
              </div>

              <div className="flex gap-2 mt-4">
                <Button size="sm" variant="ghost" onClick={() => openEdit(t)} icon={<HiOutlinePencil />} className="flex-1 border" style={{ borderColor: "var(--card-border)" } as React.CSSProperties}>Edit</Button>
                <Button size="sm" variant="danger" onClick={() => handleDelete(t._id)} icon={<HiOutlineTrash />} className="flex-1">Delete</Button>
              </div>
            </Card>
          </motion.div>
        ))}
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editTariff ? "Edit Tariff" : "Create Tariff"} size="lg">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label="Tariff Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Domestic Tariff 2024" />
            <Select label="Connection Type" value={form.connectionType} onChange={(e) => setForm({ ...form, connectionType: e.target.value })} options={[
              { value: "domestic", label: "Domestic" }, { value: "commercial", label: "Commercial" }, { value: "industrial", label: "Industrial" },
            ]} />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium">Slab Rates</label>
              <button onClick={addSlab} className="text-xs text-orange-500 font-medium hover:text-orange-600">+ Add Slab</button>
            </div>
            {form.slabs.map((slab, i) => (
              <div key={i} className="flex items-center gap-2 mb-2">
                <input type="number" value={slab.minUnits} onChange={(e) => updateSlab(i, "minUnits", +e.target.value)} className="w-24 px-3 py-2 rounded-lg border text-sm" style={{ background: "var(--input-bg)", borderColor: "var(--input-border)" }} />
                <span className="text-[var(--muted)]">to</span>
                <input type="number" value={slab.maxUnits} onChange={(e) => updateSlab(i, "maxUnits", +e.target.value)} className="w-24 px-3 py-2 rounded-lg border text-sm" style={{ background: "var(--input-bg)", borderColor: "var(--input-border)" }} />
                <span className="text-[var(--muted)]">units @</span>
                <input type="number" value={slab.ratePerUnit} onChange={(e) => updateSlab(i, "ratePerUnit", +e.target.value)} className="w-20 px-3 py-2 rounded-lg border text-sm" style={{ background: "var(--input-bg)", borderColor: "var(--input-border)" }} />
                <span className="text-[var(--muted)] text-sm">₹/unit</span>
                {form.slabs.length > 1 && (
                  <button onClick={() => removeSlab(i)} className="text-red-500 hover:text-red-600"><HiOutlineTrash /></button>
                )}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input label="Fixed Charge (₹)" type="number" value={form.fixedCharge} onChange={(e) => setForm({ ...form, fixedCharge: e.target.value })} />
            <Input label="Tax (%)" type="number" value={form.taxPercentage} onChange={(e) => setForm({ ...form, taxPercentage: e.target.value })} />
            <Input label="Late Fee (₹/day)" type="number" value={form.lateFeePerDay} onChange={(e) => setForm({ ...form, lateFeePerDay: e.target.value })} />
            <Input label="Due Days" type="number" value={form.dueDays} onChange={(e) => setForm({ ...form, dueDays: e.target.value })} />
          </div>

          <div className="flex items-center gap-2">
            <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="rounded" />
            <span className="text-sm">Set as active tariff</span>
          </div>

          <Button onClick={handleSave} className="w-full">{editTariff ? "Update Tariff" : "Create Tariff"}</Button>
        </div>
      </Modal>
    </div>
  );
}
