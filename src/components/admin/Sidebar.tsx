"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/ui/Logo";
import { Avatar } from "@/components/ui/Avatar";
import { Icon } from "@/components/ui/Icon";

const NAV = [
  { href: "/dashboard", label: "Стажёры", icon: "users" as const },
  { href: "/questions", label: "Вопросы", icon: "list" as const },
  { href: "/settings", label: "Настройки теста", icon: "gear" as const },
];

interface SidebarProps {
  userName: string;
}

export function AdminSidebar({ userName }: SidebarProps) {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === "/dashboard") return pathname === "/dashboard" || pathname.startsWith("/interns");
    return pathname.startsWith(href);
  };

  return (
    <aside className="sidebar">
      <div style={{ padding: "4px 8px 24px" }}>
        <Logo />
      </div>
      <nav style={{ display: "flex", flexDirection: "column", gap: 2 }}>
        {NAV.map((item) => (
          <Link key={item.href} href={item.href} style={{ textDecoration: "none" }}>
            <div className={`nav-item ${isActive(item.href) ? "active" : ""}`}>
              <Icon name={item.icon} size={18} />
              <span>{item.label}</span>
            </div>
          </Link>
        ))}
      </nav>
      <div style={{ marginTop: "auto", borderTop: "1px solid var(--bg-divider)", paddingTop: 12 }}>
        <div className="nav-item" style={{ alignItems: "center" }}>
          <Avatar name={userName} />
          <div style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 500, color: "var(--c-black)" }}>{userName}</div>
            <div style={{ fontSize: 11, color: "var(--c-g48)" }}>Администратор</div>
          </div>
          <form action="/api/auth/logout" method="POST">
            <button type="submit" style={{ background: "none", border: "none", cursor: "pointer", display: "flex", padding: 4 }}>
              <Icon name="logout" size={16} color="var(--c-g48)" />
            </button>
          </form>
        </div>
      </div>
    </aside>
  );
}
