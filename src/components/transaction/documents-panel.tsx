"use client";

import { useActionState, useEffect, useRef } from "react";
import { FileText, Download, Upload, Check, X } from "lucide-react";
import { uploadTransactionDocument, reviewTransactionDocument } from "@/actions/documents";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose,
} from "@/components/ui/dialog";
import { FileInput } from "@/components/forms/file-input";
import { SubmitButton } from "@/components/forms/submit-button";
import { useToast } from "@/components/ui/toast";
import { formatDateTime } from "@/lib/utils";
import { DOCUMENT_TYPE_LABELS, DOCUMENT_STATUS_LABELS, MAX_UPLOAD_LABEL } from "@/lib/constants";
import type { DocumentType, DocumentStatus } from "@prisma/client";

interface DocRow {
  id: string;
  documentType: DocumentType;
  fileName: string;
  status: DocumentStatus;
  createdAt: Date;
  uploader: { name: string };
  reviewNote: string | null;
}

export function DocumentsPanel({
  transactionId,
  requiredTypes,
  documents,
  isAdmin,
  canUpload,
}: {
  transactionId: string;
  requiredTypes: DocumentType[];
  documents: DocRow[];
  isAdmin: boolean;
  canUpload: boolean;
}) {
  const docsByType = new Map<DocumentType, DocRow[]>();
  for (const d of documents) {
    const arr = docsByType.get(d.documentType) ?? [];
    arr.push(d);
    docsByType.set(d.documentType, arr);
  }

  return (
    <div className="space-y-3">
      {requiredTypes.map((type) => {
        const rows = (docsByType.get(type) ?? []).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        const latest = rows[0];
        return (
          <div key={type} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-3">
            <div className="flex items-center gap-3">
              <FileText className="h-5 w-5 text-slate-400" />
              <div>
                <p className="text-sm font-medium text-navy">{DOCUMENT_TYPE_LABELS[type] ?? type}</p>
                {latest ? (
                  <p className="text-xs text-slate-500">
                    {latest.fileName} · {latest.uploader.name} · {formatDateTime(latest.createdAt)}
                  </p>
                ) : (
                  <p className="text-xs text-amber-700">Pendiente de carga</p>
                )}
              </div>
            </div>
            <div className="ml-auto flex items-center gap-2">
              {latest && <StatusBadge status={latest.status} />}
              {latest && (
                <Button variant="ghost" size="icon" asChild>
                  <a href={`/api/documents/${latest.id}`} target="_blank" rel="noreferrer" aria-label={`Descargar ${DOCUMENT_TYPE_LABELS[type]}`}>
                    <Download className="h-4 w-4" />
                  </a>
                </Button>
              )}
              {canUpload && <UploadDialog transactionId={transactionId} documentType={type} />}
              {isAdmin && latest && latest.status !== "APROBADO" && latest.status !== "RECHAZADO" && (
                <ReviewButtons documentId={latest.id} />
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function StatusBadge({ status }: { status: DocumentStatus }) {
  const variant = status === "APROBADO" ? "teal" : status === "RECHAZADO" ? "red" : status === "EN_REVISION" ? "amber" : "outline";
  return <Badge variant={variant}>{DOCUMENT_STATUS_LABELS[status]}</Badge>;
}

function UploadDialog({ transactionId, documentType }: { transactionId: string; documentType: DocumentType }) {
  const [state, formAction] = useActionState(uploadTransactionDocument, undefined);
  const { toast } = useToast();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (state?.success) {
      toast({ title: "Documento cargado", variant: "success" });
      closeRef.current?.click();
    } else if (state?.error) {
      toast({ title: "Error", description: state.error, variant: "error" });
    }
  }, [state, toast]);

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="icon" aria-label={`Cargar ${DOCUMENT_TYPE_LABELS[documentType]}`}><Upload className="h-4 w-4" /></Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Cargar {DOCUMENT_TYPE_LABELS[documentType]}</DialogTitle></DialogHeader>
        <form action={formAction} className="space-y-4">
          <input type="hidden" name="transactionId" value={transactionId} />
          <input type="hidden" name="documentType" value={documentType} />
          <FileInput name="file" aria-label="Archivo" accept=".pdf,.docx,.jpg,.jpeg,.png" required className="text-sm" />
          <p className="text-xs text-slate-400">PDF, DOCX, JPG o PNG. Máximo {MAX_UPLOAD_LABEL}.</p>
          <DialogFooter>
            <DialogClose ref={closeRef} asChild><Button type="button" variant="outline">Cancelar</Button></DialogClose>
            <SubmitButton>Cargar</SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ReviewButtons({ documentId }: { documentId: string }) {
  const [, formActionApprove] = useActionState(reviewTransactionDocument, undefined);
  const [, formActionReject] = useActionState(reviewTransactionDocument, undefined);

  return (
    <div className="flex gap-1">
      <form action={formActionApprove}>
        <input type="hidden" name="documentId" value={documentId} />
        <input type="hidden" name="status" value="APROBADO" />
        <Button type="submit" size="icon" variant="ghost" className="text-teal" aria-label="Aprobar documento"><Check className="h-4 w-4" /></Button>
      </form>
      <form action={formActionReject}>
        <input type="hidden" name="documentId" value={documentId} />
        <input type="hidden" name="status" value="RECHAZADO" />
        <Button type="submit" size="icon" variant="ghost" className="text-red" aria-label="Rechazar documento"><X className="h-4 w-4" /></Button>
      </form>
    </div>
  );
}
