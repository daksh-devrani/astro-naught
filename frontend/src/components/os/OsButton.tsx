"use client";

import React, { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface OsButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "cobalt" | "danger" | "emerald" | "amber";
  size?: "sm" | "md" | "lg";
  children: ReactNode;
}

export function OsButton({
  variant = "primary",
  size = "md",
  className,
  children,
  type = "button",
  disabled,
  ...rest
}: OsButtonProps) {
  const variantClasses: Record<NonNullable<OsButtonProps["variant"]>, string> = {
    primary:
      "bg-[#003F91] text-white hover:bg-[#004DB3] border-[#0D1117]",
    cobalt:
      "bg-[#00429D] text-white hover:bg-[#00317A] border-[#0D1117]",
    secondary:
      "bg-white text-[#0D1117] hover:bg-[#E8EFFA] border-[#0D1117]",
    danger:
      "bg-[#C82333] text-white hover:bg-[#A71D2A] border-[#0D1117]",
    emerald:
      "bg-[#0E8A5F] text-white hover:bg-[#0A6E4B] border-[#0D1117]",
    amber:
      "bg-[#C97A00] text-white hover:bg-[#A66300] border-[#0D1117]",
  };

  const sizeClasses: Record<NonNullable<OsButtonProps["size"]>, string> = {
    sm: "px-3 py-1.5 text-xs",
    md: "px-4 py-2.5 text-xs sm:text-sm",
    lg: "px-6 py-3.5 text-sm",
  };

  return (
    <button
      type={type}
      disabled={disabled}
      className={cn(
        "inline-flex items-center justify-center gap-2 font-mono font-bold uppercase tracking-wider border-[1.5px] transition-all select-none cursor-pointer",
        "shadow-[3px_3px_0px_#0D1117] hover:shadow-[4px_4px_0px_#0D1117]",
        "active:translate-x-[2px] active:translate-y-[2px] active:shadow-none",
        "disabled:opacity-50 disabled:cursor-not-allowed disabled:active:translate-x-0 disabled:active:translate-y-0",
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

export default OsButton;
