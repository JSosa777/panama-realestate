"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { logAuditEvent } from "@/lib/audit";

export async function toggleUserStatus(userId: string) {
  const session = await requireAdmin();
  if (userId === session.user.id) throw new Error("No puedes desactivar tu propia cuenta de administrador.");

  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const newStatus = user.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";

  await prisma.user.update({ where: { id: userId }, data: { status: newStatus } });
  await logAuditEvent({ actorId: session.user.id, action: "USER_STATUS_CHANGED", metadata: { userId, newStatus } });

  revalidatePath("/admin/usuarios");
}
