import { requireSession } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import { USER_ROLE_LABELS } from "@/lib/constants";
import { PasswordForm, ProfileForm } from "./profile-forms";

export default async function ProfilePage() {
  const session = await requireSession();
  const user = await prisma.user.findUniqueOrThrow({ where: { id: session.user.id } });

  return (
    <div className="max-w-xl space-y-6">
      <h1 className="text-2xl font-semibold text-navy">Mi perfil</h1>
      <Card>
        <CardHeader><CardTitle>Información de la cuenta</CardTitle></CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex justify-between border-b border-border pb-2">
            <span className="text-slate-500">Correo electrónico</span>
            <span className="font-medium text-navy">{user.email}</span>
          </div>
          <div className="flex justify-between border-b border-border pb-2">
            <span className="text-slate-500">Rol</span>
            <Badge variant="outline">{USER_ROLE_LABELS[user.role]}</Badge>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Miembro desde</span>
            <span className="font-medium text-navy">{formatDate(user.createdAt)}</span>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Datos personales</CardTitle></CardHeader>
        <CardContent><ProfileForm name={user.name} /></CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Cambiar contraseña</CardTitle></CardHeader>
        <CardContent><PasswordForm /></CardContent>
      </Card>
    </div>
  );
}
