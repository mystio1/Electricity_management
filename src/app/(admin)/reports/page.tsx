"use client";
import { useEffect, useState } from "react";
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { HiOutlineChartBar } from "react-icons/hi";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import { apiFetch } from "@/utils/api";
import { formatCurrency, formatDate } from "@/utils/helpers";

const COLORS = ["#f97316", "#3b82f6", "#22c55e", "#eab308", "#a855f7"];

type ReportType = "revenue" | "unpaid" | "consumption" | "connection";

interface RevenueItem { _id: string; revenue: number; transactions: number; }
interface UnpaidBill { _id: string; billNumber: string; totalAmount: number; dueDate: string; status: string; userId?: { name: string; consumerId: string; email: string; phone: string }; }
interface ConsumptionItem { _id: string; totalUnits: number; avgUnits: number; maxUnits: number; readings: number; }
interface ConnectionItem { _id: string; count: number; }

export default function ReportsPage() {
  const [activeReport, setActiveReport] = useState<ReportType>("revenue");
  const [loading, setLoading] = useState(true);
  const [revenue, setRevenue] = useState<RevenueItem[]>([]);
  const [unpaid, setUnpaid] = useState<UnpaidBill[]>([]);
  const [consumption, setConsumption] = useState<ConsumptionItem[]>([]);
  const [connection, setConnection] = useState<ConnectionItem[]>([]);

  useEffect(() => {
    const fetchReport = async () => {
      setLoading(true);
      try {
        const data = await apiFetch<{ report: RevenueItem[] | UnpaidBill[] | ConsumptionItem[] | ConnectionItem[]; type: string }>(`/api/admin/reports?type=${activeReport}`);
        switch (activeReport) {
          case "revenue": setRevenue(data.report as RevenueItem[]); break;
          case "unpaid": setUnpaid(data.report as UnpaidBill[]); break;
          case "consumption": setConsumption(data.report as ConsumptionItem[]); break;
          case "connection": setConnection(data.report as ConnectionItem[]); break;
        }
      } catch { /* */ } finally { setLoading(false); }
    };
    fetchReport();
  }, [activeReport]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Reports</h1>
        <p className="text-sm text-[var(--muted)]">Generate and view system reports</p>
      </div>

      {/* Report Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        {[
          { id: "revenue" as ReportType, label: "Revenue" },
          { id: "unpaid" as ReportType, label: "Unpaid Bills" },
          { id: "consumption" as ReportType, label: "Consumption" },
          { id: "connection" as ReportType, label: "Connections" },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveReport(tab.id)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${
              activeReport === tab.id
                ? "bg-orange-500 text-white shadow-lg shadow-orange-500/25"
                : "bg-[var(--muted-bg)] text-[var(--muted)] hover:text-[var(--foreground)]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? <LoadingSpinner /> : (
        <>
          {/* Revenue Report */}
          {activeReport === "revenue" && (
            <div className="space-y-6">
              <Card>
                <h3 className="font-semibold mb-4">Monthly Revenue</h3>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={revenue}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--card-border)" />
                      <XAxis dataKey="_id" tick={{ fontSize: 11, fill: "var(--muted)" }} />
                      <YAxis tick={{ fontSize: 11, fill: "var(--muted)" }} />
                      <Tooltip contentStyle={{ background: "var(--card-bg)", border: "1px solid var(--card-border)", borderRadius: "12px", fontSize: "12px" }} />
                      <Bar dataKey="revenue" fill="#22c55e" radius={[6, 6, 0, 0]} name="Revenue (₹)" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>
              <Card padding="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead><tr className="text-left text-[var(--muted)] border-b" style={{ borderColor: "var(--card-border)" }}>
                      <th className="p-4 font-medium">Month</th><th className="p-4 font-medium">Revenue</th><th className="p-4 font-medium">Transactions</th>
                    </tr></thead>
                    <tbody>
                      {revenue.map((r) => (
                        <tr key={r._id} className="border-b last:border-0" style={{ borderColor: "var(--card-border)" }}>
                          <td className="p-4">{r._id}</td>
                          <td className="p-4 font-bold text-green-500">{formatCurrency(r.revenue)}</td>
                          <td className="p-4">{r.transactions}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </div>
          )}

          {/* Unpaid Bills Report */}
          {activeReport === "unpaid" && (
            <Card padding="p-0">
              <div className="p-4 border-b flex items-center gap-2" style={{ borderColor: "var(--card-border)" }}>
                <HiOutlineChartBar className="text-orange-500" />
                <h3 className="font-semibold">Unpaid Bills ({unpaid.length})</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="text-left text-[var(--muted)] border-b" style={{ borderColor: "var(--card-border)" }}>
                    <th className="p-4 font-medium">Bill Number</th><th className="p-4 font-medium">Consumer</th><th className="p-4 font-medium">Amount</th><th className="p-4 font-medium">Due Date</th><th className="p-4 font-medium">Status</th>
                  </tr></thead>
                  <tbody>
                    {unpaid.map((b) => (
                      <tr key={b._id} className="border-b last:border-0 hover:bg-[var(--muted-bg)]" style={{ borderColor: "var(--card-border)" }}>
                        <td className="p-4 font-mono text-xs">{b.billNumber}</td>
                        <td className="p-4"><p className="font-medium">{b.userId?.name}</p><p className="text-xs text-[var(--muted)]">{b.userId?.consumerId}</p></td>
                        <td className="p-4 font-bold">{formatCurrency(b.totalAmount)}</td>
                        <td className="p-4">{formatDate(b.dueDate)}</td>
                        <td className="p-4"><Badge status={b.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {/* Consumption Report */}
          {activeReport === "consumption" && (
            <Card>
              <h3 className="font-semibold mb-4">Monthly Consumption</h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={consumption}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--card-border)" />
                    <XAxis dataKey="_id" tick={{ fontSize: 11, fill: "var(--muted)" }} />
                    <YAxis tick={{ fontSize: 11, fill: "var(--muted)" }} />
                    <Tooltip contentStyle={{ background: "var(--card-bg)", border: "1px solid var(--card-border)", borderRadius: "12px", fontSize: "12px" }} />
                    <Legend />
                    <Bar dataKey="totalUnits" fill="#f97316" radius={[6, 6, 0, 0]} name="Total Units" />
                    <Bar dataKey="avgUnits" fill="#3b82f6" radius={[6, 6, 0, 0]} name="Avg Units" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          )}

          {/* Connection Report */}
          {activeReport === "connection" && (
            <Card>
              <h3 className="font-semibold mb-4">Connection Type Distribution</h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={connection} cx="50%" cy="50%" outerRadius={100} dataKey="count" nameKey="_id" label>
                      {connection.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip contentStyle={{ background: "var(--card-bg)", border: "1px solid var(--card-border)", borderRadius: "12px", fontSize: "12px" }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
