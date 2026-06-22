"use client";
import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { HiOutlineDocumentText, HiOutlineDownload, HiOutlineEye, HiOutlineCreditCard } from "react-icons/hi";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import EmptyState from "@/components/ui/EmptyState";
import { apiFetch } from "@/utils/api";
import { formatCurrency, formatDate } from "@/utils/helpers";
import { useRouter } from "next/navigation";
import useStore from "@/store/useStore";

interface BillUser {
  name: string;
  consumerId: string;
  meterNumber: string;
  email: string;
  address: string;
  city: string;
  state?: string;
  pincode?: string;
  phone?: string;
  connectionType?: string;
  sanctionedLoad?: number;
}

interface Bill {
  _id: string;
  billNumber: string;
  totalAmount: number;
  unitsConsumed: number;
  previousReading: number;
  currentReading: number;
  status: string;
  dueDate: string;
  billingPeriodStart: string;
  billingPeriodEnd: string;
  generatedAt?: string;
  chargeBreakdown: {
    slabCharges: { slab: string; units: number; rate: number; amount: number }[];
    energyCharge: number;
    fixedCharge: number;
    taxAmount: number;
    lateFee: number;
    totalAmount: number;
  };
  userId?: BillUser;
}

export default function BillsPage() {
  const { user } = useStore();
  const [bills, setBills] = useState<Bill[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedBill, setSelectedBill] = useState<Bill | null>(null);
  const [filter, setFilter] = useState("all");
  const router = useRouter();

  const fetchBills = useCallback(async () => {
    try {
      const url = filter === "all" ? "/api/bills" : `/api/bills?status=${filter}`;
      const data = await apiFetch<{ bills: Bill[] }>(url);
      setBills(data.bills);
    } catch {
      // handle
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => { fetchBills(); }, [fetchBills]);

  // Listen for payment success events
  useEffect(() => {
    const handler = () => { fetchBills(); };
    window.addEventListener("payment-success", handler);
    return () => window.removeEventListener("payment-success", handler);
  }, [fetchBills]);

  const openBillView = (bill: Bill) => {
    // Open the bill in a new window with proper format
    const billUser = bill.userId || {
      name: user?.name || "Consumer",
      consumerId: user?.consumerId || "",
      meterNumber: user?.meterNumber || "",
      email: user?.email || "",
      address: user?.address || "",
      city: user?.city || "",
      state: user?.state || "",
      pincode: user?.pincode || "",
      phone: user?.phone || "",
      connectionType: user?.connectionType || "domestic",
      sanctionedLoad: user?.sanctionedLoad || 3,
    };

    const win = window.open("", "_blank", "width=900,height=1200");
    if (!win) return;

    win.document.write(generateBillHTML(bill, billUser));
    win.document.close();
  };

  const downloadBillPDF = (bill: Bill) => {
    const billUser = bill.userId || {
      name: user?.name || "Consumer",
      consumerId: user?.consumerId || "",
      meterNumber: user?.meterNumber || "",
      email: user?.email || "",
      address: user?.address || "",
      city: user?.city || "",
      state: user?.state || "",
      pincode: user?.pincode || "",
      phone: user?.phone || "",
      connectionType: user?.connectionType || "domestic",
      sanctionedLoad: user?.sanctionedLoad || 3,
    };

    const win = window.open("", "_blank");
    if (!win) return;
    win.document.write(generateBillHTML(bill, billUser));
    win.document.close();
    setTimeout(() => win.print(), 500);
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">My Bills</h1>
          <p className="text-sm text-[var(--muted)]">View and manage your electricity bills</p>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        {["all", "generated", "paid", "overdue"].map((f) => (
          <button
            key={f}
            onClick={() => { setFilter(f); setLoading(true); }}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${
              filter === f
                ? "bg-orange-500 text-white shadow-lg shadow-orange-500/25"
                : "bg-[var(--muted-bg)] text-[var(--muted)] hover:text-[var(--foreground)]"
            }`}
          >
            {f === "all" ? "All Bills" : f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {/* Bills grid */}
      {bills.length === 0 ? (
        <EmptyState
          icon={<HiOutlineDocumentText />}
          title="No bills found"
          description="Your electricity bills will appear here once generated."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <AnimatePresence>
            {bills.map((bill, i) => (
              <motion.div
                key={bill._id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <Card hover padding="p-0">
                  <div className="p-5">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-mono text-[var(--muted)]">{bill.billNumber}</span>
                      <Badge status={bill.status} />
                    </div>
                    <p className="text-2xl font-bold mb-1">{formatCurrency(bill.totalAmount)}</p>
                    <p className="text-sm text-[var(--muted)]">{bill.unitsConsumed} kWh consumed</p>
                    <div className="flex items-center justify-between mt-3 pt-3 border-t text-xs text-[var(--muted)]" style={{ borderColor: "var(--card-border)" }}>
                      <span>{formatDate(bill.billingPeriodStart)}</span>
                      <span>Due: {formatDate(bill.dueDate)}</span>
                    </div>
                  </div>
                  <div className="flex border-t" style={{ borderColor: "var(--card-border)" }}>
                    <button
                      onClick={() => openBillView(bill)}
                      className="flex-1 flex items-center justify-center gap-1.5 py-3 text-sm text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-950/20 transition-colors"
                    >
                      <HiOutlineEye /> View
                    </button>
                    <div className="w-px" style={{ background: "var(--card-border)" }} />
                    <button
                      onClick={() => downloadBillPDF(bill)}
                      className="flex-1 flex items-center justify-center gap-1.5 py-3 text-sm text-green-500 hover:bg-green-50 dark:hover:bg-green-950/20 transition-colors"
                    >
                      <HiOutlineDownload /> PDF
                    </button>
                    {bill.status !== "paid" && (
                      <>
                        <div className="w-px" style={{ background: "var(--card-border)" }} />
                        <button
                          onClick={() => router.push(`/payments?billId=${bill._id}`)}
                          className="flex-1 flex items-center justify-center gap-1.5 py-3 text-sm text-orange-500 hover:bg-orange-50 dark:hover:bg-orange-950/20 transition-colors"
                        >
                          <HiOutlineCreditCard /> Pay
                        </button>
                      </>
                    )}
                  </div>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Bill Detail Modal */}
      <Modal isOpen={!!selectedBill} onClose={() => setSelectedBill(null)} title="Bill Details" size="lg">
        {selectedBill && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-[var(--muted-bg)]">
                <p className="text-xs text-[var(--muted)]">Bill Number</p>
                <p className="font-mono font-semibold">{selectedBill.billNumber}</p>
              </div>
              <div className="p-4 rounded-xl bg-[var(--muted-bg)]">
                <p className="text-xs text-[var(--muted)]">Status</p>
                <Badge status={selectedBill.status} />
              </div>
            </div>
            <div className="text-center py-4">
              <p className="text-3xl font-bold text-orange-500">{formatCurrency(selectedBill.totalAmount)}</p>
              <p className="text-sm text-[var(--muted)]">{selectedBill.unitsConsumed} kWh consumed</p>
            </div>
            <div className="flex gap-3">
              <Button variant="secondary" onClick={() => { setSelectedBill(null); openBillView(selectedBill); }} className="flex-1">
                View Full Bill
              </Button>
              {selectedBill.status !== "paid" && (
                <Button onClick={() => { setSelectedBill(null); router.push(`/payments?billId=${selectedBill._id}`); }} className="flex-1">
                  Pay Now
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function generateBillHTML(bill: Bill, billUser: BillUser): string {
  const slabRows = bill.chargeBreakdown.slabCharges
    .map(
      (s) => `
    <tr>
      <td style="padding:10px 12px; border-bottom:1px solid #e2e8f0;">${s.slab} units</td>
      <td style="padding:10px 12px; border-bottom:1px solid #e2e8f0; text-align:center;">${s.units}</td>
      <td style="padding:10px 12px; border-bottom:1px solid #e2e8f0; text-align:center;">₹${s.rate.toFixed(2)}</td>
      <td style="padding:10px 12px; border-bottom:1px solid #e2e8f0; text-align:right;">₹${s.amount.toFixed(2)}</td>
    </tr>`
    )
    .join("");

  const statusColor = bill.status === "paid" ? "#22c55e" : bill.status === "overdue" ? "#ef4444" : "#f97316";
  const statusBg = bill.status === "paid" ? "#f0fdf4" : bill.status === "overdue" ? "#fef2f2" : "#fff7ed";

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Electricity Bill - ${bill.billNumber}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background: #f1f5f9; padding: 20px; }
    .bill-container { max-width: 800px; margin: 0 auto; background: white; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 40px rgba(0,0,0,0.1); }
    .bill-header { background: linear-gradient(135deg, #0f172a, #1e293b); color: white; padding: 30px; position: relative; overflow: hidden; }
    .bill-header::before { content: ''; position: absolute; top: -50px; right: -50px; width: 200px; height: 200px; background: rgba(249,115,22,0.15); border-radius: 50%; }
    .bill-header::after { content: ''; position: absolute; bottom: -30px; left: -30px; width: 150px; height: 150px; background: rgba(59,130,246,0.1); border-radius: 50%; }
    .logo-row { display: flex; align-items: center; justify-content: space-between; position: relative; z-index: 1; }
    .logo { display: flex; align-items: center; gap: 12px; }
    .logo-icon { width: 48px; height: 48px; background: linear-gradient(135deg, #f97316, #ea580c); border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 24px; box-shadow: 0 4px 15px rgba(249,115,22,0.4); }
    .logo-text { font-size: 24px; font-weight: 800; }
    .logo-sub { font-size: 11px; color: #94a3b8; letter-spacing: 1px; }
    .bill-badge { padding: 6px 16px; border-radius: 20px; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; }
    .bill-title { text-align: center; padding: 15px 0 0; position: relative; z-index: 1; }
    .bill-title h2 { font-size: 14px; color: #94a3b8; letter-spacing: 2px; text-transform: uppercase; }
    .bill-title h3 { font-size: 18px; margin-top: 4px; color: #f97316; }
    .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; padding: 25px 30px; }
    .info-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; }
    .info-box h4 { font-size: 11px; color: #64748b; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 10px; font-weight: 600; }
    .info-box p { font-size: 13px; color: #334155; margin: 4px 0; }
    .info-box .value { font-weight: 700; color: #0f172a; }
    .reading-strip { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 0; margin: 0 30px 20px; border-radius: 12px; overflow: hidden; border: 1px solid #e2e8f0; }
    .reading-item { text-align: center; padding: 18px 12px; }
    .reading-item:nth-child(1) { background: #eff6ff; }
    .reading-item:nth-child(2) { background: #fff7ed; }
    .reading-item:nth-child(3) { background: #f0fdf4; }
    .reading-label { font-size: 11px; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; }
    .reading-value { font-size: 26px; font-weight: 800; margin-top: 4px; }
    .reading-item:nth-child(1) .reading-value { color: #3b82f6; }
    .reading-item:nth-child(2) .reading-value { color: #f97316; }
    .reading-item:nth-child(3) .reading-value { color: #22c55e; }
    .charges-section { padding: 0 30px 20px; }
    .charges-section h4 { font-size: 14px; font-weight: 700; margin-bottom: 12px; color: #0f172a; }
    table { width: 100%; border-collapse: collapse; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; }
    thead th { background: #f1f5f9; padding: 10px 12px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; color: #64748b; font-weight: 600; text-align: left; }
    thead th:nth-child(2), thead th:nth-child(3) { text-align: center; }
    thead th:last-child { text-align: right; }
    .subtotal-row td { padding: 8px 12px; font-size: 13px; }
    .subtotal-row td:first-child { color: #64748b; }
    .subtotal-row td:last-child { font-weight: 600; text-align: right; }
    .total-bar { margin: 20px 30px; padding: 20px; background: linear-gradient(135deg, #f97316, #ea580c); border-radius: 12px; display: flex; justify-content: space-between; align-items: center; color: white; }
    .total-label { font-size: 16px; font-weight: 600; }
    .total-amount { font-size: 32px; font-weight: 800; }
    .footer { padding: 20px 30px 25px; text-align: center; border-top: 1px solid #e2e8f0; }
    .footer p { font-size: 11px; color: #94a3b8; margin: 3px 0; }
    .due-warning { margin: 0 30px 20px; padding: 12px 16px; background: ${statusBg}; border: 1px solid ${statusColor}30; border-radius: 10px; display: flex; align-items: center; gap: 10px; }
    .due-warning .dot { width: 8px; height: 8px; border-radius: 50%; background: ${statusColor}; }
    .due-warning p { font-size: 13px; color: ${statusColor}; font-weight: 600; }
    @media print {
      body { padding: 0; background: white; }
      .bill-container { box-shadow: none; border-radius: 0; }
    }
  </style>
</head>
<body>
  <div class="bill-container">
    <!-- Header -->
    <div class="bill-header">
      <div class="logo-row">
        <div class="logo">
          <div class="logo-icon">⚡</div>
          <div>
            <div class="logo-text">VoltBill</div>
            <div class="logo-sub">SMART ELECTRICITY MANAGEMENT</div>
          </div>
        </div>
        <div class="bill-badge" style="background:${statusBg}; color:${statusColor};">
          ${bill.status.toUpperCase()}
        </div>
      </div>
      <div class="bill-title">
        <h2>Electricity Bill</h2>
        <h3>${bill.billNumber}</h3>
      </div>
    </div>

    <!-- Consumer & Bill Info -->
    <div class="info-grid">
      <div class="info-box">
        <h4>Consumer Details</h4>
        <p class="value">${billUser.name}</p>
        <p>ID: ${billUser.consumerId}</p>
        <p>Meter: ${billUser.meterNumber}</p>
        <p>${billUser.address || ""}${billUser.city ? ", " + billUser.city : ""}${billUser.state ? ", " + billUser.state : ""} ${billUser.pincode || ""}</p>
        <p>${billUser.email}</p>
        ${billUser.phone ? `<p>Phone: ${billUser.phone}</p>` : ""}
      </div>
      <div class="info-box">
        <h4>Bill Information</h4>
        <p>Billing Period: <span class="value">${formatDate(bill.billingPeriodStart)} - ${formatDate(bill.billingPeriodEnd)}</span></p>
        <p>Bill Date: <span class="value">${formatDate(bill.generatedAt || bill.billingPeriodStart)}</span></p>
        <p>Due Date: <span class="value" style="color:${statusColor}">${formatDate(bill.dueDate)}</span></p>
        <p>Connection: <span class="value" style="text-transform:capitalize">${billUser.connectionType || "Domestic"}</span></p>
        ${billUser.sanctionedLoad ? `<p>Sanctioned Load: <span class="value">${billUser.sanctionedLoad} kW</span></p>` : ""}
      </div>
    </div>

    <!-- Meter Readings -->
    <div class="reading-strip">
      <div class="reading-item">
        <div class="reading-label">Previous Reading</div>
        <div class="reading-value">${bill.previousReading}</div>
      </div>
      <div class="reading-item">
        <div class="reading-label">Current Reading</div>
        <div class="reading-value">${bill.currentReading}</div>
      </div>
      <div class="reading-item">
        <div class="reading-label">Units Consumed</div>
        <div class="reading-value">${bill.unitsConsumed}</div>
        <div class="reading-label">kWh</div>
      </div>
    </div>

    <!-- Status Banner -->
    <div class="due-warning">
      <div class="dot"></div>
      <p>${bill.status === "paid" ? "This bill has been paid. Thank you!" : bill.status === "overdue" ? "This bill is overdue! Please pay immediately to avoid disconnection." : "Payment due by " + formatDate(bill.dueDate)}</p>
    </div>

    <!-- Charges -->
    <div class="charges-section">
      <h4>Charge Breakdown (Slab-Based Pricing)</h4>
      <table>
        <thead>
          <tr>
            <th>Slab Range</th>
            <th>Units</th>
            <th>Rate/Unit</th>
            <th style="text-align:right">Amount</th>
          </tr>
        </thead>
        <tbody>
          ${slabRows}
          <tr class="subtotal-row" style="border-top:2px solid #e2e8f0;">
            <td colspan="3" style="padding:8px 12px;">Energy Charge</td>
            <td style="padding:8px 12px; text-align:right; font-weight:600;">₹${bill.chargeBreakdown.energyCharge.toFixed(2)}</td>
          </tr>
          <tr class="subtotal-row">
            <td colspan="3" style="padding:8px 12px;">Fixed Charge</td>
            <td style="padding:8px 12px; text-align:right;">₹${bill.chargeBreakdown.fixedCharge.toFixed(2)}</td>
          </tr>
          <tr class="subtotal-row">
            <td colspan="3" style="padding:8px 12px;">Tax (GST 18%)</td>
            <td style="padding:8px 12px; text-align:right;">₹${bill.chargeBreakdown.taxAmount.toFixed(2)}</td>
          </tr>
          ${bill.chargeBreakdown.lateFee > 0 ? `
          <tr class="subtotal-row">
            <td colspan="3" style="padding:8px 12px; color:#ef4444;">Late Fee</td>
            <td style="padding:8px 12px; text-align:right; color:#ef4444;">₹${bill.chargeBreakdown.lateFee.toFixed(2)}</td>
          </tr>` : ""}
        </tbody>
      </table>
    </div>

    <!-- Total -->
    <div class="total-bar">
      <div class="total-label">Total Amount Due</div>
      <div class="total-amount">₹${bill.totalAmount.toFixed(2)}</div>
    </div>

    <!-- Footer -->
    <div class="footer">
      <p><strong>VoltBill</strong> - Smart Electricity Bill Management System</p>
      <p>This is a computer-generated bill. For queries, raise a complaint at voltbill.com or call 1800-VOLT-BILL</p>
      <p style="margin-top:8px; font-size:10px;">Bill generated on ${formatDate(bill.generatedAt || bill.billingPeriodStart)} | ${bill.billNumber}</p>
    </div>
  </div>
</body>
</html>`;
}
