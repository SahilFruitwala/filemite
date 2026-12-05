import { useEffect, useMemo, useRef, useState } from 'react';

import { ActionPanel, Field, Message, Panel, Slider, ToolLayout } from '@/components/tool/tool-ui';
import { CanvasFrame } from '@/features/image/components/canvas-frame';
import { SingleImageWorkspace } from '@/features/image/components/image-workspace';
import {
  PREVIEW_MAX_SIDE,
  canvasToBlob,
  createCanvas,
  fitWithin,
} from '@/features/image/lib/canvas';
import {
  edgeBackground,
  featherAlpha,
  removeBackground,
  toleranceDistance,
  type Rgb,
} from '@/features/image/lib/cutout';
import {
  BROWSER_IMAGE_HINT,
  BROWSER_IMAGE_TYPES,
  partitionImages,
  stem,
  useObjectUrl,
} from '@/features/image/lib/files';
import type { Pixels } from '@/features/image/lib/pixel-ops';
import { useDecodedImage } from '@/features/image/lib/use-decoded-image';
import { useJob } from '@/hooks/use-job';
import { downloadBlob } from '@/lib/download';
import { getTool } from '@/lib/tools';

const tool = getTool('image-background');

function pixelsOf(image: HTMLImageElement, width: number, height: number): Pixels {
  const { context } = createCanvas(width, height);
  context.drawImage(image, 0, 0, width, height);
  return {
    data: context.getImageData(0, 0, width, height).data,
    width,
    height,
  };
}

function applyCutout(source: Pixels, color: Rgb, tolerance: number, feather: number): Pixels {
  const image: Pixels = { ...source, data: new Uint8ClampedArray(source.data) };
  removeBackground(image, color, toleranceDistance(tolerance));
  featherAlpha(image, feather);
  return image;
}

function putPixels(context: CanvasRenderingContext2D, image: Pixels) {
  const pixels = context.createImageData(image.width, image.height);
  pixels.data.set(image.data);
  context.putImageData(pixels, 0, 0);
}

export function BackgroundTool() {
  const [file, setFile] = useState<File | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [tolerance, setTolerance] = useState(18);
  const [feather, setFeather] = useState(1);
  const [color, setColor] = useState<Rgb | null>(null);
  const [picking, setPicking] = useState(false);
  const job = useJob<void>('image_background');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const previewUrl = useObjectUrl(file);
  const { image, error, loading } = useDecodedImage(previewUrl);

  const edge = useMemo(
    () => (image ? edgeBackground(pixelsOf(image, image.naturalWidth, image.naturalHeight)) : null),
    [image],
  );
  const sampled = color ?? edge;

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context || !image || !sampled) return;
    const { width, height } = fitWithin(image.naturalWidth, image.naturalHeight, PREVIEW_MAX_SIDE);
    canvas.width = width;
    canvas.height = height;
    const cut = applyCutout(pixelsOf(image, width, height), sampled, tolerance, feather);
    putPixels(context, cut);
  }, [image, sampled, tolerance, feather]);

  const edit = (update: () => void) => {
    job.reset();
    update();
  };

  const add = (files: File[]) => {
    const { accepted, notice: problem } = partitionImages(files.slice(0, 1), 'browser');
    setNotice(problem);
    if (!accepted[0]) return;
    edit(() => {
      setFile(accepted[0]);
      setColor(null);
      setPicking(false);
    });
  };

  const pickFromPreview = (event: React.MouseEvent<HTMLElement>) => {
    if (!image || !picking) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = Math.min(
      image.naturalWidth - 1,
      Math.max(0, Math.floor(((event.clientX - rect.left) / rect.width) * image.naturalWidth)),
    );
    const y = Math.min(
      image.naturalHeight - 1,
      Math.max(0, Math.floor(((event.clientY - rect.top) / rect.height) * image.naturalHeight)),
    );
    const { canvas: sample, context } = createCanvas(1, 1);
    context.drawImage(image, x, y, 1, 1, 0, 0, 1, 1);
    const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
    sample.width = 0;
    edit(() => {
      setColor([r, g, b]);
      setPicking(false);
    });
  };

  const save = () => {
    if (!file || !image || !sampled) return;
    void job.run(async () => {
      const cut = applyCutout(
        pixelsOf(image, image.naturalWidth, image.naturalHeight),
        sampled,
        tolerance,
        feather,
      );
      const { canvas, context } = createCanvas(cut.width, cut.height);
      putPixels(context, cut);
      const blob = await canvasToBlob(canvas, 'image/png');
      downloadBlob(blob, `${stem(file.name)}-cutout.png`);
    });
  };

  const swatch = sampled ? `rgb(${sampled.join(' ')})` : '#ccc';

  const main = (
    <SingleImageWorkspace
      tool={tool}
      file={file}
      previewUrl={previewUrl}
      dimensions={image ? { width: image.naturalWidth, height: image.naturalHeight } : null}
      accept={BROWSER_IMAGE_TYPES}
      hint={BROWSER_IMAGE_HINT}
      notice={notice}
      onFiles={add}
      onClear={() =>
        edit(() => {
          setFile(null);
          setNotice(null);
          setColor(null);
        })
      }
    >
      {error && <Message tone="error">{error}</Message>}
      {loading && <p className="py-10 text-center text-sm text-muted-foreground">Opening image…</p>}
      {image && (
        <div className={picking ? 'cursor-crosshair' : undefined} onClick={pickFromPreview}>
          <CanvasFrame
            ref={canvasRef}
            label="Preview with the background removed"
          />
        </div>
      )}
    </SingleImageWorkspace>
  );

  const sidebar = (
    <>
      <Panel title="Backdrop">
        <div className="space-y-4">
          <Field
            label="Colour"
            hint={
              picking
                ? 'Click the backdrop on the picture.'
                : 'Works best with a plain backdrop that doesn’t match the subject.'
            }
          >
            <div className="flex items-center gap-3">
              <span
                className="size-8 rounded-lg border border-border-strong"
                style={{ backgroundColor: swatch }}
                aria-hidden
              />
              <button
                type="button"
                className="text-[13px] font-medium text-primary hover:underline"
                onClick={() => edit(() => setPicking((on) => !on))}
              >
                {picking ? 'Cancel pick' : 'Pick from picture'}
              </button>
              {color && (
                <button
                  type="button"
                  className="text-[13px] text-muted-foreground hover:underline"
                  onClick={() => edit(() => setColor(null))}
                >
                  Use edges
                </button>
              )}
            </div>
          </Field>
          <Slider
            label="Tolerance"
            value={tolerance}
            min={2}
            max={60}
            format={(value) => `${value}`}
            onChange={(value) => edit(() => setTolerance(value))}
          />
          <Slider
            label="Feather"
            value={feather}
            min={0}
            max={6}
            format={(value) => `${value} px`}
            onChange={(value) => edit(() => setFeather(value))}
          />
        </div>
      </Panel>
      <ActionPanel
        label="Download PNG"
        disabledReason={!image ? 'Add an image first.' : null}
        job={job.state}
        onRun={save}
      />
      <p className="px-1 text-xs leading-5 text-muted-foreground">
        Saved as a transparent PNG. The photo never leaves your device.
      </p>
    </>
  );

  return <ToolLayout main={main} sidebar={sidebar} active={!!file} />;
}
