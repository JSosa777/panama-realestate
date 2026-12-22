import { mkdir, readFile, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

/**
 * S3-compatible storage abstraction. In local development files are written to a
 * private directory outside `public/`, so nothing is reachable by a direct URL.
 * Swapping in a real S3-compatible client later only requires a new implementation
 * of this interface — callers never touch the filesystem directly.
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

export const storage: ObjectStorage = new LocalFsStorage();

export function buildStorageKey(prefix: string, fileName: string) {
  const ext = path.extname(fileName);
  const safeBase = path.basename(fileName, ext).replace(/[^a-zA-Z0-9-_]/g, "_").slice(0, 60);
  const unique = crypto.randomBytes(8).toString("hex");
  return `${prefix}/${Date.now()}-${unique}-${safeBase}${ext}`;
}
