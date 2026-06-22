"use client";
import { getStatusColor } from "@/utils/helpers";

interface BadgeProps {
  status: string;
  label?: string;
}

export default function Badge({ status, label }: BadgeProps) {
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${getStatusColor(status)}`}>
      {label || status.replace("_", " ")}
    </span>
  );
}
