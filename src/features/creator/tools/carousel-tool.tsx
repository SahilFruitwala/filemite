import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, ImageUp, Share2, Shuffle, Trash2 } from 'lucide-react';

import { AddFilesButton, DropTarget, FileDrop } from '@/components/tool/file-drop';
import { ColorSwatches } from '@/components/tool/color-swatches';
import { ActionPanel, Field, Message, Panel, Segmented, Slider, ToolLayout } from '@/components/tool/tool-ui';
import { Button } from '@/components/ui/button';
import {
  MAX_SLIDES,
  MIN_SLIDES,
  SLIDE_SHAPES,
  SLIDE_WIDTH,
  CENTER,
  SOFT_SCALE,
  arrangeAcrossSeams,
  coverCrop,
  hitTest,
  panFocus,
  panoramaSource,
  placementRect,
  seams,
  sideBySideCells,
  slideFileName,
  slideHeight,
  snapRect,
  suggestedSlides,
  suggestedSlidesForRow,
  type Focus,
  type Placement,
  type SlideShape,
} from '@/features/creator/lib/carousel';
import { ImageSortGrid, type SortableImage } from '@/features/image/components/image-sort-grid';
import { canvasToBlob, createCanvas } from '@/features/image/lib/canvas';
import { BROWSER_IMAGE_HINT, BROWSER_IMAGE_TYPES, partitionImages } from '@/features/image/lib/files';
import { useDecodedImages } from '@/features/image/lib/use-decoded-images';
import { useJob } from '@/hooks/use-job';
import { downloadBlobsAsZip } from '@/lib/download';
import { plural } from '@/lib/format';
import { useLocalizedTool } from '@/i18n/react';
import { getTool } from '@/lib/tools';
import { cn } from '@/lib/utils';

const tool = getTool('creator-carousel');

const MAX_PHOTOS = 10;
/** Width of the on-screen editor canvas; exports are drawn separately at full size. */
const EDITOR_WIDTH = 2000;
/** Size of the resize handle, in on-screen CSS pixels. */
const HANDLE = 22;
const MIN_PHOTO_WIDTH = 120;

/** panorama: one photo across every slide; row: photos side by side, edge to edge; layout: free placement. */
type Mode = 'panorama' | 'row' | 'layout';

type Drag = {
  id: string;
  kind: 'move' | 'resize';
  pointerX: number;
  pointerY: number;
  start: Placement;
};

/** What the export produces: the slides, ready to share or zip. */
type Slides = { files: File[]; shared: boolean };

