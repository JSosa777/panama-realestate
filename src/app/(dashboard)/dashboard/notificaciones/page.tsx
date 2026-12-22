import Link from "next/link";
import { requireSession } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatDateTime, cn } from "@/lib/utils";
import { markNotificationRead, markAllNotificationsRead } from "@/actions/notifications";

export default async function NotificationsPage() {
  const session = await requireSession();
  const notifications = await prisma.notification.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-navy">Notificaciones</h1>
        <form action={markAllNotificationsRead}>
          <Button type="submit" variant="outline" size="sm">Marcar todas como leídas</Button>
        </form>
      </div>

      {notifications.length === 0 ? (
        <p className="text-sm text-slate-500">No tienes notificaciones.</p>
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => (
            <Card key={n.id} className={cn(!n.readAt && "border-teal/30 bg-teal-light/30")}>
              <CardContent className="flex items-start justify-between gap-4 p-4">
                <div>
                  <p className="font-medium text-navy">{n.title}</p>
                  <p className="text-sm text-slate-600">{n.message}</p>
                  <p className="mt-1 text-xs text-slate-400">{formatDateTime(n.createdAt)}</p>
                  {n.transactionId && (
                    <Link href={`/dashboard/transacciones/${n.transactionId}`} className="text-xs text-teal hover:underline">
                      Ver transacción
                    </Link>
                  )}
                </div>
                {!n.readAt && (
                  <form action={markNotificationRead.bind(null, n.id)}>
                    <Button type="submit" size="sm" variant="ghost">Marcar leída</Button>
                  </form>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
