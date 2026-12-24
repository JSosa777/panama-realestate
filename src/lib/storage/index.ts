import { mkdir, readFile, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { del, get, put } from "@vercel/blob";

/**
 * Private object storage. Files are never reachable by a direct public URL: they are
 * only served through the authenticated routes under `app/api`.
 *
 * - With Vercel Blob credentials in the environment (production/preview), objects go to
 *   a private Blob store.
 * - Otherwise (local development) they are written to `.private-storage/`.
 */
export interface ObjectStorage {
  putObject(key: string, data: Buffer): Promise<void>;
  getObject(key: string): Promise<Buffer>;
  deleteObject(key: string): Promise<void>;
}

const STORAGE_ROOT = path.join(process.cwd(), ".private-storage");

class LocalFsStorage implements ObjectStorage {
  private resolve(key: string) {
    const safeKey = key.replace(/\.\./g, "");
    return path.join(STORAGE_ROOT, safeKey);
  }

  async putObject(key: string, data: Buffer): Promise<void> {
    const filePath = this.resolve(key);
    await mkdir(path.dirname(filePath), { recursive: true });
    await writeFile(filePath, data);
  }

  async getObject(key: string): Promise<Buffer> {
    return readFile(this.resolve(key));
  }

  async deleteObject(key: string): Promise<void> {
    await unlink(this.resolve(key)).catch(() => undefined);
  }
}

class VercelBlobStorage implements ObjectStorage {
  async putObject(key: string, data: Buffer): Promise<void> {
    // Keys already carry a random component (see buildStorageKey) and are what the
    // database stores, so the pathname must be kept verbatim.
    await put(key, data, { access: "private", addRandomSuffix: false });
  }

  async getObject(key: string): Promise<Buffer> {
    const result = await get(key, { access: "private" });
    if (!result || result.statusCode !== 200) throw new Error(`Objeto no encontrado: ${key}`);
    return Buffer.from(await new Response(result.stream).arrayBuffer());
  }

  async deleteObject(key: string): Promise<void> {
    await del(key);
  }
}

const hasBlobCredentials = !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);

export const storage: ObjectStorage = hasBlobCredentials ? new VercelBlobStorage() : new LocalFsStorage();

export function buildStorageKey(prefix: string, fileName: string) {
  const rawExt = path.extname(fileName);
  const ext = rawExt.replace(/[^a-zA-Z0-9.]/g, "").slice(0, 10).toLowerCase();
  const safeBase = path.basename(fileName, rawExt).replace(/[^a-zA-Z0-9-_]/g, "_").slice(0, 60);
  const unique = crypto.randomBytes(8).toString("hex");
  return `${prefix}/${Date.now()}-${unique}-${safeBase}${ext}`;
}
