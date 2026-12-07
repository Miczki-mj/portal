import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { recordReadTime } from "@/src/modules/analytics/mutations";

const payloadSchema = z.object({
  articleId: z.number().int().positive(),
  sessionId: z.string().min(1).max(100),
  seconds: z.number().int().positive().max(3600),
});

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = payloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Nieprawidłowe dane." }, { status: 400 });
  }

  recordReadTime(parsed.data);
  return NextResponse.json({ ok: true });
}
