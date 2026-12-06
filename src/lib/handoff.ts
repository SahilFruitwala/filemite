/**
 * Carries files between pages of the same tab — from the home page picker,
 * or from one tool's result to the next — in memory only. Nothing is
 * uploaded until the destination tool itself runs.
 */
import type { ToolId } from '@/lib/tools';

export type Handoff = {
  files: File[];
  /** Tool the files came from, when this is a result being chained. */
  from?: ToolId;
  /** Path of the tool they were sent to. Anyone else arriving doesn't get them. */
  to?: string;
};

let pending: Handoff | null = null;

function normalize(path: string) {
  return path.length > 1 ? path.replace(/\/+$/, '') : path;
}

/** The waiting handoff, if it is meant for this page. A stale one is dropped. */
function current(): Handoff | null {
  if (!pending) return null;
  const here = typeof window === 'undefined' ? null : normalize(window.location.pathname);
  if (pending.to && here !== null && normalize(pending.to) !== here) {
    pending = null;
    return null;
  }
  return pending;
}

export function handOff(files: File[], from?: ToolId, to?: string) {
  pending = files.length ? { files, from, to } : null;
}

/** Peek without consuming — used to greet the visitor on the destination page. */
export function peekHandoff(): Handoff | null {
  return current();
}

/** Returns the waiting files once, then forgets them. */
export function takeHandoff(): File[] | null {
  const files = current()?.files ?? null;
  pending = null;
  return files;
}

/** A result that becomes a real File only when it is actually handed over. */
export type LazyFile = { name: string; type: string; toFile: () => File };
export type Handable = File | LazyFile;

export function isLazy(file: Handable): file is LazyFile {
  return 'toFile' in file;
}

export function materialize(files: Handable[]): File[] {
  return files.map((file) => (isLazy(file) ? file.toFile() : file));
}

/** Wraps a Blob without copying its bytes. */
export function fileFromBlob(blob: Blob, name: string): File {
  return new File([blob], name, { type: blob.type, lastModified: Date.now() });
}

/**
 * Wraps raw bytes. `new File([bytes])` copies them, so it is deferred until the
 * visitor actually picks a next tool — never during render.
 */
export function fileFromOutput(
  file: { name: string; bytes: Uint8Array },
  type = 'application/pdf',
): LazyFile {
  return {
    name: file.name,
    type,
    toFile: () =>
      new File([file.bytes as BlobPart], file.name, { type, lastModified: Date.now() }),
  };
}
