import { listUpcomingApprovedEvents } from "@/src/modules/events/queries";

export const dynamic = "force-dynamic";

function groupByMonth(events: ReturnType<typeof listUpcomingApprovedEvents>) {
  const groups = new Map<string, typeof events>();
  for (const event of events) {
    const key = new Date(event.startsAt).toLocaleDateString("pl-PL", { year: "numeric", month: "long" });
    const group = groups.get(key) ?? [];
    group.push(event);
    groups.set(key, group);
  }
  return groups;
}

export default async function EventsPage() {
  const events = listUpcomingApprovedEvents();
  const grouped = groupByMonth(events);

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-neutral-900">Wydarzenia</h1>

      {events.length === 0 ? (
        <p className="text-sm text-neutral-500">Brak nadchodzących, zatwierdzonych wydarzeń.</p>
      ) : (
        Array.from(grouped.entries()).map(([month, items]) => (
          <section key={month} className="space-y-3">
            <h2 className="text-sm font-semibold uppercase text-neutral-500">{month}</h2>
            <ul className="space-y-2">
              {items.map((event) => (
                <li key={event.id} className="rounded border border-neutral-200 p-3">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="font-medium text-neutral-900">{event.title}</p>
                    <time className="shrink-0 text-xs text-neutral-500">
                      {new Date(event.startsAt).toLocaleString("pl-PL", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </time>
                  </div>
                  <p className="text-sm text-neutral-600">{event.description}</p>
                  <p className="text-xs text-neutral-500">
                    {event.location}
                    {event.organizer ? ` — organizator: ${event.organizer}` : ""}
                  </p>
                  {event.sourceUrl ? (
                    <a href={event.sourceUrl} className="text-xs underline" target="_blank" rel="noopener noreferrer">
                      Źródło
                    </a>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
