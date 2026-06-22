"use client";
import { useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FaBolt } from "react-icons/fa";
import { HiOutlineUser, HiOutlineMail, HiOutlineLockClosed, HiOutlinePhone, HiOutlineEye, HiOutlineEyeOff } from "react-icons/hi";
import toast from "react-hot-toast";
import { apiFetch } from "@/utils/api";
import useStore from "@/store/useStore";
import Button from "@/components/ui/Button";

export default function RegisterPage() {
  const [form, setForm] = useState({
    name: "", email: "", phone: "", password: "", confirmPassword: "",
    address: "", city: "", state: "", pincode: "", connectionType: "domestic",
  });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);
  const { setUser, setToken } = useStore();
  const router = useRouter();

  const update = (field: string, value: string) => setForm((f) => ({ ...f, [field]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }
    setLoading(true);
    try {
      const data = await apiFetch<{ token: string; user: Parameters<typeof setUser>[0] }>("/api/auth/register", {
        method: "POST",
        body: JSON.stringify(form),
      });
      setToken(data.token);
      setUser(data.user);
      toast.success("Account created successfully!");
      router.push("/overview");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 relative overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute top-20 right-20 w-72 h-72 bg-blue-500/10 rounded-full blur-3xl" />
          <div className="absolute bottom-20 left-20 w-96 h-96 bg-orange-500/10 rounded-full blur-3xl" />
        </div>
        <div className="relative z-10 flex flex-col items-center justify-center w-full px-12">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} className="text-center">
            <motion.div
              animate={{ y: [0, -10, 0] }}
              transition={{ duration: 3, repeat: Infinity }}
              className="w-24 h-24 mx-auto mb-8 rounded-3xl bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center shadow-2xl shadow-orange-500/30"
            >
              <FaBolt className="text-white text-4xl" />
            </motion.div>
            <h1 className="text-4xl font-bold text-white mb-4">Join VoltBill</h1>
            <p className="text-lg text-slate-400 max-w-md">
              Start managing your electricity bills smarter with AI-powered insights and real-time tracking.
            </p>

            <div className="mt-10 space-y-4 text-left max-w-sm mx-auto">
              {[
                "Real-time consumption tracking",
                "AI-powered bill predictions",
                "Instant digital payments",
                "Smart energy saving tips",
              ].map((item, i) => (
                <motion.div
                  key={item}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.5 + i * 0.15 }}
                  className="flex items-center gap-3 text-slate-300 text-sm"
                >
                  <span className="w-6 h-6 rounded-full bg-green-500/20 text-green-400 flex items-center justify-center text-xs">✓</span>
                  {item}
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>

      {/* Right Panel */}
      <div className="flex-1 flex items-center justify-center p-6 bg-[var(--background)] overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          className="w-full max-w-md"
        >
          <div className="lg:hidden flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center">
              <FaBolt className="text-white" />
            </div>
            <h1 className="text-2xl font-bold gradient-text">VoltBill</h1>
          </div>

          <h2 className="text-3xl font-bold mb-2">Create Account</h2>
          <p className="text-[var(--muted)] mb-6">Step {step} of 2 — {step === 1 ? "Personal Details" : "Address & Connection"}</p>

          {/* Progress bar */}
          <div className="flex gap-2 mb-6">
            <div className={`h-1.5 flex-1 rounded-full ${step >= 1 ? "bg-orange-500" : "bg-[var(--muted-bg)]"}`} />
            <div className={`h-1.5 flex-1 rounded-full ${step >= 2 ? "bg-orange-500" : "bg-[var(--muted-bg)]"}`} />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {step === 1 ? (
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
                <div className="relative">
                  <HiOutlineUser className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
                  <input type="text" value={form.name} onChange={(e) => update("name", e.target.value)} placeholder="Full Name" required
                    className="w-full pl-10 pr-4 py-3 rounded-xl border text-sm" style={{ background: "var(--input-bg)", borderColor: "var(--input-border)" }} />
                </div>
                <div className="relative">
                  <HiOutlineMail className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
                  <input type="email" value={form.email} onChange={(e) => update("email", e.target.value)} placeholder="Email Address" required
                    className="w-full pl-10 pr-4 py-3 rounded-xl border text-sm" style={{ background: "var(--input-bg)", borderColor: "var(--input-border)" }} />
                </div>
                <div className="relative">
                  <HiOutlinePhone className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
                  <input type="tel" value={form.phone} onChange={(e) => update("phone", e.target.value)} placeholder="Phone Number" required
                    className="w-full pl-10 pr-4 py-3 rounded-xl border text-sm" style={{ background: "var(--input-bg)", borderColor: "var(--input-border)" }} />
                </div>
                <div className="relative">
                  <HiOutlineLockClosed className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
                  <input type={showPass ? "text" : "password"} value={form.password} onChange={(e) => update("password", e.target.value)} placeholder="Password" required
                    className="w-full pl-10 pr-12 py-3 rounded-xl border text-sm" style={{ background: "var(--input-bg)", borderColor: "var(--input-border)" }} />
                  <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--muted)]">
                    {showPass ? <HiOutlineEyeOff /> : <HiOutlineEye />}
                  </button>
                </div>
                <div className="relative">
                  <HiOutlineLockClosed className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
                  <input type="password" value={form.confirmPassword} onChange={(e) => update("confirmPassword", e.target.value)} placeholder="Confirm Password" required
                    className="w-full pl-10 pr-4 py-3 rounded-xl border text-sm" style={{ background: "var(--input-bg)", borderColor: "var(--input-border)" }} />
                </div>
                <Button type="button" onClick={() => {
                  if (!form.name || !form.email || !form.phone || !form.password) { toast.error("Please fill all fields"); return; }
                  if (form.password !== form.confirmPassword) { toast.error("Passwords don't match"); return; }
                  setStep(2);
                }} className="w-full py-3">
                  Continue
                </Button>
              </motion.div>
            ) : (
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
                <input value={form.address} onChange={(e) => update("address", e.target.value)} placeholder="Address"
                  className="w-full px-4 py-3 rounded-xl border text-sm" style={{ background: "var(--input-bg)", borderColor: "var(--input-border)" }} />
                <div className="grid grid-cols-2 gap-3">
                  <input value={form.city} onChange={(e) => update("city", e.target.value)} placeholder="City"
                    className="w-full px-4 py-3 rounded-xl border text-sm" style={{ background: "var(--input-bg)", borderColor: "var(--input-border)" }} />
                  <input value={form.state} onChange={(e) => update("state", e.target.value)} placeholder="State"
                    className="w-full px-4 py-3 rounded-xl border text-sm" style={{ background: "var(--input-bg)", borderColor: "var(--input-border)" }} />
                </div>
                <input value={form.pincode} onChange={(e) => update("pincode", e.target.value)} placeholder="Pincode"
                  className="w-full px-4 py-3 rounded-xl border text-sm" style={{ background: "var(--input-bg)", borderColor: "var(--input-border)" }} />
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Connection Type</label>
                  <select value={form.connectionType} onChange={(e) => update("connectionType", e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border text-sm" style={{ background: "var(--input-bg)", borderColor: "var(--input-border)" }}>
                    <option value="domestic">Domestic</option>
                    <option value="commercial">Commercial</option>
                    <option value="industrial">Industrial</option>
                  </select>
                </div>
                <div className="flex gap-3">
                  <Button type="button" variant="ghost" onClick={() => setStep(1)} className="flex-1 py-3 border" style={{ borderColor: "var(--input-border)" } as React.CSSProperties}>
                    Back
                  </Button>
                  <Button type="submit" loading={loading} className="flex-1 py-3">
                    Create Account
                  </Button>
                </div>
              </motion.div>
            )}
          </form>

          <p className="mt-6 text-center text-sm text-[var(--muted)]">
            Already have an account?{" "}
            <Link href="/login" className="text-orange-500 font-semibold hover:text-orange-600 transition-colors">
              Sign In
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
