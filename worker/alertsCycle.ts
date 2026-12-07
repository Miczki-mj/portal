import { expireOutdatedAlerts } from "@/src/modules/alerts/mutations";

export function runAlertsCycle(): void {
  const expired = expireOutdatedAlerts();
  if (expired > 0) {
    console.log(`[alerty] Wygaszono ${expired} nieaktualny(ch) alert(ów).`);
  }
}
