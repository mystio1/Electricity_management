"use client";
import { motion } from "framer-motion";
import { ReactNode } from "react";

interface StatCardProps {
  title: string;
  value: string | number;
  icon: ReactNode;
  trend?: { value: number; label: string };
  color: "orange" | "blue" | "green" | "red" | "purple";
  delay?: number;
}

const colorMap = {
  orange: {
    bg: "from-orange-500 to-orange-600",
    light: "bg-orange-50 dark:bg-orange-950/30",
    text: "text-orange-600 dark:text-orange-400",
    shadow: "shadow-orange-500/20",
  },
  blue: {
    bg: "from-blue-500 to-blue-600",
    light: "bg-blue-50 dark:bg-blue-950/30",
    text: "text-blue-600 dark:text-blue-400",
    shadow: "shadow-blue-500/20",
  },
  green: {
    bg: "from-green-500 to-green-600",
    light: "bg-green-50 dark:bg-green-950/30",
    text: "text-green-600 dark:text-green-400",
    shadow: "shadow-green-500/20",
  },
  red: {
    bg: "from-red-500 to-red-600",
    light: "bg-red-50 dark:bg-red-950/30",
    text: "text-red-600 dark:text-red-400",
    shadow: "shadow-red-500/20",
  },
  purple: {
    bg: "from-purple-500 to-purple-600",
    light: "bg-purple-50 dark:bg-purple-950/30",
    text: "text-purple-600 dark:text-purple-400",
    shadow: "shadow-purple-500/20",
  },
};

export default function StatCard({ title, value, icon, trend, color, delay = 0 }: StatCardProps) {
  const c = colorMap[color];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      className="rounded-2xl border p-5 card-hover relative overflow-hidden"
      style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}
    >
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <p className="text-sm text-[var(--muted)] font-medium">{title}</p>
          <motion.p
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: delay + 0.2, type: "spring" }}
            className="text-2xl font-bold"
          >
            {value}
          </motion.p>
          {trend && (
            <div className="flex items-center gap-1">
              <span className={`text-xs font-medium ${trend.value >= 0 ? "text-green-500" : "text-red-500"}`}>
                {trend.value >= 0 ? "+" : ""}{trend.value}%
              </span>
              <span className="text-xs text-[var(--muted)]">{trend.label}</span>
            </div>
          )}
        </div>
        <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${c.bg} flex items-center justify-center text-white shadow-lg ${c.shadow}`}>
          {icon}
        </div>
      </div>
      {/* Decorative element */}
      <div className={`absolute -right-4 -bottom-4 w-24 h-24 rounded-full ${c.light} opacity-50`} />
    </motion.div>
  );
}
