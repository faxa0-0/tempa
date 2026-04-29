import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";

export default async function InternLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session || session.role !== "intern") redirect("/login");
  return <>{children}</>;
}
