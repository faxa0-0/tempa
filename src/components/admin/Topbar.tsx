import { ReactNode } from "react";

interface TopbarProps {
  title: ReactNode;
  subtitle?: string;
  right?: ReactNode;
}

export function Topbar({ title, subtitle, right }: TopbarProps) {
  return (
    <div className="topbar">
      <div>
        <div style={{ fontSize: 18, fontWeight: 600, letterSpacing: "-0.015em" }}>{title}</div>
        {subtitle && <div style={{ fontSize: 12, color: "var(--c-g48)", marginTop: 2 }}>{subtitle}</div>}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>{right}</div>
    </div>
  );
}
