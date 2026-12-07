// Uwaga: brak importu "server-only" — używany także przez worker (poza bundlerem Next.js).
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/src/database/client";
import { providers, providerUsage } from "@/src/database/schema";
import { decryptProviderKey, storeProviderKey } from "@/src/security/apiKeys";
import { createNotification } from "@/src/modules/notifications/mutations";

export class NoProviderAvailableError extends Error {
  constructor() {
    super(
      "Brak dostępnego dostawcy AI: wszyscy dostawcy są wstrzymani, w błędzie, " +
        "przekroczyli limit lub są płatni bez wyraźnej zgody administratora (allowPaid)."
    );
    this.name = "NoProviderAvailableError";
  }
}

export class PaidProviderNotAllowedError extends Error {
  constructor(providerName: string) {
    super(
      `Dostawca "${providerName}" jest płatny, a administrator nie włączył dla niego ` +
        `zgody na użycie (allowPaid). Operacja zablokowana — żadne konto nie zostało obciążone.`
    );
    this.name = "PaidProviderNotAllowedError";
  }
}

export interface CreateProviderInput {
  name: string;
  type: string;
  apiKey?: string;
  priority?: number;
  dailyLimit?: number | null;
  monthlyLimit?: number | null;
  isPaid?: boolean;
  allowPaid?: boolean;
}

export function createProvider(input: CreateProviderInput) {
  const credentialRef = input.apiKey ? storeProviderKey(input.apiKey) : null;

  return db
    .insert(providers)
    .values({
      name: input.name,
      type: input.type,
      status: "wstrzymany",
      isPaid: input.isPaid ?? false,
      allowPaid: input.allowPaid ?? false,
      priority: input.priority ?? 100,
      dailyLimit: input.dailyLimit ?? null,
      monthlyLimit: input.monthlyLimit ?? null,
      credentialRef,
    })
    .returning()
    .get();
}

export function setProviderStatus(providerId: number, status: "aktywny" | "wstrzymany" | "blad", lastError?: string) {
  db.update(providers)
    .set({ status, lastError: lastError ?? null, updatedAt: new Date().toISOString() })
    .where(eq(providers.id, providerId))
    .run();
}

export function listProviders() {
  return db.select().from(providers).orderBy(asc(providers.priority)).all();
}

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function getUsage(providerId: number) {
  return db
    .select()
    .from(providerUsage)
    .where(and(eq(providerUsage.providerId, providerId), eq(providerUsage.date, todayKey())))
    .get();
}

function isWithinLimits(provider: typeof providers.$inferSelect): boolean {
  if (!provider.dailyLimit) return true;
  const usage = getUsage(provider.id);
  return (usage?.requestCount ?? 0) < provider.dailyLimit;
}

/**
 * Wybiera dostawcę wg priorytetu, automatycznie przechodząc do następnego gdy
 * dostawca jest wstrzymany, w błędzie, przekroczył limit lub jest płatny bez
 * wyraźnej zgody administratora. Nigdy nie wybiera płatnego dostawcy po cichu.
 */
export function selectProvider(): typeof providers.$inferSelect {
  const candidates = db
    .select()
    .from(providers)
    .where(eq(providers.status, "aktywny"))
    .orderBy(asc(providers.priority))
    .all();

  for (const candidate of candidates) {
    if (candidate.isPaid && !candidate.allowPaid) continue;
    if (!isWithinLimits(candidate)) continue;
    return candidate;
  }

  throw new NoProviderAvailableError();
}

export function getProviderKey(provider: typeof providers.$inferSelect): string {
  if (provider.isPaid && !provider.allowPaid) {
    throw new PaidProviderNotAllowedError(provider.name);
  }
  if (!provider.credentialRef) {
    throw new Error(`Dostawca "${provider.name}" nie ma skonfigurowanego klucza API.`);
  }
  return decryptProviderKey(provider.credentialRef);
}

export function listProviderUsageToday() {
  const date = todayKey();
  const activeProviders = db.select().from(providers).all();

  return activeProviders.map((provider) => {
    const usage = db
      .select()
      .from(providerUsage)
      .where(and(eq(providerUsage.providerId, provider.id), eq(providerUsage.date, date)))
      .get();

    return {
      providerId: provider.id,
      providerName: provider.name,
      dailyLimit: provider.dailyLimit,
      requestCount: usage?.requestCount ?? 0,
      errorCount: usage?.errorCount ?? 0,
    };
  });
}

export function recordUsage(
  providerId: number,
  delta: { requestCount?: number; tokenCount?: number; estimatedCost?: number; errorCount?: number }
): void {
  const date = todayKey();
  const existing = getUsage(providerId);
  const previousRequestCount = existing?.requestCount ?? 0;
  const newRequestCount = previousRequestCount + (delta.requestCount ?? 0);

  if (existing) {
    db.update(providerUsage)
      .set({
        requestCount: newRequestCount,
        tokenCount: existing.tokenCount + (delta.tokenCount ?? 0),
        estimatedCost: existing.estimatedCost + (delta.estimatedCost ?? 0),
        errorCount: existing.errorCount + (delta.errorCount ?? 0),
      })
      .where(eq(providerUsage.id, existing.id))
      .run();
  } else {
    db.insert(providerUsage)
      .values({
        providerId,
        date,
        requestCount: newRequestCount,
        tokenCount: delta.tokenCount ?? 0,
        estimatedCost: delta.estimatedCost ?? 0,
        errorCount: delta.errorCount ?? 0,
      })
      .run();
  }

  const provider = db.select().from(providers).where(eq(providers.id, providerId)).get();
  if (provider?.dailyLimit && previousRequestCount < provider.dailyLimit && newRequestCount >= provider.dailyLimit) {
    createNotification({
      type: "limit_wykorzystania",
      title: `Dostawca AI osiągnął dzienny limit: ${provider.name}`,
      message: `Wykorzystano ${newRequestCount}/${provider.dailyLimit} zapytań dzisiaj.`,
      link: "/admin/agents",
    });
  }
}
