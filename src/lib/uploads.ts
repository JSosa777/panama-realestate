import { storage, buildStorageKey } from "@/lib/storage";
import { ALLOWED_UPLOAD_MIME_TYPES, MAX_UPLOAD_BYTES, MAX_UPLOAD_LABEL } from "@/lib/constants";

/** Returns a user-facing error, or null when the file is acceptable. */
export function validateUpload(file: { type: string; size: number }): string | null {
  if (!ALLOWED_UPLOAD_MIME_TYPES.includes(file.type)) {
    return "Tipo de archivo no permitido. Usa PDF, DOCX, JPG o PNG.";
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return `El archivo supera el tamaño máximo permitido (${MAX_UPLOAD_LABEL}).`;
  }
  return null;
}

export type StoreUploadResult = { key: string; error?: undefined } | { key?: undefined; error: string };

/** Validates and stores an uploaded file; storage failures become a user-facing error. */
export async function storeUpload(prefix: string, file: File): Promise<StoreUploadResult> {
  const invalid = validateUpload(file);
  if (invalid) return { error: invalid };

  const key = buildStorageKey(prefix, file.name);
  try {
    await storage.putObject(key, Buffer.from(await file.arrayBuffer()));
    return { key };
  } catch (err) {
    console.error("Error guardando archivo:", err);
    return { error: "No se pudo guardar el archivo. Intenta de nuevo en unos minutos." };
  }
}

const MIME_BY_EXTENSION: Record<string, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
};

export function extensionOf(key: string) {
  return key.match(/\.([a-z0-9]+)$/i)?.[1].toLowerCase() ?? "";
}

/** Streams a stored private file as an attachment. Callers must authorize first. */
export async function downloadResponse(key: string, fileName: string, mimeType?: string) {
  const buffer = await storage.getObject(key).catch((err) => {
    console.error("Error leyendo archivo:", err);
    return null;
  });
  if (!buffer) return new Response("Archivo no encontrado", { status: 404 });

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": mimeType ?? MIME_BY_EXTENSION[extensionOf(key)] ?? "application/octet-stream",
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
