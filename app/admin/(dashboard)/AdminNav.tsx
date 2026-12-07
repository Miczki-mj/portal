import Link from "next/link";
import { logoutAction } from "../login/actions";
import { countUnreadNotifications } from "@/src/modules/notifications/queries";

export async function AdminNav({ login }: { login?: string }) {
  const unreadCount = countUnreadNotifications();

  return (
    <header className="border-b border-neutral-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
        <nav className="flex items-center gap-5 text-sm">
          <Link href="/admin" className="font-semibold text-neutral-900">
            Projekt BB — CMS
          </Link>
          <Link href="/admin/articles" className="text-neutral-600 hover:text-neutral-900">
            Artykuły
          </Link>
          <Link href="/admin/categories" className="text-neutral-600 hover:text-neutral-900">
            Kategorie
          </Link>
          <Link href="/admin/sources" className="text-neutral-600 hover:text-neutral-900">
            Monitoring źródeł
          </Link>
          <Link href="/admin/agents" className="text-neutral-600 hover:text-neutral-900">
            Agenci AI
          </Link>
          <Link href="/admin/media" className="text-neutral-600 hover:text-neutral-900">
            Biblioteka zdjęć
          </Link>
          <Link href="/admin/events" className="text-neutral-600 hover:text-neutral-900">
            Wydarzenia
          </Link>
          <Link href="/admin/classifieds" className="text-neutral-600 hover:text-neutral-900">
            Ogłoszenia
          </Link>
          <Link href="/admin/alerts" className="text-neutral-600 hover:text-neutral-900">
            Alerty
          </Link>
          <Link href="/admin/ads" className="text-neutral-600 hover:text-neutral-900">
            Reklamy
          </Link>
          <Link href="/admin/analytics" className="text-neutral-600 hover:text-neutral-900">
            Analityka
          </Link>
          <Link href="/admin/facebook" className="text-neutral-600 hover:text-neutral-900">
            Facebook
          </Link>
          <Link href="/admin/backups" className="text-neutral-600 hover:text-neutral-900">
            Backup
          </Link>
          <Link href="/admin/diagnostics" className="text-neutral-600 hover:text-neutral-900">
            Diagnostyka
          </Link>
        </nav>
        <div className="flex items-center gap-3 text-sm text-neutral-600">
          <Link href="/admin/notifications" className="relative text-neutral-600 hover:text-neutral-900">
            🔔
            {unreadCount > 0 ? (
              <span className="absolute -right-2 -top-1 rounded-full bg-red-600 px-1.5 text-[10px] font-medium text-white">
                {unreadCount}
              </span>
            ) : null}
          </Link>
          <span>{login}</span>
          <form action={logoutAction}>
            <button
              type="submit"
              className="rounded border border-neutral-300 px-3 py-1.5 text-neutral-700 hover:bg-neutral-100"
            >
              Wyloguj
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
