"use client";
import { useEffect, useState, useCallback, Suspense } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useSearchParams } from "next/navigation";
import {
  HiOutlineCreditCard,
  HiOutlineCheckCircle,
  HiOutlineQrcode,
  HiOutlineDeviceMobile,
  HiOutlineCash,
} from "react-icons/hi";
import { FaCcVisa, FaCcMastercard, FaGooglePay } from "react-icons/fa";
import QRCode from "qrcode";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import EmptyState from "@/components/ui/EmptyState";
import { apiFetch } from "@/utils/api";
import { formatCurrency, formatDate } from "@/utils/helpers";
import toast from "react-hot-toast";

interface Payment {
  _id: string;
  paymentId: string;
  amount: number;
  method: string;
  status: string;
  transactionId: string;
  receiptNumber: string;
  paymentDate: string;
  billId?: { billNumber: string; totalAmount: number; billingPeriodStart: string; billingPeriodEnd: string };
}

interface Bill {
  _id: string;
  billNumber: string;
  totalAmount: number;
  unitsConsumed: number;
  status: string;
  dueDate: string;
}

function PaymentsContent() {
  const searchParams = useSearchParams();
  const billId = searchParams.get("billId");
  const [payments, setPayments] = useState<Payment[]>([]);
  const [unpaidBills, setUnpaidBills] = useState<Bill[]>([]);
  const [loading, setLoading] = useState(true);
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [selectedBill, setSelectedBill] = useState<Bill | null>(null);
  const [payMethod, setPayMethod] = useState("upi");
  const [processing, setProcessing] = useState(false);
  const [paySuccess, setPaySuccess] = useState(false);
  const [qrCodeUrl, setQrCodeUrl] = useState("");
  const [successPayment, setSuccessPayment] = useState<Payment | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const [paymentsData, billsData] = await Promise.all([
        apiFetch<{ payments: Payment[] }>("/api/payments"),
        apiFetch<{ bills: Bill[] }>("/api/bills?status=generated"),
      ]);
      setPayments(paymentsData.payments);
      setUnpaidBills(billsData.bills);

      if (billId) {
        const bill = billsData.bills.find((b) => b._id === billId);
        if (bill) {
          setSelectedBill(bill);
          setPayModalOpen(true);
        }
      }
    } catch {
      // handle
    } finally {
      setLoading(false);
    }
  }, [billId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const generateQR = async (text: string) => {
    try {
      const url = await QRCode.toDataURL(text, { width: 200, margin: 2, color: { dark: "#0f172a", light: "#ffffff" } });
      setQrCodeUrl(url);
    } catch {
      // handle
    }
  };

  const handlePayment = async () => {
    if (!selectedBill) return;
    setProcessing(true);

    // Generate QR code
    await generateQR(`upi://pay?pa=voltbill@upi&pn=VoltBill&am=${selectedBill.totalAmount}&tn=Bill-${selectedBill.billNumber}`);

    // Simulate payment processing with animation delay
    await new Promise((r) => setTimeout(r, 3000));

    try {
      const data = await apiFetch<{ payment: Payment }>("/api/payments", {
        method: "POST",
        body: JSON.stringify({ billId: selectedBill._id, method: payMethod }),
      });
      setSuccessPayment(data.payment);
      setPaySuccess(true);
      toast.success("Payment successful!");
      fetchData();
      // Notify other pages (bills, dashboard) to refresh
      window.dispatchEvent(new Event("payment-success"));
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Payment failed");
    } finally {
      setProcessing(false);
    }
  };

  const resetPayModal = () => {
    setPayModalOpen(false);
    setSelectedBill(null);
    setPaySuccess(false);
    setProcessing(false);
    setQrCodeUrl("");
    setSuccessPayment(null);
    setPayMethod("upi");
  };

  const methodIcons: Record<string, React.ReactNode> = {
    upi: <HiOutlineDeviceMobile size={24} />,
    credit_card: <FaCcVisa size={24} />,
    debit_card: <FaCcMastercard size={24} />,
    net_banking: <HiOutlineCash size={24} />,
    wallet: <HiOutlineCreditCard size={24} />,
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Payments</h1>
        <p className="text-sm text-[var(--muted)]">Pay bills and view payment history</p>
      </div>

      {/* Unpaid Bills */}
      {unpaidBills.length > 0 && (
        <Card>
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <HiOutlineCreditCard className="text-orange-500" /> Pending Payments
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {unpaidBills.map((bill) => (
              <motion.div
                key={bill._id}
                whileHover={{ scale: 1.02 }}
                className="p-4 rounded-xl border cursor-pointer hover:border-orange-500/50 transition-all"
                style={{ background: "var(--muted-bg)", borderColor: "var(--card-border)" }}
                onClick={() => { setSelectedBill(bill); setPayModalOpen(true); }}
              >
                <div className="flex justify-between items-start mb-2">
                  <span className="text-xs font-mono text-[var(--muted)]">{bill.billNumber}</span>
                  <Badge status={bill.status} />
                </div>
                <p className="text-xl font-bold">{formatCurrency(bill.totalAmount)}</p>
                <p className="text-xs text-[var(--muted)]">{bill.unitsConsumed} kWh | Due: {formatDate(bill.dueDate)}</p>
                <Button size="sm" className="w-full mt-3">Pay Now</Button>
              </motion.div>
            ))}
          </div>
        </Card>
      )}

      {/* Payment History */}
      <Card>
        <h3 className="font-semibold mb-4">Payment History</h3>
        {payments.length === 0 ? (
          <EmptyState icon={<HiOutlineCreditCard />} title="No payments yet" description="Your payment history will show here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[var(--muted)] border-b" style={{ borderColor: "var(--card-border)" }}>
                  <th className="pb-3 font-medium">Payment ID</th>
                  <th className="pb-3 font-medium">Bill</th>
                  <th className="pb-3 font-medium">Amount</th>
                  <th className="pb-3 font-medium">Method</th>
                  <th className="pb-3 font-medium">Date</th>
                  <th className="pb-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p._id} className="border-b last:border-0 hover:bg-[var(--muted-bg)] transition-colors" style={{ borderColor: "var(--card-border)" }}>
                    <td className="py-3 font-mono text-xs">{p.paymentId}</td>
                    <td className="py-3 text-xs">{p.billId?.billNumber || "N/A"}</td>
                    <td className="py-3 font-semibold">{formatCurrency(p.amount)}</td>
                    <td className="py-3 capitalize">{p.method.replace("_", " ")}</td>
                    <td className="py-3">{formatDate(p.paymentDate)}</td>
                    <td className="py-3"><Badge status={p.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Payment Modal */}
      <Modal isOpen={payModalOpen} onClose={resetPayModal} title={paySuccess ? "Payment Successful!" : "Make Payment"} size="lg">
        <AnimatePresence mode="wait">
          {paySuccess && successPayment ? (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center py-6"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", duration: 0.6 }}
                className="w-24 h-24 mx-auto mb-6 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center"
              >
                <motion.div
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ delay: 0.3 }}
                >
                  <HiOutlineCheckCircle size={48} className="text-green-500" />
                </motion.div>
              </motion.div>
              <h3 className="text-2xl font-bold text-green-500 mb-2">Payment Successful!</h3>
              <p className="text-[var(--muted)] mb-6">Your payment has been processed successfully</p>

              <div className="p-4 rounded-xl bg-[var(--muted-bg)] text-left space-y-2 mb-6">
                <div className="flex justify-between text-sm"><span className="text-[var(--muted)]">Amount</span><span className="font-bold text-green-500">{formatCurrency(successPayment.amount)}</span></div>
                <div className="flex justify-between text-sm"><span className="text-[var(--muted)]">Transaction ID</span><span className="font-mono text-xs">{successPayment.transactionId}</span></div>
                <div className="flex justify-between text-sm"><span className="text-[var(--muted)]">Receipt No</span><span className="font-mono text-xs">{successPayment.receiptNumber}</span></div>
                <div className="flex justify-between text-sm"><span className="text-[var(--muted)]">Method</span><span className="capitalize">{successPayment.method.replace("_", " ")}</span></div>
              </div>

              {/* Confetti-like animation */}
              {[...Array(12)].map((_, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 1, y: 0, x: 0 }}
                  animate={{
                    opacity: 0,
                    y: -100 - Math.random() * 100,
                    x: (Math.random() - 0.5) * 200,
                    rotate: Math.random() * 360,
                  }}
                  transition={{ duration: 1.5, delay: i * 0.05 }}
                  className="absolute w-3 h-3 rounded-full"
                  style={{
                    background: ["#f97316", "#3b82f6", "#22c55e", "#eab308"][i % 4],
                    left: "50%",
                    top: "40%",
                  }}
                />
              ))}

              <Button onClick={resetPayModal} className="w-full">Done</Button>
            </motion.div>
          ) : (
            <motion.div key="payment" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5">
              {selectedBill && (
                <div className="p-4 rounded-xl bg-gradient-to-r from-orange-500/10 to-orange-600/5 border border-orange-500/20">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-xs text-[var(--muted)]">{selectedBill.billNumber}</p>
                      <p className="text-2xl font-bold">{formatCurrency(selectedBill.totalAmount)}</p>
                    </div>
                    <Badge status={selectedBill.status} />
                  </div>
                </div>
              )}

              <div>
                <p className="text-sm font-semibold mb-3">Select Payment Method</p>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { id: "upi", label: "UPI", icon: <FaGooglePay size={20} /> },
                    { id: "credit_card", label: "Credit Card", icon: <FaCcVisa size={20} /> },
                    { id: "debit_card", label: "Debit Card", icon: <FaCcMastercard size={20} /> },
                    { id: "net_banking", label: "Net Banking", icon: <HiOutlineCash size={20} /> },
                  ].map((m) => (
                    <motion.button
                      key={m.id}
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => setPayMethod(m.id)}
                      className={`p-4 rounded-xl border flex items-center gap-3 transition-all ${
                        payMethod === m.id
                          ? "border-orange-500 bg-orange-50 dark:bg-orange-950/20 shadow-lg shadow-orange-500/10"
                          : "hover:border-orange-500/30"
                      }`}
                      style={{ borderColor: payMethod === m.id ? undefined : "var(--card-border)" }}
                    >
                      <div className={payMethod === m.id ? "text-orange-500" : "text-[var(--muted)]"}>
                        {m.icon}
                      </div>
                      <span className={`text-sm font-medium ${payMethod === m.id ? "text-orange-500" : ""}`}>{m.label}</span>
                    </motion.button>
                  ))}
                </div>
              </div>

              {/* QR Code display during processing */}
              {processing && (
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center py-4">
                  <div className="flex flex-col items-center gap-4">
                    {/* Animated processing ring */}
                    <div className="relative">
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                        className="w-16 h-16 border-4 border-orange-200 border-t-orange-500 rounded-full"
                      />
                      <div className="absolute inset-0 flex items-center justify-center">
                        {methodIcons[payMethod]}
                      </div>
                    </div>
                    <p className="text-sm font-medium animate-pulse">Processing payment...</p>

                    {payMethod === "upi" && qrCodeUrl && (
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="p-4 bg-white rounded-2xl shadow-lg"
                      >
                        <img src={qrCodeUrl} alt="Payment QR Code" className="w-48 h-48" />
                        <p className="text-xs text-gray-500 mt-2">Scan to pay</p>
                      </motion.div>
                    )}

                    {/* Animated progress dots */}
                    <div className="flex gap-2">
                      {[0, 1, 2].map((i) => (
                        <motion.div
                          key={i}
                          animate={{ scale: [1, 1.5, 1], opacity: [0.3, 1, 0.3] }}
                          transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.3 }}
                          className="w-3 h-3 rounded-full bg-orange-500"
                        />
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}

              {!processing && (
                <Button onClick={handlePayment} className="w-full py-3" icon={<HiOutlineQrcode />}>
                  Pay {selectedBill ? formatCurrency(selectedBill.totalAmount) : ""}
                </Button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </Modal>
    </div>
  );
}

export default function PaymentsPage() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <PaymentsContent />
    </Suspense>
  );
}
