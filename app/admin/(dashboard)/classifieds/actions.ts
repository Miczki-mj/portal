"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/src/security/session";
import { approveClassified, rejectClassified, deleteClassified } from "@/src/modules/classifieds/mutations";

export async function approveClassifiedAction(id: number) {
  await requireSession();
  approveClassified(id);
  revalidatePath("/admin/classifieds");
}

export async function rejectClassifiedAction(id: number, reason: string) {
  await requireSession();
  rejectClassified(id, reason);
  revalidatePath("/admin/classifieds");
}

export async function deleteClassifiedAction(id: number) {
  await requireSession();
  deleteClassified(id);
  revalidatePath("/admin/classifieds");
}
