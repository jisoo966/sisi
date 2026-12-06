/**
 * lib/photoStore — the photos a person keeps, on this phone.
 *
 * localStorage holds only ~5 MB, and a photo as text is ~150–500 KB, so a
 * handful of photos used to fill it (and then nothing could be saved at all).
 * Photos now live in IndexedDB (room for hundreds); a Moment keeps only a
 * short reference, "photo:<id>".
 *
 * With cloud save on, each photo is also backed up to the private
 * `postcards` bucket under the person's (anonymous) account, and brought
 * back from there when this phone doesn't have it (a restored phone).
 */

import { CLOUD_SAVE } from "@/lib/cloudSave";
import { createClient } from "@/lib/supabase/client";

const DB = "sisi-photos";
const STORE = "photos";
const REF = "photo:";
/** the bucket's own limit is 512 KB */
const CLOUD_MAX = 480_000;

export const photoRef = (id: string) => `${REF}${id}`;
export const isPhotoRef = (v: string | null | undefined): v is string => !!v && v.startsWith(REF);
const refId = (ref: string) => ref.slice(REF.length);

let dbp: Promise<IDBDatabase> | null = null;
function db(): Promise<IDBDatabase> {
  if (!dbp) {
    dbp = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    dbp.catch(() => (dbp = null));
  }
  return dbp;
}

function tx<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return db().then(
    (d) =>
      new Promise<T>((resolve, reject) => {
        const t = d.transaction(STORE, mode);
        const req = run(t.objectStore(STORE));
        t.oncomplete = () => resolve(req.result);
        t.onerror = t.onabort = () => reject(t.error ?? req.error);
      }),
  );
}

const urls = new Map<string, string>();

async function toBlob(image: string | Blob): Promise<Blob> {
  return typeof image === "string" ? (await fetch(image)).blob() : image;
}

/** Keep a photo on this phone (and back it up). Returns its reference. */
export async function putPhoto(id: string, image: string | Blob): Promise<string> {
  const blob = await toBlob(image);
  await tx("readwrite", (s) => s.put(blob, id));
  void backup(id, blob);
  return photoRef(id);
}

/** A displayable URL for a reference (null if the photo is gone). */
export async function photoURL(ref: string): Promise<string | null> {
  const id = refId(ref);
  const have = urls.get(id);
  if (have) return have;
  let blob: Blob | undefined;
  try {
    blob = (await tx("readonly", (s) => s.get(id))) as Blob | undefined;
  } catch {
    blob = undefined;
  }
  if (!blob) {
    blob = (await fromCloud(id)) ?? undefined;
    if (blob) await tx("readwrite", (s) => s.put(blob!, id)).catch(() => {});
  }
  if (!blob) return null;
  const url = URL.createObjectURL(blob);
  urls.set(id, url);
  return url;
}

export async function deletePhoto(ref: string): Promise<void> {
  const id = refId(ref);
  const url = urls.get(id);
  if (url) URL.revokeObjectURL(url);
  urls.delete(id);
  await tx("readwrite", (s) => s.delete(id)).catch(() => {});
  const uid = await cloudUser();
  if (uid) await createClient().storage.from("postcards").remove([`${uid}/${id}.jpg`]).catch(() => {});
}

/* ── cloud backup ───────────────────────────────────────────────────── */

async function cloudUser(): Promise<string | null> {
  if (!CLOUD_SAVE) return null;
  try {
    const { data } = await createClient().auth.getSession();
    return data.session?.user.id ?? null;
  } catch {
    return null;
  }
}

async function backup(id: string, blob: Blob) {
  const uid = await cloudUser();
  if (!uid) return;
  try {
    const small = blob.size > CLOUD_MAX ? await shrink(blob) : blob;
    await createClient().storage.from("postcards").upload(`${uid}/${id}.jpg`, small, { contentType: "image/jpeg", upsert: true });
  } catch {
    // offline: the photo is still safe on this phone
  }
}

async function fromCloud(id: string): Promise<Blob | null> {
  const uid = await cloudUser();
  if (!uid) return null;
  try {
    const { data } = await createClient().storage.from("postcards").download(`${uid}/${id}.jpg`);
    return data ?? null;
  } catch {
    return null;
  }
}

/** a smaller JPEG for the backup (the phone keeps the full one) */
async function shrink(blob: Blob): Promise<Blob> {
  const bmp = await createImageBitmap(blob);
  let max = 1000;
  let q = 0.78;
  for (let i = 0; i < 4; i++) {
    const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * s);
    c.height = Math.round(bmp.height * s);
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
    const out = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", q));
    if (out && out.size <= CLOUD_MAX) return out;
    max = Math.round(max * 0.8);
    q -= 0.08;
  }
  return blob;
}
