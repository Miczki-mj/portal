import Link from "next/link";
import { listApprovedClassifieds } from "@/src/modules/classifieds/queries";
import { CLASSIFIED_CATEGORIES } from "@/src/database/schema";
import { ClassifiedSubmitForm } from "./ClassifiedSubmitForm";

export const dynamic = "force-dynamic";

const CATEGORY_LABELS: Record<string, string> = {
  praca: "Praca",
  nieruchomosci: "Nieruchomości",
  uslugi: "Usługi",
  motoryzacja: "Motoryzacja",
  kupie: "Kupię",
  sprzedam: "Sprzedam",
  oddam_za_darmo: "Oddam za darmo",
};

export default async function ClassifiedsPage({
  searchParams,
}: {
  searchParams: Promise<{ kategoria?: string }>;
}) {
  const { kategoria } = await searchParams;
  const category = CLASSIFIED_CATEGORIES.find((c) => c === kategoria);
  const items = listApprovedClassifieds(category);

  return (
    <div className="grid gap-8 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <h1 className="text-2xl font-bold text-neutral-900">Ogłoszenia</h1>

        <div className="flex flex-wrap gap-2 text-sm">
          <Link
            href="/ogloszenia"
            className={`rounded px-2 py-1 ${!category ? "bg-neutral-900 text-white" : "border border-neutral-300"}`}
          >
            Wszystkie
          </Link>
          {CLASSIFIED_CATEGORIES.map((c) => (
            <Link
              key={c}
              href={`/ogloszenia?kategoria=${c}`}
              className={`rounded px-2 py-1 ${category === c ? "bg-neutral-900 text-white" : "border border-neutral-300"}`}
            >
              {CATEGORY_LABELS[c]}
            </Link>
          ))}
        </div>

        {items.length === 0 ? (
          <p className="text-sm text-neutral-500">Brak zatwierdzonych ogłoszeń w tej kategorii.</p>
        ) : (
          <ul className="space-y-2">
            {items.map((item) => (
              <li key={item.id} className="rounded border border-neutral-200 p-3">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-medium text-neutral-900">{item.title}</p>
                  <span className="text-xs text-neutral-500">{CATEGORY_LABELS[item.category]}</span>
                </div>
                <p className="text-sm text-neutral-600">{item.content}</p>
                <p className="text-xs text-neutral-500">Kontakt: {item.contactInfo}</p>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="space-y-2">
        <h2 className="text-sm font-semibold text-neutral-700">Dodaj ogłoszenie</h2>
        <ClassifiedSubmitForm />
      </div>
    </div>
  );
}
