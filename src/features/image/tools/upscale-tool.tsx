import { useEffect, useRef, useState } from 'react';

import { ActionPanel, Field, Message, Panel, Segmented, Slider, ToolLayout } from '@/components/tool/tool-ui';
import { CanvasFrame } from '@/features/image/components/canvas-frame';
import { SingleImageWorkspace } from '@/features/image/components/image-workspace';
import {
  PREVIEW_MAX_SIDE,
  canvasToBlob,
  createCanvas,
  fitWithin,
  outputMime,
  paintBackground,
} from '@/features/image/lib/canvas';
import {
  BROWSER_IMAGE_HINT,
  BROWSER_IMAGE_TYPES,
  extensionFor,
  partitionImages,
  stem,
  useObjectUrl,
} from '@/features/image/lib/files';
import { unsharp, upscaleSize, type UpscaleFactor } from '@/features/image/lib/upscale';
import { useDecodedImage } from '@/features/image/lib/use-decoded-image';
import { useJob } from '@/hooks/use-job';
import { downloadBlob } from '@/lib/download';
import { getTool } from '@/lib/tools';

const tool = getTool('image-upscale');

export function UpscaleTool() {
  const [file, setFile] = useState<File | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [factor, setFactor] = useState<UpscaleFactor>(2);
  const [sharpen, setSharpen] = useState(35);
  const job = useJob<void>('image_upscale');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const previewUrl = useObjectUrl(file);
  const { image, error, loading } = useDecodedImage(previewUrl);
  const size = image ? upscaleSize(image.naturalWidth, image.naturalHeight, factor) : null;

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context || !image || !size) return;
    const preview = fitWithin(size.width, size.height, PREVIEW_MAX_SIDE);
    canvas.width = preview.width;
    canvas.height = preview.height;
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    context.drawImage(image, 0, 0, preview.width, preview.height);
  }, [image, size]);

  const edit = (update: () => void) => {
    job.reset();
    update();
  };

  const add = (files: File[]) => {
    const { accepted, notice: problem } = partitionImages(files.slice(0, 1), 'browser');
    setNotice(problem);
    if (accepted[0]) edit(() => setFile(accepted[0]));
  };

  const save = () => {
    if (!file || !image || !size) return;
    void job.run(async () => {
      const mime = outputMime(file.type);
      const { canvas, context } = createCanvas(size.width, size.height);
      paintBackground(context, mime);
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = 'high';
      context.drawImage(image, 0, 0, size.width, size.height);
      if (sharpen > 0) {
        const pixels = context.getImageData(0, 0, size.width, size.height);
        unsharp(pixels.data, size.width, size.height, sharpen / 100);
        context.putImageData(pixels, 0, 0);
      }
      const blob = await canvasToBlob(canvas, mime);
      downloadBlob(blob, `${stem(file.name)}-${factor}x.${extensionFor(mime)}`);
    });
  };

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
        })
      }
    >
      {error && <Message tone="error">{error}</Message>}
      {loading && <p className="py-10 text-center text-sm text-muted-foreground">Opening image…</p>}
      {image && <CanvasFrame ref={canvasRef} label="Preview of the upscaled image" />}
      {size && (
        <p className="text-center font-mono text-[11px] text-muted-foreground tabular">
          Saves as {size.width}×{size.height} px
          {size.scale < factor ? ' (capped at 8192 px)' : ''}
        </p>
      )}
    </SingleImageWorkspace>
  );

  const sidebar = (
    <>
      <Panel title="Scale">
        <div className="space-y-4">
          <Field label="Factor">
            <Segmented<string>
              label="Factor"
              value={String(factor)}
              onChange={(value) => edit(() => setFactor(Number(value) as UpscaleFactor))}
              options={[
                { value: '2', label: '2×' },
                { value: '4', label: '4×' },
              ]}
            />
          </Field>
          <Slider
            label="Sharpen"
            value={sharpen}
            min={0}
            max={80}
            format={(value) => `${value}%`}
            onChange={(value) => edit(() => setSharpen(value))}
          />
        </div>
      </Panel>
      <ActionPanel
        label="Download image"
        disabledReason={!image ? 'Add an image first.' : null}
        job={job.state}
        onRun={save}
      />
      <p className="px-1 text-xs leading-5 text-muted-foreground">
        Enlarged in your browser. The longest side is capped at 8192 px. GIF and AVIF become PNG.
      </p>
    </>
  );

  return <ToolLayout main={main} sidebar={sidebar} active={!!file} />;
}
