"use client";
import { motion } from "framer-motion";
import { ReactNode } from "react";
import { cn } from "@/utils/helpers";

interface CardProps {
  children: ReactNode;
  className?: string;
  hover?: boolean;
  padding?: string;
  delay?: number;
}

export default function Card({ children, className, hover = true, padding = "p-6", delay = 0 }: CardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      className={cn(
        "rounded-2xl border",
        padding,
        hover && "card-hover",
        className
      )}
      style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}
    >
      {children}
    </motion.div>
  );
}
