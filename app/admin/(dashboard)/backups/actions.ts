"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/src/security/session";
import { logAdminAction } from "@/src/security/auditLog";
import { createBackup, restoreBackup } from "@/src/modules/backups/backup";

export interface BackupActionState {
  error?: string;
  success?: string;
}

export async function createBackupAction(
  _prevState: BackupActionState,
  _formData: FormData
): Promise<BackupActionState> {
  const session = await requireSession();
  const backup = createBackup();
  logAdminAction(session.userId, "backup_created", `filename=${backup.filename}`);
  revalidatePath("/admin/backups");
  return { success: `Backup "${backup.filename}" został utworzony.` };
}

export async function restoreBackupAction(
  _prevState: BackupActionState,
  formData: FormData
): Promise<BackupActionState> {
  const session = await requireSession();
  const filename = String(formData.get("filename") ?? "");

  try {
    const { safetyBackup } = restoreBackup(filename);
    logAdminAction(session.userId, "backup_restored", `filename=${filename} safetyBackup=${safetyBackup.filename}`);
    revalidatePath("/admin/backups");
    return {
      success: `Przywrócono z "${filename}". Przed przywróceniem zapisano backup bezpieczeństwa "${safetyBackup.filename}". Uruchom ponownie aplikację (STOP_BB.bat, potem START_BB.bat), aby zmiany zostały poprawnie wczytane.`,
    };
  } catch (err) {
    if (err instanceof Error) {
      return { error: err.message };
    }
    throw err;
  }
}
