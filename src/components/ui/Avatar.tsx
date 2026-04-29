interface AvatarProps {
  name: string;
  color?: string;
  size?: number;
}

const PALETTE = ["#0077FF", "#AA43C4", "#E0A500", "#00CC52", "#FF8800"];

export function Avatar({ name, color, size = 32 }: AvatarProps) {
  const initials = name
    .split(" ")
    .map((s) => s[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const hash = name.split("").reduce((a, c) => a + c.charCodeAt(0), 0);
  const bg = color ?? PALETTE[hash % PALETTE.length];
  return (
    <div
      className="avatar"
      style={{ background: bg, width: size, height: size, fontSize: size * 0.34 }}
    >
      {initials}
    </div>
  );
}
