import { listAlertHistory } from "@/src/modules/alerts/queries";
import { AlertForm } from "./AlertForm";
import { AlertHistoryList } from "./AlertHistoryList";

export default async function AlertsPage() {
  const alerts = listAlertHistory();

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-neutral-900">System kryzysowy — alerty</h1>

      <AlertForm />

      <div className="space-y-2">
        <h2 className="text-sm font-semibold text-neutral-700">Historia alertów</h2>
        <AlertHistoryList alerts={alerts} />
      </div>
    </div>
  );
}
