"use client";
import { motion, AnimatePresence } from "framer-motion";
import { ReactNode } from "react";
import { HiOutlineX } from "react-icons/hi";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
}

const sizeMap = {
  sm: "max-w-md",
  md: "max-w-lg",
  lg: "max-w-2xl",
  xl: "max-w-4xl",
};

export default function Modal({ isOpen, onClose, title, children, size = "md" }: ModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: "spring", duration: 0.4 }}
            className={`relative w-full ${sizeMap[size]} rounded-2xl shadow-2xl border max-h-[85vh] overflow-y-auto`}
            style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}
          >
            <div className="flex items-center justify-between p-5 border-b" style={{ borderColor: "var(--card-border)" }}>
              <h2 className="text-lg font-bold">{title}</h2>
              <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-[var(--muted-bg)] transition-colors">
                <HiOutlineX size={20} />
              </button>
            </div>
            <div className="p-5">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