export function CarouselTool() {
  const localizedTool = useLocalizedTool(tool);
  const [photos, setPhotos] = useState<SortableImage[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>('row');
  const [slides, setSlides] = useState(3);
  const [shape, setShape] = useState<SlideShape>('4:5');
  const [background, setBackground] = useState('#ffffff');
  const [radius, setRadius] = useState(0);
  const [spacing, setSpacing] = useState(0);
  /** Which part of each photo stays visible when Side by side crops it. */
  const [focusById, setFocusById] = useState<Record<string, Focus>>({});
  const [focus, setFocus] = useState(50);
  /** Photos the user moved or resized, for one arrangement (see `arrangementKey`). */
  const [moves, setMoves] = useState<{ key: string; byId: Record<string, Placement> }>({ key: '', byId: {} });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [current, setCurrent] = useState(0);
  const job = useJob<Slides>('creator_carousel');

  const editorRef = useRef<HTMLCanvasElement>(null);
  const phoneRef = useRef<HTMLCanvasElement>(null);
  const swipeRef = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const reframe = useRef<{ id: string; pointerX: number; pointerY: number; start: Focus } | null>(null);

  const { images, errors, ready } = useDecodedImages(photos);
  const height = slideHeight(shape);
  const stripWidth = slides * SLIDE_WIDTH;

  const aspects = useMemo(() => {
    const map = new Map<string, number>();
    for (const photo of photos) {
      const image = images.get(photo.id);
      if (image) map.set(photo.id, image.naturalWidth / image.naturalHeight);
    }
    return map;
  }, [photos, images]);

  // A new photo, a different order, slide count or shape starts a fresh arrangement.
  const arrangementKey = `${photos.map((photo) => photo.id).join(',')}|${[...aspects.keys()].length}|${slides}|${shape}`;
  const placements = useMemo(() => {
    const arranged = arrangeAcrossSeams(
      photos.filter((photo) => aspects.has(photo.id)).map((photo) => ({ id: photo.id, aspect: aspects.get(photo.id)! })),
      slides,
      height,
    );
    const custom = moves.key === arrangementKey ? moves.byId : {};
    return arranged.map((placement) => custom[placement.id] ?? placement);
  }, [photos, aspects, slides, height, moves, arrangementKey]);

  const panorama = photos[0] ? images.get(photos[0].id) : undefined;
  const panoramaAspect = panorama ? panorama.naturalWidth / panorama.naturalHeight : null;
  const panoramaFit = panoramaAspect ? suggestedSlides(panoramaAspect, shape) : null;
  const panAxis = panoramaAspect && panoramaAspect > stripWidth / height ? 'x' : 'y';
  const decoded = photos.filter((photo) => aspects.has(photo.id));
  const rowFit = decoded.length ? suggestedSlidesForRow(decoded.map((photo) => aspects.get(photo.id)!), shape) : null;
  const gap = Math.round((spacing / 100) * SLIDE_WIDTH);
  const rowCells = sideBySideCells(decoded.map((photo) => aspects.get(photo.id)!), slides, height, gap);
  /** Each photo in Side by side with its slot and crop. */
  const rowItems = decoded.flatMap((photo, index) => {
    const image = images.get(photo.id);
    if (!image) return [];
    const cell = rowCells[index];
    const focusPoint = focusById[photo.id] ?? CENTER;
    return [{ photo, image, cell, focus: focusPoint, crop: coverCrop(image.naturalWidth, image.naturalHeight, cell, focusPoint) }];
  });
  const softPhotos = mode === 'row' ? rowItems.filter((item) => item.crop.scale > SOFT_SCALE) : [];
  const rowSelected = mode === 'row' ? rowItems.find((item) => item.photo.id === selectedId) ?? null : null;
  const selected = mode === 'layout' ? placements.find((placement) => placement.id === selectedId) ?? null : null;

  /** Paints the strip with the window `offsetX…offsetX + width/scale` mapped onto the context. */
  const paint = (context: CanvasRenderingContext2D, scale: number, offsetX: number) => {
    context.save();
    context.setTransform(scale, 0, 0, scale, -offsetX * scale, 0);
    context.imageSmoothingQuality = 'high';
    context.fillStyle = background;
    context.fillRect(0, 0, stripWidth, height);
    if (mode === 'panorama') {
      if (panorama) {
        const source = panoramaSource(panorama.naturalWidth, panorama.naturalHeight, stripWidth, height, focus / 100);
        context.drawImage(panorama, source.sx, source.sy, source.sWidth, source.sHeight, 0, 0, stripWidth, height);
      }
    } else if (mode === 'row') {
      // Corners are only offered (and only make sense) with spacing between photos.
      const corner = gap > 0 ? (radius / 100) * SLIDE_WIDTH : 0;
      rowItems.forEach(({ image, cell, crop: source }) => {
        context.save();
        context.beginPath();
        context.roundRect(cell.x, cell.y, cell.width, cell.height, Math.min(corner, cell.width / 2, cell.height / 2));
        context.clip();
        context.drawImage(image, source.sx, source.sy, source.sWidth, source.sHeight, cell.x, cell.y, cell.width, cell.height);
        context.restore();
      });
    } else {
      const corner = (radius / 100) * SLIDE_WIDTH;
      for (const placement of placements) {
        const image = images.get(placement.id);
        const aspect = aspects.get(placement.id);
        if (!image || !aspect) continue;
        const rect = placementRect(placement, aspect);
        context.save();
        context.beginPath();
        context.roundRect(rect.x, rect.y, rect.width, rect.height, Math.min(corner, rect.width / 2, rect.height / 2));
        context.clip();
        context.drawImage(image, rect.x, rect.y, rect.width, rect.height);
        context.restore();
      }
    }
    context.restore();
  };

  // Redraw the editor (with cut lines and selection) and the swipe preview.
  useEffect(() => {
    const editor = editorRef.current;
    const context = editor?.getContext('2d');
    if (!editor || !context || photos.length === 0) return;
    const scale = Math.min(1, EDITOR_WIDTH / stripWidth);
    editor.width = Math.round(stripWidth * scale);
    editor.height = Math.round(height * scale);
    paint(context, scale, 0);

    const phone = phoneRef.current;
    const phoneContext = phone?.getContext('2d');
    if (phone && phoneContext) {
      phone.width = editor.width;
      phone.height = editor.height;
      phoneContext.drawImage(editor, 0, 0);
    }

    // Guides: drawn on the editor only, never on the preview or the export.
    const unit = editor.width / editor.getBoundingClientRect().width || 1;
    context.save();
    context.scale(scale, scale);
    context.lineWidth = (1.5 * unit) / scale;
    context.setLineDash([(8 * unit) / scale, (6 * unit) / scale]);
    for (const x of seams(slides)) {
      for (const [color, shift] of [['rgba(0,0,0,0.55)', 0], ['rgba(255,255,255,0.85)', (7 * unit) / scale]] as const) {
        context.strokeStyle = color;
        context.lineDashOffset = shift;
        context.beginPath();
        context.moveTo(x, 0);
        context.lineTo(x, height);
        context.stroke();
      }
    }
    context.setLineDash([]);
    context.font = `600 ${(13 * unit) / scale}px ui-monospace, monospace`;
    context.textBaseline = 'top';
    for (let i = 0; i < slides; i++) {
      const label = String(i + 1);
      const pad = (6 * unit) / scale;
      const x = i * SLIDE_WIDTH + pad;
      const w = context.measureText(label).width + pad * 2;
      context.fillStyle = 'rgba(0,0,0,0.6)';
      context.beginPath();
      context.roundRect(x, pad, w, (13 * unit) / scale + pad * 1.4, pad);
      context.fill();
      context.fillStyle = '#fff';
      context.fillText(label, x + pad, pad * 1.7);
    }
    if (rowSelected) {
      const { cell } = rowSelected;
      const inset = (1.5 * unit) / scale;
      context.strokeStyle = getComputedStyle(editor).getPropertyValue('--primary') || '#e0447a';
      context.lineWidth = (3 * unit) / scale;
      context.strokeRect(cell.x + inset, cell.y + inset, cell.width - inset * 2, cell.height - inset * 2);
    }
    if (selected) {
      const aspect = aspects.get(selected.id);
      if (aspect) {
        const rect = placementRect(selected, aspect);
        const handle = (HANDLE * unit) / scale;
        context.strokeStyle = getComputedStyle(editor).getPropertyValue('--primary') || '#e0447a';
        context.lineWidth = (2.5 * unit) / scale;
        context.strokeRect(rect.x, rect.y, rect.width, rect.height);
        context.fillStyle = '#fff';
        context.fillRect(rect.x + rect.width - handle / 2, rect.y + rect.height - handle / 2, handle, handle);
        context.strokeRect(rect.x + rect.width - handle / 2, rect.y + rect.height - handle / 2, handle, handle);
      }
    }
    context.restore();
    // paint() reads these; the list names every input.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photos, images, aspects, placements, mode, slides, height, stripWidth, background, radius, spacing, focus, selected, focusById, rowSelected]);

  const reset = () => job.reset();

  const change = (update: () => void) => {
    reset();
    update();
  };

  const edit = (next: SortableImage[]) => {
    reset();
    setPhotos(next);
    if (selectedId && !next.some((photo) => photo.id === selectedId)) setSelectedId(null);
  };

  const add = (files: File[]) => {
    const { accepted, notice: problem } = partitionImages(files, 'browser');
    const problems = problem ? [problem] : [];
    const room = Math.max(0, MAX_PHOTOS - photos.length);
    if (accepted.length > room) problems.push(`Up to ${MAX_PHOTOS} photos — ${plural(accepted.length - room, 'photo')} skipped.`);
    setNotice(problems.length ? problems.join(' ') : null);
    if (!accepted.length || !room) return;
    const next = [...photos, ...accepted.slice(0, room).map((file) => ({ id: crypto.randomUUID(), file }))];
    // One wide photo is most likely a panorama; several are a layout.
    if (photos.length === 0) setMode(next.length === 1 ? 'panorama' : 'row');
    edit(next);
  };

  const place = (placement: Placement) => {
    reset();
    setMoves((previous) => ({
      key: arrangementKey,
      byId: { ...(previous.key === arrangementKey ? previous.byId : {}), [placement.id]: placement },
    }));
  };

  /** Pointer position in strip pixels, plus how many strip pixels one CSS pixel covers. */
  const toStrip = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const perPixel = stripWidth / box.width;
    return { x: (event.clientX - box.left) * perPixel, y: (event.clientY - box.top) * perPixel, perPixel };
  };

  const rowItemAt = (x: number, y: number) =>
    rowItems.find(({ cell }) => x >= cell.x && x <= cell.x + cell.width && y >= cell.y && y <= cell.y + cell.height) ?? null;

  const setPhotoFocus = (id: string, next: Focus) => {
    reset();
    setFocusById((all) => ({ ...all, [id]: next }));
  };

  const onPointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (mode === 'row') {
      const { x, y } = toStrip(event);
      const hit = rowItemAt(x, y);
      setSelectedId(hit?.photo.id ?? null);
      if (!hit) return;
      reframe.current = { id: hit.photo.id, pointerX: x, pointerY: y, start: hit.focus };
      event.currentTarget.setPointerCapture(event.pointerId);
      return;
    }
    if (mode !== 'layout') return;
    const { x, y, perPixel } = toStrip(event);
    if (selected) {
      const aspect = aspects.get(selected.id)!;
      const rect = placementRect(selected, aspect);
      const reach = HANDLE * perPixel;
      if (Math.abs(x - (rect.x + rect.width)) < reach && Math.abs(y - (rect.y + rect.height)) < reach) {
        drag.current = { id: selected.id, kind: 'resize', pointerX: x, pointerY: y, start: selected };
        event.currentTarget.setPointerCapture(event.pointerId);
        return;
      }
    }
    const hit = hitTest(placements, aspects, x, y);
    setSelectedId(hit?.id ?? null);
    if (!hit) return;
    drag.current = { id: hit.id, kind: 'move', pointerX: x, pointerY: y, start: hit };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const framing = reframe.current;
    if (framing) {
      const item = rowItems.find((entry) => entry.photo.id === framing.id);
      if (!item) return;
      const { x, y } = toStrip(event);
      const { naturalWidth, naturalHeight } = item.image;
      setPhotoFocus(
        framing.id,
        panFocus(framing.start, naturalWidth, naturalHeight, item.cell, x - framing.pointerX, y - framing.pointerY),
      );
      return;
    }
    const active = drag.current;
    if (!active) return;
    const { x, y } = toStrip(event);
    const aspect = aspects.get(active.id);
    if (!aspect) return;
    const dx = x - active.pointerX;
    const dy = y - active.pointerY;
    if (active.kind === 'resize') {
      place({ ...active.start, width: Math.round(Math.max(MIN_PHOTO_WIDTH, active.start.width + dx)) });
      return;
    }
    const moved = { x: active.start.x + dx, y: active.start.y + dy, width: active.start.width, height: active.start.width / aspect };
    // Hold Shift to place freely, without snapping to cuts.
    const snapped = event.shiftKey ? moved : snapRect(moved, slides, height);
    place({ id: active.id, x: Math.round(snapped.x), y: Math.round(snapped.y), width: active.start.width });
  };

  const onPointerUp = () => {
    reframe.current = null;
    drag.current = null;
  };

  const onDoubleClick = (event: React.MouseEvent<HTMLCanvasElement>) => {
    if (mode !== 'row') return;
    const box = event.currentTarget.getBoundingClientRect();
    const perPixel = stripWidth / box.width;
    const hit = rowItemAt((event.clientX - box.left) * perPixel, (event.clientY - box.top) * perPixel);
    if (hit) setPhotoFocus(hit.photo.id, CENTER);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLCanvasElement>) => {
    if (rowSelected) {
      const step = event.shiftKey ? 120 : 30;
      const arrows: Record<string, [number, number]> = {
        ArrowLeft: [step, 0],
        ArrowRight: [-step, 0],
        ArrowUp: [0, step],
        ArrowDown: [0, -step],
      };
      const delta = arrows[event.key];
      if (delta) {
        event.preventDefault();
        const { image, cell, focus: start } = rowSelected;
        setPhotoFocus(rowSelected.photo.id, panFocus(start, image.naturalWidth, image.naturalHeight, cell, delta[0], delta[1]));
      } else if (event.key === 'Escape') {
        setSelectedId(null);
      }
      return;
    }
    if (!selected) return;
    const step = event.shiftKey ? 60 : 12;
    const arrows: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const delta = arrows[event.key];
    if (delta) {
      event.preventDefault();
      place({ ...selected, x: selected.x + delta[0], y: selected.y + delta[1] });
    } else if (event.key === 'Escape') {
      setSelectedId(null);
    }
  };

  const onSwipe = () => {
    const el = swipeRef.current;
    if (el) setCurrent(Math.round(el.scrollLeft / el.clientWidth));
  };

  const goTo = (index: number) => {
    const el = swipeRef.current;
    el?.scrollTo({ left: index * el.clientWidth, behavior: 'smooth' });
  };

  const downloadAll = (files: File[]) =>
    downloadBlobsAsZip(files.map((file) => ({ name: file.name, blob: file })), 'carousel.zip');

  const save = () => {
    void job.run(async (progress) => {
      const files: File[] = [];
      for (let i = 0; i < slides; i++) {
        const { canvas, context } = createCanvas(SLIDE_WIDTH, height);
        paint(context, 1, i * SLIDE_WIDTH);
        const blob = await canvasToBlob(canvas, 'image/jpeg', 0.92);
        files.push(new File([blob], slideFileName(i, slides), { type: 'image/jpeg' }));
        progress(i + 1, slides);
      }
      // Phones save shared images straight to the photo library; a ZIP is awkward there.
      const phone = window.matchMedia('(pointer: coarse)').matches && !!navigator.canShare?.({ files });
      if (!phone) await downloadAll(files);
      return { files, shared: phone };
    });
  };

  const share = async (files: File[]) => {
    try {
      await navigator.share({ files, title: 'Carousel slides' });
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      await downloadAll(files);
    }
  };

  const result = job.state.status === 'done' ? job.state.result : null;

  const main =
    photos.length === 0 ? (
      <div className="space-y-3">
        <FileDrop
          accept={BROWSER_IMAGE_TYPES}
          multiple
          onFiles={add}
          title={localizedTool.emptyTitle}
          description={localizedTool.emptyDescription}
          buttonLabel="Choose photos"
          hint={`${BROWSER_IMAGE_HINT} · up to ${MAX_PHOTOS} photos`}
          icon={ImageUp}
        />
        {notice && <Message tone="error">{notice}</Message>}
      </div>
    ) : (
      <DropTarget onFiles={add} className="space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <p className="mr-auto text-sm font-medium">
            {plural(slides, 'slide')}
            <span className="ml-2 font-mono text-xs text-muted-foreground">
              {SLIDE_WIDTH} × {height}
            </span>
          </p>
          <Button
            variant="ghost"
            onClick={() => {
              edit([]);
              setNotice(null);
            }}
          >
            <Trash2 />
            Clear
          </Button>
          {photos.length < MAX_PHOTOS && (
            <AddFilesButton accept={BROWSER_IMAGE_TYPES} multiple onFiles={add} label="Add photos" />
          )}
        </div>
        {notice && <Message tone="error">{notice}</Message>}
        {softPhotos.length > 0 && (
          <Message tone="info">
            {softPhotos.length === 1
              ? `“${softPhotos[0].photo.file.name}” is small for its space and will look soft.`
              : `${plural(softPhotos.length, 'photo')} are small for their space and will look soft.`}{' '}
            Use the original, full-size photo for a sharp result.
          </Message>
        )}
        {errors.map((message) => (
          <Message key={message} tone="error">
            {message}
          </Message>
        ))}

        <div className="space-y-2">
          <div className="bg-checker overflow-hidden rounded-xl border border-border p-2">
            <canvas
              ref={editorRef}
              role="img"
              aria-label={`The whole carousel, ${plural(slides, 'slide')} side by side. Dashed lines show where it is cut.`}
              tabIndex={mode === 'panorama' ? undefined : 0}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              onDoubleClick={onDoubleClick}
              onKeyDown={onKeyDown}
              className={cn(
                'block h-auto w-full rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring',
                mode === 'layout' && 'cursor-grab touch-none active:cursor-grabbing',
                mode === 'row' && 'cursor-move touch-none',
              )}
            />
          </div>
          <p className="text-xs leading-5 text-muted-foreground">
            {mode === 'layout'
              ? 'Drag a photo across a dashed line so it continues on the next slide. Drag its corner to resize; it snaps to the cuts (hold Shift to place freely).'
              : mode === 'row'
                ? 'Photos run side by side and are cut at the dashed lines. Photos of different shapes are cropped to fill their space: drag a photo to choose what stays in view, or double-click to centre it.'
                : 'The photo is stretched across every slide and cut at the dashed lines.'}
          </p>
        </div>

        <div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-muted/50 p-4 sm:p-6">
          <p className="eyebrow">Swipe preview</p>
          <div className="w-full max-w-[18rem] overflow-hidden rounded-[1.4rem] border-2 border-ink bg-card shadow-pop-sm">
            <div className="flex items-center gap-2 px-3 py-2">
              <span aria-hidden className="size-6 rounded-full bg-gradient-to-tr from-sun to-primary" />
              <span className="h-2 w-20 rounded-full bg-muted" />
            </div>
            <div className="relative">
              <div
                ref={swipeRef}
                onScroll={onSwipe}
                className="scrollbar-none snap-x snap-mandatory overflow-x-auto"
                style={{ aspectRatio: `${SLIDE_WIDTH} / ${height}` }}
                role="region"
                aria-label="Swipe through the slides as they’ll appear on Instagram"
                tabIndex={0}
              >
                <div className="relative flex h-full" style={{ width: `${slides * 100}%` }}>
                  <canvas ref={phoneRef} aria-hidden className="pointer-events-none absolute inset-0 size-full" />
                  {Array.from({ length: slides }, (_, i) => (
                    <div key={i} className="h-full flex-1 snap-start" />
                  ))}
                </div>
              </div>
              <span className="pointer-events-none absolute top-2 right-2 rounded-full bg-black/60 px-2 py-0.5 font-mono text-[11px] text-white">
                {current + 1}/{slides}
              </span>
            </div>
            <div className="flex justify-center gap-1.5 py-2.5">
              {Array.from({ length: slides }, (_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`Go to slide ${i + 1}`}
                  aria-current={current === i ? 'true' : undefined}
                  onClick={() => goTo(i)}
                  className={cn('size-1.5 rounded-full bg-border transition-colors', current === i && 'bg-primary')}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">
            {mode === 'panorama' ? (
              'The first photo is used as the panorama. Drag cards to pick a different one.'
            ) : (
              <>
                <span className="[@media(hover:none)]:hidden">Drag cards</span>
                <span className="hidden [@media(hover:none)]:inline">Press and hold a card, then drag it</span> to change
                the order photos run across the slides.
              </>
            )}
          </p>
          <ImageSortGrid
            items={photos}
            onReorder={edit}
            onRemove={(id) => edit(photos.filter((photo) => photo.id !== id))}
            noun="Photo"
          />
        </div>
      </DropTarget>
    );

  const sidebar = (
    <>
      <Panel title="Carousel">
        <div className="space-y-4">
          <Segmented<Mode>
            label="Carousel type"
            value={mode}
            onChange={(next) => change(() => setMode(next))}
            options={[
              { value: 'row', label: 'Side by side', title: 'Photos edge to edge across every slide' },
              { value: 'panorama', label: 'Panorama', title: 'One wide photo across every slide' },
              { value: 'layout', label: 'Free', title: 'Drag and resize photos anywhere' },
            ]}
          />
          <Slider
            label="Slides"
            value={slides}
            min={MIN_SLIDES}
            max={MAX_SLIDES}
            onChange={(next) => change(() => setSlides(next))}
          />
          <Field label="Slide shape" hint="Instagram crops every slide to the first one’s shape, so they all match.">
            <Segmented<SlideShape>
              label="Slide shape"
              value={shape}
              onChange={(next) => change(() => setShape(next))}
              options={SLIDE_SHAPES.map(({ id, label, title }) => ({ value: id, label, title }))}
            />
          </Field>
        </div>
      </Panel>

      {mode === 'panorama' ? (
        <Panel title="Panorama">
          <div className="space-y-4">
            <Slider
              label={panAxis === 'x' ? 'Position, left to right' : 'Position, top to bottom'}
              value={focus}
              min={0}
              max={100}
              format={(v) => `${v}%`}
              onChange={(next) => change(() => setFocus(next))}
            />
            {panoramaFit && panoramaFit !== slides && (
              <Button variant="soft" block onClick={() => change(() => setSlides(panoramaFit))}>
                Fit the photo: {plural(panoramaFit, 'slide')}
              </Button>
            )}
          </div>
        </Panel>
      ) : mode === 'row' ? (
        <Panel title="Photos">
          <div className="space-y-4">
            {rowFit && rowFit !== slides && (
              <Button variant="soft" block onClick={() => change(() => setSlides(rowFit))}>
                Least cropping: {plural(rowFit, 'slide')}
              </Button>
            )}
            <Slider label="Spacing" value={spacing} min={0} max={4} step={0.5} format={(v) => `${v}%`} onChange={(next) => change(() => setSpacing(next))} />
            {spacing > 0 && (
              <>
                <Slider label="Rounded corners" value={radius} min={0} max={10} format={(v) => `${v}%`} onChange={(next) => change(() => setRadius(next))} />
                <Field label="Background">
                  <ColorSwatches
                    label="Background colour"
                    value={background}
                    colors={['#ffffff', '#111111', '#f4efe6', '#dbeafe', '#fde68a', '#fecdd3']}
                    onChange={(color) => change(() => setBackground(color))}
                  />
                </Field>
              </>
            )}
          </div>
        </Panel>
      ) : (
        <Panel
          title="Photos"
          action={
            <Button variant="ghost" size="xs" onClick={() => change(() => setMoves({ key: '', byId: {} }))}>
              <Shuffle />
              Re-arrange
            </Button>
          }
        >
          <div className="space-y-4">
            {selected ? (
              <Slider
                label="Selected photo size"
                value={Math.round((selected.width / SLIDE_WIDTH) * 100)}
                min={Math.round((MIN_PHOTO_WIDTH / SLIDE_WIDTH) * 100)}
                max={300}
                format={(v) => `${v}% of a slide`}
                onChange={(next) => {
                  const width = Math.round((next / 100) * SLIDE_WIDTH);
                  const aspect = aspects.get(selected.id)!;
                  // Grow from the centre so the photo stays over the same cut.
                  place({
                    id: selected.id,
                    width,
                    x: Math.round(selected.x + (selected.width - width) / 2),
                    y: Math.round(selected.y + (selected.width - width) / aspect / 2),
                  });
                }}
              />
            ) : (
              <p className="text-xs leading-5 text-muted-foreground">Tap a photo in the preview to move or resize it.</p>
            )}
            <Slider label="Rounded corners" value={radius} min={0} max={10} format={(v) => `${v}%`} onChange={(next) => change(() => setRadius(next))} />
            <Field label="Background">
              <ColorSwatches
                label="Background colour"
                value={background}
                colors={['#ffffff', '#111111', '#f4efe6', '#dbeafe', '#fde68a', '#fecdd3']}
                onChange={(color) => change(() => setBackground(color))}
              />
            </Field>
          </div>
        </Panel>
      )}

      <ActionPanel
        label={`Save ${plural(slides, 'slide')}`}
        disabledReason={
          photos.length === 0 ? 'Add a photo first.' : !ready ? 'Opening photos…' : errors.length ? 'Remove the photos that couldn’t be opened.' : null
        }
        job={job.state}
        onRun={save}
      />
      {result && (
        <Message tone="success">
          {result.shared ? (
            <div className="space-y-2">
              <p>Your {plural(result.files.length, 'slide')} are ready. Save them, then post them in order.</p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={() => void share(result.files)}>
                  <Share2 />
                  Save to Photos
                </Button>
                <Button size="sm" variant="ghost" onClick={() => void downloadAll(result.files)}>
                  <Download />
                  ZIP instead
                </Button>
              </div>
            </div>
          ) : (
            <p>
              Downloaded carousel.zip. Add the slides to Instagram in order, from{' '}
              <span className="font-mono text-xs">{slideFileName(0, slides)}</span>.
            </p>
          )}
        </Message>
      )}
      <p className="px-1 text-xs leading-5 text-muted-foreground">
        Each slide is saved as a {SLIDE_WIDTH} × {height} JPG. Post them all in one carousel; your profile grid
        shows only the first slide.
      </p>
    </>
  );

  return <ToolLayout main={main} sidebar={sidebar} active={photos.length > 0} />;
}
