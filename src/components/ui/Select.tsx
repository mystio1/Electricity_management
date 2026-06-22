"use client";
import { SelectHTMLAttributes, forwardRef } from "react";
import { cn } from "@/utils/helpers";

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: { value: string; label: string }[];
}

const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, options, className, ...props }, ref) => {
    return (
      <div className="space-y-1.5">
        {label && <label className="block text-sm font-medium">{label}</label>}
        <select
          ref={ref}
          className={cn(
            "w-full px-4 py-2.5 rounded-xl border text-sm transition-all duration-200 appearance-none",
            error ? "border-red-400" : "",
            className
          )}
          style={{
            background: "var(--input-bg)",
            borderColor: error ? undefined : "var(--input-border)",
            color: "var(--foreground)",
          }}
          {...props}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        {error && <p className="text-xs text-red-500">{error}</p>}
      </div>
    );
  }
);

Select.displayName = "Select";
export default Select;
