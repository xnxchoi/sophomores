"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { FieldRow } from "./FieldRow";

interface ActionFieldProps {
  label: string;
  description?: string;
  icon?: ReactNode;
  children: ReactNode;
  meta?: ReactNode;
  tone?: "neutral" | "danger";
  className?: string;
}

export function ActionField({
  label,
  description,
  icon,
  children,
  meta,
  tone = "neutral",
  className,
}: ActionFieldProps) {
  return (
    <FieldRow
      label={label}
      description={description}
      icon={icon}
      meta={meta}
      className={cn(
        tone === "danger" && "border-rouge-600/20 bg-rouge-700/20 text-os",
        className
      )}
    >
      <div className="flex items-center gap-3">
        {children}
      </div>
    </FieldRow>
  );
}

