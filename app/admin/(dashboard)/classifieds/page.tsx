import { listClassifiedsForModeration } from "@/src/modules/classifieds/queries";
import { ClassifiedModerationList } from "./ClassifiedModerationList";

export default async function ClassifiedsModerationPage() {
  const items = listClassifiedsForModeration();
  const pendingCount = items.filter((i) => i.status === "oczekuje").length;

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-neutral-900">Moderacja ogłoszeń</h1>

      {pendingCount > 0 ? (
        <p className="rounded bg-amber-50 px-3 py-2 text-sm text-amber-700">
          {pendingCount} ogłoszeń(ie) oczekuje na moderację.
        </p>
      ) : null}

      <ClassifiedModerationList items={items} />
    </div>
  );
}
