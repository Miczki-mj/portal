import Link from "next/link";
import { listActiveAlerts } from "@/src/modules/alerts/queries";

const LEVEL_STYLES: Record<string, string> = {
  alarm: "bg-red-600 text-white",
  ostrzezenie: "bg-amber-500 text-white",
  informacja: "bg-neutral-700 text-white",
};

/** Pasek ostrzegawczy na stronie głównej (prompt.md pkt 11, "System kryzysowy"). */
export function CrisisAlertBar({ alerts }: { alerts: { id: number; title: string; level: string }[] }) {
  if (alerts.length === 0) return null;

  const mostSevere = alerts.find((a) => a.level === "alarm") ?? alerts.find((a) => a.level === "ostrzezenie") ?? alerts[0];

  return (
    <Link
      href="/alerty"
      className={`block px-4 py-2 text-center text-sm font-medium ${LEVEL_STYLES[mostSevere.level]} hover:opacity-90`}
    >
      ⚠ {mostSevere.title} {alerts.length > 1 ? `(+${alerts.length - 1} więcej — zobacz wszystkie alerty)` : "— zobacz szczegóły"}
    </Link>
  );
}

export async function CrisisAlertBarContainer() {
  const alerts = listActiveAlerts();
  return <CrisisAlertBar alerts={alerts} />;
}
