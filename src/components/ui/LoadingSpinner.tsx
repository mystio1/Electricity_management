"use client";
import { motion } from "framer-motion";

export default function LoadingSpinner({ size = "lg" }: { size?: "sm" | "md" | "lg" }) {
  const s = size === "sm" ? 24 : size === "md" ? 40 : 56;
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-4">
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        style={{ width: s, height: s }}
        className="border-4 border-orange-200 dark:border-orange-900 border-t-orange-500 rounded-full"
      />
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="text-sm text-[var(--muted)] font-medium"
      >
        Loading...
      </motion.p>
    </div>
  );
}
