import { listNotifications } from "@/src/modules/notifications/queries";
import { NotificationList } from "./NotificationList";

export default async function NotificationsPage() {
  const notifications = listNotifications();

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-neutral-900">Powiadomienia</h1>
      <NotificationList notifications={notifications} />
    </div>
  );
}
