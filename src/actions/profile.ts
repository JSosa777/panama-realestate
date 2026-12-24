"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/access";
import { logAuditEvent } from "@/lib/audit";
import { DEMO_EMAIL_DOMAIN } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import { changePasswordSchema, updateProfileSchema } from "@/lib/validations/auth";

export interface ProfileActionResult {
  success: boolean;
  error?: string;
  fieldErrors?: Record<string, string[] | undefined>;
}

export async function updateProfile(
  _prev: ProfileActionResult | undefined,
  formData: FormData,
): Promise<ProfileActionResult> {
  const session = await requireSession();
  const parsed = updateProfileSchema.safeParse({ name: formData.get("name") });
  if (!parsed.success) return { success: false, fieldErrors: parsed.error.flatten().fieldErrors };

  await prisma.user.update({ where: { id: session.user.id }, data: { name: parsed.data.name } });
  await logAuditEvent({ actorId: session.user.id, action: "PROFILE_UPDATED" });

  // The name is also shown in the dashboard layout and the public header.
  revalidatePath("/", "layout");
  return { success: true };
}

export async function changePassword(
  _prev: ProfileActionResult | undefined,
  formData: FormData,
): Promise<ProfileActionResult> {
  const session = await requireSession();

  // Demo credentials are published in the README; changing them would lock everyone out.
  if (session.user.email.endsWith(DEMO_EMAIL_DOMAIN)) {
    return { success: false, error: "La contraseña de las cuentas de demostración no se puede cambiar." };
  }

  const parsed = changePasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) return { success: false, fieldErrors: parsed.error.flatten().fieldErrors };

  const { allowed } = rateLimit(`password:${session.user.id}`, 10, 10 * 60 * 1000);
  if (!allowed) return { success: false, error: "Demasiados intentos. Intenta de nuevo más tarde." };

  const user = await prisma.user.findUniqueOrThrow({ where: { id: session.user.id } });
  if (!(await bcrypt.compare(parsed.data.currentPassword, user.passwordHash))) {
    return { success: false, fieldErrors: { currentPassword: ["La contraseña actual no es correcta"] } };
  }

  const passwordHash = await bcrypt.hash(parsed.data.newPassword, 12);
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });
  await logAuditEvent({ actorId: user.id, action: "PASSWORD_CHANGED" });
  return { success: true };
}
