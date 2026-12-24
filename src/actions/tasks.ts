"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/access";
import { parseDateOnly } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { logAuditEvent, notifyUser } from "@/lib/audit";
import { createTaskSchema, updateTaskStatusSchema } from "@/lib/validations/transaction";

export interface TaskActionResult {
  success: boolean;
  error?: string;
}

export async function createTask(
  _prev: TaskActionResult | undefined,
  formData: FormData,
): Promise<TaskActionResult> {
  const session = await requireSession();
  if (session.user.role !== "ADMIN") return { success: false, error: "Solo un administrador puede asignar tareas." };

  const parsed = createTaskSchema.safeParse({
    transactionId: formData.get("transactionId"),
    title: formData.get("title"),
    description: formData.get("description") || "",
    assignedTo: formData.get("assignedTo") || "",
    dueDate: formData.get("dueDate") || "",
    priority: formData.get("priority") || "MEDIA",
    stage: formData.get("stage") || 1,
  });
  if (!parsed.success) return { success: false, error: "Datos inválidos." };
  const data = parsed.data;

  const task = await prisma.transactionTask.create({
    data: {
      transactionId: data.transactionId,
      title: data.title,
      description: data.description || null,
      assignedTo: data.assignedTo || null,
      dueDate: data.dueDate ? parseDateOnly(data.dueDate) : null,
      priority: data.priority,
      stage: data.stage,
    },
  });

  await logAuditEvent({ actorId: session.user.id, transactionId: data.transactionId, action: "TASK_CREATED", metadata: { title: data.title } });

  if (data.assignedTo) {
    await notifyUser({
      userId: data.assignedTo,
      transactionId: data.transactionId,
      title: "Nueva tarea asignada",
      message: `Se te asignó la tarea: ${data.title}`,
    });
  }

  revalidatePath(`/dashboard/transacciones/${task.transactionId}`);
  return { success: true };
}

export async function updateTaskStatus(formData: FormData) {
  const parsed = updateTaskStatusSchema.safeParse({
    taskId: formData.get("taskId"),
    status: formData.get("status"),
  });
  if (!parsed.success) return;

  const session = await requireSession();
  const task = await prisma.transactionTask.findUnique({ where: { id: parsed.data.taskId }, include: { transaction: true } });
  if (!task) return;

  const isParty = task.transaction.buyerId === session.user.id || task.transaction.sellerId === session.user.id;
  const isAssignee = task.assignedTo === session.user.id;
  if (!isParty && !isAssignee && session.user.role !== "ADMIN") return;

  await prisma.transactionTask.update({ where: { id: task.id }, data: { status: parsed.data.status } });
  await logAuditEvent({ actorId: session.user.id, transactionId: task.transactionId, action: "TASK_STATUS_CHANGED", metadata: { taskId: task.id, status: parsed.data.status } });

  revalidatePath(`/dashboard/transacciones/${task.transactionId}`);
}
