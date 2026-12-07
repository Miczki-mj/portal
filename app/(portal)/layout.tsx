import Link from "next/link";
import { listCategories } from "@/src/modules/articles/queries";
import { CrisisAlertBarContainer } from "./CrisisAlertBar";
import { AdsenseScript } from "./AdsenseScript";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const categories = listCategories();

  return (
    <div className="min-h-screen bg-white">
      <AdsenseScript />
      <CrisisAlertBarContainer />
      <header className="border-b border-neutral-200">
        <div className="mx-auto max-w-5xl px-4 py-4">
          <Link href="/" className="text-2xl font-bold tracking-tight text-neutral-900">
            Projekt BB
          </Link>
          <p className="text-sm text-neutral-500">Portal informacyjny Bielska-Białej</p>
        </div>
        <nav className="border-t border-neutral-100 bg-neutral-50">
          <div className="mx-auto flex max-w-5xl flex-wrap gap-4 px-4 py-2 text-sm">
            {categories.map((c) => (
              <Link key={c.id} href={`/kategoria/${c.slug}`} className="text-neutral-600 hover:text-neutral-900">
                {c.name}
              </Link>
            ))}
            <Link href="/wydarzenia" className="text-neutral-600 hover:text-neutral-900">
              Wydarzenia
            </Link>
            <Link href="/ogloszenia" className="text-neutral-600 hover:text-neutral-900">
              Ogłoszenia
            </Link>
            <Link href="/szukaj" className="ml-auto text-neutral-600 hover:text-neutral-900">
              Szukaj
            </Link>
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6">{children}</main>

      <footer className="mt-10 border-t border-neutral-200 bg-neutral-50 py-6 text-center text-xs text-neutral-500">
        Projekt BB — lokalny portal informacyjny. Wersja deweloperska.
      </footer>
    </div>
  );
}
