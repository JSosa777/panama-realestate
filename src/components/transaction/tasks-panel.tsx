"use client";

import { useActionState, useEffect, useRef } from "react";
import { ListTodo, Plus } from "lucide-react";
import { createTask, updateTaskStatus } from "@/actions/tasks";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose,
} from "@/components/ui/dialog";
import { SubmitButton } from "@/components/forms/submit-button";
import { formatDate, cn } from "@/lib/utils";
import { TASK_STATUS_LABELS, TASK_PRIORITY_LABELS } from "@/lib/constants";
import type { TaskStatus, TaskPriority } from "@prisma/client";

interface TaskRow {
  id: string;
  title: string;
  description: string | null;
  dueDate: Date | null;
  priority: TaskPriority;
  status: TaskStatus;
  assignee: { name: string } | null;
}

export function TasksPanel({
  transactionId,
  tasks,
  isAdmin,
  participants,
}: {
  transactionId: string;
  tasks: TaskRow[];
  isAdmin: boolean;
  participants: { id: string; name: string }[];
}) {
  return (
    <div className="space-y-3">
      {isAdmin && <NewTaskDialog transactionId={transactionId} participants={participants} />}
      {tasks.length === 0 ? (
        <p className="text-sm text-slate-500">No hay tareas asignadas.</p>
      ) : (
        tasks.map((t) => <TaskRowItem key={t.id} task={t} />)
      )}
    </div>
  );
}

function TaskRowItem({ task }: { task: TaskRow }) {
  const priorityVariant = task.priority === "ALTA" ? "red" : task.priority === "MEDIA" ? "amber" : "outline";
  return (
    <div className="flex items-start justify-between gap-4 rounded-md border border-border p-3">
      <div className="flex items-start gap-3">
        <ListTodo className={cn("h-5 w-5 mt-0.5", task.status === "COMPLETADA" ? "text-teal" : "text-slate-400")} />
        <div>
          <p className={cn("text-sm font-medium", task.status === "COMPLETADA" ? "line-through text-slate-400" : "text-navy")}>
            {task.title}
          </p>
          {task.description && <p className="text-xs text-slate-500">{task.description}</p>}
          <div className="mt-1 flex gap-2 flex-wrap">
            <Badge variant={priorityVariant}>{TASK_PRIORITY_LABELS[task.priority]}</Badge>
            {task.dueDate && <span className="text-xs text-slate-400">Vence: {formatDate(task.dueDate)}</span>}
            {task.assignee && <span className="text-xs text-slate-400">Responsable: {task.assignee.name}</span>}
          </div>
        </div>
      </div>
      <form action={updateTaskStatus}>
        <input type="hidden" name="taskId" value={task.id} />
        <select
          name="status"
          defaultValue={task.status}
          className="rounded-md border border-border text-xs px-2 py-1"
          onChange={(e) => e.currentTarget.form?.requestSubmit()}
        >
          {Object.entries(TASK_STATUS_LABELS).map(([k, label]) => (
            <option key={k} value={k}>{label}</option>
          ))}
        </select>
      </form>
    </div>
  );
}

function NewTaskDialog({
  transactionId,
  participants,
}: {
  transactionId: string;
  participants: { id: string; name: string }[];
}) {
  const [state, formAction] = useActionState(createTask, undefined);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (state?.success) closeRef.current?.click();
  }, [state]);

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline"><Plus className="h-4 w-4" /> Nueva tarea</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Nueva tarea</DialogTitle></DialogHeader>
        <form action={formAction} className="space-y-4">
          <input type="hidden" name="transactionId" value={transactionId} />
          <div className="space-y-1.5">
            <Label htmlFor="title">Título</Label>
            <Input id="title" name="title" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="description">Descripción</Label>
            <Textarea id="description" name="description" rows={2} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Responsable</Label>
              <Select name="assignedTo">
                <SelectTrigger><SelectValue placeholder="Sin asignar" /></SelectTrigger>
                <SelectContent>
                  {participants.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Prioridad</Label>
              <Select name="priority" defaultValue="MEDIA">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(TASK_PRIORITY_LABELS).map(([k, label]) => (
                    <SelectItem key={k} value={k}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="dueDate">Fecha límite</Label>
            <Input id="dueDate" name="dueDate" type="date" />
          </div>
          {state?.error && <p className="text-sm text-red">{state.error}</p>}
          <DialogFooter>
            <DialogClose ref={closeRef} asChild><Button type="button" variant="outline">Cancelar</Button></DialogClose>
            <SubmitButton>Crear tarea</SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
