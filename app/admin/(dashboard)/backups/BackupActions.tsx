"use client";

import { useActionState } from "react";
import { createBackupAction, restoreBackupAction, type BackupActionState } from "./actions";

export function CreateBackupButton() {
  const [state, formAction, pending] = useActionState<BackupActionState, FormData>(createBackupAction, {});

  return (
    <form action={formAction} className="space-y-2">
      {state.error ? <p className="text-sm text-red-600">{state.error}</p> : null}
      {state.success ? <p className="text-sm text-green-700">{state.success}</p> : null}
      <button
        type="submit"
        disabled={pending}
        className="rounded bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50"
      >
        {pending ? "Tworzenie backupu..." : "Wykonaj backup teraz"}
      </button>
    </form>
  );
}

export function RestoreBackupForm({ filename }: { filename: string }) {
  const [state, formAction, pending] = useActionState<BackupActionState, FormData>(restoreBackupAction, {});

  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        if (
          !confirm(
            `Przywrócić backup "${filename}"? Bieżący stan zostanie zastąpiony (przed tym zostanie zapisany backup bezpieczeństwa).`
          )
        ) {
          e.preventDefault();
        }
      }}
      className="inline"
    >
      <input type="hidden" name="filename" value={filename} />
      <button
        type="submit"
        disabled={pending}
        className="rounded border border-red-300 px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
      >
        {pending ? "Przywracanie..." : "Przywróć"}
      </button>
      {state.error ? <p className="mt-1 text-xs text-red-600">{state.error}</p> : null}
      {state.success ? <p className="mt-1 text-xs text-green-700">{state.success}</p> : null}
    </form>
  );
}
