/**
 * The types the engine protocol shares between the UI and the worker. Every
 * operation runs on quire: viewing (viewer.ts), pages (pages.ts), conversion
 * (convert.ts), editing (edit.ts) and compression (compress.ts). Page
 * indices are 0-based.
 */
export { PdfError } from "./errors";
export type { RenderImageOptions } from "./convert";
export type { MergeOptions, PageEdit } from "./pages";
export type { CompressStats, TargetResult } from "./compress";
