import { requireSession } from "@/src/security/session";
import { AdminNav } from "./AdminNav";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession();

  return (
    <div className="min-h-screen bg-neutral-50">
      <AdminNav login={session.login} />
      <div className="mx-auto max-w-6xl p-6">{children}</div>
    </div>
  );
}
