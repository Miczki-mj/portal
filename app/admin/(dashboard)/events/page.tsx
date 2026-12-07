import { listEventsForModeration } from "@/src/modules/events/queries";
import { EventForm } from "./EventForm";
import { EventList } from "./EventList";

export default async function EventsPage() {
  const events = listEventsForModeration();
  const pendingCount = events.filter((e) => e.status === "oczekuje").length;

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-neutral-900">Wydarzenia</h1>

      {pendingCount > 0 ? (
        <p className="rounded bg-amber-50 px-3 py-2 text-sm text-amber-700">
          {pendingCount} wydarzeń(ie) oczekuje na akceptację.
        </p>
      ) : null}

      <EventForm />
      <EventList events={events} />
    </div>
  );
}
