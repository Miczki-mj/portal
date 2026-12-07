"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/src/security/session";
import { eventInputSchema } from "@/src/shared/validation/event";
import { createEvent, setEventStatus, deleteEvent } from "@/src/modules/events/mutations";

export interface EventFormState {
  error?: string;
}

export async function createEventAction(_prevState: EventFormState, formData: FormData): Promise<EventFormState> {
  await requireSession();

  const parsed = eventInputSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description"),
    startsAt: formData.get("startsAt"),
    endsAt: formData.get("endsAt") ?? "",
    location: formData.get("location"),
    organizer: formData.get("organizer") ?? "",
    sourceUrl: formData.get("sourceUrl") ?? "",
    status: "oczekuje",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Formularz zawiera błędy." };
  }

  createEvent(parsed.data);
  revalidatePath("/admin/events");
  return {};
}

export async function approveEventAction(eventId: number) {
  await requireSession();
  setEventStatus(eventId, "zatwierdzone");
  revalidatePath("/admin/events");
}

export async function rejectEventAction(eventId: number) {
  await requireSession();
  setEventStatus(eventId, "odrzucone");
  revalidatePath("/admin/events");
}

export async function deleteEventAction(eventId: number) {
  await requireSession();
  deleteEvent(eventId);
  revalidatePath("/admin/events");
}
