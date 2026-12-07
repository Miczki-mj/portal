"use client";

import { useTransition } from "react";
import { toggleProviderStatusAction, setAllowPaidAction } from "./actions";

interface Provider {
  id: number;
  name: string;
  type: string;
  status: string;
  isPaid: boolean;
  allowPaid: boolean;
  priority: number;
  dailyLimit: number | null;
  lastError: string | null;
}

export function ProviderList({ providers }: { providers: Provider[] }) {
  const [isPending, startTransition] = useTransition();

  return (
    <div className="overflow-x-auto rounded border border-neutral-200 bg-white">
      <table className="w-full text-sm">
        <thead className="border-b border-neutral-200 bg-neutral-50 text-left text-xs uppercase text-neutral-500">
          <tr>
            <th className="px-3 py-2">Nazwa</th>
            <th className="px-3 py-2">Status</th>
            <th className="px-3 py-2">Priorytet</th>
            <th className="px-3 py-2">Płatny</th>
            <th className="px-3 py-2">Limit dzienny</th>
            <th className="px-3 py-2">Akcje</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-100">
          {providers.map((provider) => (
            <tr key={provider.id}>
              <td className="px-3 py-2">
                <div className="font-medium text-neutral-900">{provider.name}</div>
                <div className="text-xs text-neutral-500">{provider.type}</div>
                {provider.lastError ? (
                  <div className="text-xs text-red-600">{provider.lastError}</div>
                ) : null}
              </td>
              <td className="px-3 py-2">
                <span
                  className={`rounded px-2 py-0.5 text-xs ${
                    provider.status === "aktywny"
                      ? "bg-green-100 text-green-700"
                      : provider.status === "blad"
                        ? "bg-red-100 text-red-700"
                        : "bg-neutral-200 text-neutral-600"
                  }`}
                >
                  {provider.status}
                </span>
              </td>
              <td className="px-3 py-2 text-xs text-neutral-500">{provider.priority}</td>
              <td className="px-3 py-2">
                {provider.isPaid ? (
                  <span
                    className={`rounded px-2 py-0.5 text-xs ${
                      provider.allowPaid ? "bg-amber-100 text-amber-700" : "bg-neutral-200 text-neutral-600"
                    }`}
                  >
                    {provider.allowPaid ? "płatny — zgoda włączona" : "płatny — zablokowany"}
                  </span>
                ) : (
                  <span className="text-xs text-neutral-400">darmowy</span>
                )}
              </td>
              <td className="px-3 py-2 text-xs text-neutral-500">{provider.dailyLimit ?? "—"}</td>
              <td className="space-x-1 px-3 py-2">
                <button
                  disabled={isPending}
                  onClick={() =>
                    startTransition(() =>
                      toggleProviderStatusAction(provider.id, provider.status === "aktywny" ? "wstrzymany" : "aktywny")
                    )
                  }
                  className="rounded border border-neutral-300 px-2 py-1 text-xs hover:bg-neutral-100"
                >
                  {provider.status === "aktywny" ? "Wstrzymaj" : "Aktywuj"}
                </button>
                {provider.isPaid ? (
                  <button
                    disabled={isPending}
                    onClick={() => {
                      const confirmed = provider.allowPaid
                        ? true
                        : confirm(
                            `Zgoda na płatne zapytania dla „${provider.name}”. Operacje mogą generować koszty. Kontynuować?`
                          );
                      if (confirmed) {
                        startTransition(() => setAllowPaidAction(provider.id, !provider.allowPaid));
                      }
                    }}
                    className="rounded border border-amber-300 px-2 py-1 text-xs text-amber-700 hover:bg-amber-50"
                  >
                    {provider.allowPaid ? "Wyłącz zgodę na płatne" : "Zgoda na płatne"}
                  </button>
                ) : null}
              </td>
            </tr>
          ))}
          {providers.length === 0 ? (
            <tr>
              <td colSpan={6} className="px-3 py-6 text-center text-sm text-neutral-400">
                Brak skonfigurowanych dostawców AI.
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
    </div>
  );
}
