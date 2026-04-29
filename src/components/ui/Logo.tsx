interface LogoProps {
  size?: "sm" | "md" | "lg";
}

export function Logo({ size = "md" }: LogoProps) {
  const px = size === "lg" ? 40 : size === "sm" ? 28 : 32;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <div style={{
        width: px, height: px, borderRadius: 10, background: "var(--c-blue)",
        display: "inline-flex", alignItems: "center", justifyContent: "center",
        color: "#fff", fontWeight: 700, fontSize: px * 0.5, letterSpacing: "-0.04em",
        flexShrink: 0,
      }}>C</div>
      <div style={{ display: "flex", flexDirection: "column", lineHeight: 1 }}>
        <div style={{ fontWeight: 600, fontSize: 16, letterSpacing: "-0.02em" }}>Coin</div>
        <div style={{ fontSize: 11, color: "var(--c-g48)", marginTop: 2 }}>Assessment</div>
      </div>
    </div>
  );
}
