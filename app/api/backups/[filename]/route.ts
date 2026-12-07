import fs from "node:fs";
import { NextRequest, NextResponse } from "next/server";
import { requireSession } from "@/src/security/session";
import { backupFilePath } from "@/src/modules/backups/backup";

/** Pobranie archiwum backupu — wyłącznie przez zalogowanego administratora. */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ filename: string }> }) {
  await requireSession();
  const { filename } = await params;

  let resolved: string;
  try {
    resolved = backupFilePath(filename);
  } catch {
    return NextResponse.json({ error: "Nieprawidłowa nazwa pliku." }, { status: 400 });
  }

  if (!fs.existsSync(resolved)) {
    return NextResponse.json({ error: "Nie znaleziono backupu." }, { status: 404 });
  }

  const buffer = fs.readFileSync(resolved);
  return new NextResponse(buffer, {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
