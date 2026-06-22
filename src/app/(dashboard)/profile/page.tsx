"use client";
import { useState } from "react";
import { motion } from "framer-motion";
import { HiOutlineUser, HiOutlineMail, HiOutlinePhone, HiOutlineLocationMarker, HiOutlineLightningBolt } from "react-icons/hi";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import useStore from "@/store/useStore";
import { apiFetch } from "@/utils/api";
import toast from "react-hot-toast";

export default function ProfilePage() {
  const { user, setUser } = useStore();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
    address: user?.address || "",
    city: user?.city || "",
    state: user?.state || "",
    pincode: user?.pincode || "",
  });
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    setLoading(true);
    try {
      const data = await apiFetch<{ user: Parameters<typeof setUser>[0] }>("/api/auth/me", {
        method: "PUT",
        body: JSON.stringify(form),
      });
      setUser(data.user);
      setEditing(false);
      toast.success("Profile updated!");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold">My Profile</h1>
        <p className="text-sm text-[var(--muted)]">Manage your account settings</p>
      </div>

      {/* Profile Header */}
      <Card delay={0}>
        <div className="flex items-center gap-6">
          <motion.div
            whileHover={{ scale: 1.05 }}
            className="w-20 h-20 rounded-2xl bg-gradient-to-br from-orange-500 to-blue-500 flex items-center justify-center text-white text-3xl font-bold shadow-lg"
          >
            {user?.name?.charAt(0)}
          </motion.div>
          <div className="flex-1">
            <h2 className="text-xl font-bold">{user?.name}</h2>
            <p className="text-[var(--muted)] text-sm">{user?.email}</p>
            <div className="flex items-center gap-4 mt-2">
              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400 capitalize">
                {user?.role}
              </span>
              <span className="text-xs text-[var(--muted)]">ID: {user?.consumerId}</span>
            </div>
          </div>
          <Button variant={editing ? "danger" : "outline"} onClick={() => setEditing(!editing)}>
            {editing ? "Cancel" : "Edit Profile"}
          </Button>
        </div>
      </Card>

      {/* Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card delay={0.1}>
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <HiOutlineUser className="text-orange-500" /> Personal Information
          </h3>
          <div className="space-y-4">
            {editing ? (
              <>
                <Input label="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} icon={<HiOutlineUser />} />
                <Input label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} icon={<HiOutlinePhone />} />
              </>
            ) : (
              <>
                <div className="flex items-center gap-3 p-3 rounded-xl bg-[var(--muted-bg)]">
                  <HiOutlineUser className="text-[var(--muted)]" />
                  <div><p className="text-xs text-[var(--muted)]">Name</p><p className="text-sm font-medium">{user?.name}</p></div>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-xl bg-[var(--muted-bg)]">
                  <HiOutlineMail className="text-[var(--muted)]" />
                  <div><p className="text-xs text-[var(--muted)]">Email</p><p className="text-sm font-medium">{user?.email}</p></div>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-xl bg-[var(--muted-bg)]">
                  <HiOutlinePhone className="text-[var(--muted)]" />
                  <div><p className="text-xs text-[var(--muted)]">Phone</p><p className="text-sm font-medium">{user?.phone}</p></div>
                </div>
              </>
            )}
          </div>
        </Card>

        <Card delay={0.2}>
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <HiOutlineLocationMarker className="text-blue-500" /> Address
          </h3>
          <div className="space-y-4">
            {editing ? (
              <>
                <Input label="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
                <div className="grid grid-cols-2 gap-3">
                  <Input label="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
                  <Input label="State" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
                </div>
                <Input label="Pincode" value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} />
              </>
            ) : (
              <>
                <div className="p-3 rounded-xl bg-[var(--muted-bg)]">
                  <p className="text-xs text-[var(--muted)]">Address</p>
                  <p className="text-sm font-medium">{user?.address || "Not set"}</p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-[var(--muted-bg)]">
                    <p className="text-xs text-[var(--muted)]">City</p><p className="text-sm font-medium">{user?.city || "Not set"}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-[var(--muted-bg)]">
                    <p className="text-xs text-[var(--muted)]">State</p><p className="text-sm font-medium">{user?.state || "Not set"}</p>
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[var(--muted-bg)]">
                  <p className="text-xs text-[var(--muted)]">Pincode</p><p className="text-sm font-medium">{user?.pincode || "Not set"}</p>
                </div>
              </>
            )}
          </div>
        </Card>

        <Card delay={0.3} className="md:col-span-2">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <HiOutlineLightningBolt className="text-green-500" /> Connection Details
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-[var(--muted-bg)] text-center">
              <p className="text-xs text-[var(--muted)]">Consumer ID</p>
              <p className="text-sm font-mono font-bold">{user?.consumerId}</p>
            </div>
            <div className="p-4 rounded-xl bg-[var(--muted-bg)] text-center">
              <p className="text-xs text-[var(--muted)]">Meter Number</p>
              <p className="text-sm font-mono font-bold">{user?.meterNumber}</p>
            </div>
            <div className="p-4 rounded-xl bg-[var(--muted-bg)] text-center">
              <p className="text-xs text-[var(--muted)]">Connection Type</p>
              <p className="text-sm font-bold capitalize">{user?.connectionType}</p>
            </div>
            <div className="p-4 rounded-xl bg-[var(--muted-bg)] text-center">
              <p className="text-xs text-[var(--muted)]">Sanctioned Load</p>
              <p className="text-sm font-bold">{user?.sanctionedLoad} kW</p>
            </div>
          </div>
        </Card>
      </div>

      {editing && (
        <div className="flex justify-end">
          <Button onClick={handleSave} loading={loading}>Save Changes</Button>
        </div>
      )}
    </div>
  );
}
