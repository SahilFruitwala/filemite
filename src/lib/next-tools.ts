/**
 * The tools that make sense as a next step after a result — a processing
 * pipeline, not a catalogue. Home-page picker remains the place to browse.
 */
import { fileKind, getTool, toolsForFiles, type FileKind, type Tool, type ToolId } from '@/lib/tools';

const IMAGE_PIPELINE: ToolId[] = [
  'image-compress',
  'image-resize',
  'image-convert',
  'image-crop',
  'image-rotate',
  'image-watermark',
  'image-scrub',
  'image-background',
  'image-border',
  'image-beautify',
  'image-annotate',
  'image-redact',
  'image-upscale',
  'pdf-from-images',
  'image-collage',
  'image-gif',
  'creator-carousel',
];

const PDF_PIPELINE: ToolId[] = [
  'pdf-compress',
  'pdf-split',
  'pdf-extract',
  'pdf-organize',
  'pdf-sign',
  'pdf-annotate',
  'pdf-redact',
  'pdf-to-images',
  'pdf-merge',
];

const PRIMARY = 3;

function pipelineFor(kind: FileKind): ToolId[] {
  if (kind === 'pdf') return PDF_PIPELINE;
  if (kind === 'image') return IMAGE_PIPELINE;
  return [];
}

type FileInfo = Pick<File, 'name' | 'type'>;

function looksLikeGif(file: FileInfo) {
  return file.type === 'image/gif' || /\.gif$/i.test(file.name);
}

/** Tools to offer after this result, excluding the tool that produced it. */
export function nextTools(files: FileInfo[], current: ToolId): { primary: Tool[]; more: Tool[] } {
  if (!files.length) return { primary: [], more: [] };
  const kinds = new Set(files.map(fileKind));
  if (kinds.size !== 1) return { primary: [], more: [] };
  const kind = [...kinds][0];
  if (!kind) return { primary: [], more: [] };

  const gif = files.some(looksLikeGif);
  const allowed = new Set(
    toolsForFiles(kind, files.length)
      .filter((tool) => tool.id !== current)
      .filter((tool) => !(gif && tool.processing === 'server'))
      .map((tool) => tool.id),
  );

  const ranked = pipelineFor(kind)
    .filter((id) => allowed.has(id))
    .map(getTool);

  return { primary: ranked.slice(0, PRIMARY), more: ranked.slice(PRIMARY) };
}

/** Out of the PDF section, "From images" doesn't say it makes a PDF. */
export function nextToolLabel(tool: Tool) {
  return tool.id === 'pdf-from-images' ? 'To PDF' : tool.shortTitle;
}
