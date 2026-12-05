import { useEffect, useRef, useState } from 'react';

import { ColorSwatches } from '@/components/tool/color-swatches';
import { ActionPanel, Field, Message, Panel, Slider, ToolLayout } from '@/components/tool/tool-ui';
import { Input } from '@/components/ui/input';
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
import { DEFAULT_MEME_STYLE, paintMeme, type MemeStyle } from '@/features/image/lib/meme';
import { useDecodedImage } from '@/features/image/lib/use-decoded-image';
import { useJob } from '@/hooks/use-job';
import { downloadBlob } from '@/lib/download';
import { getTool } from '@/lib/tools';

const tool = getTool('image-meme');

export function MemeTool() {
  const [file, setFile] = useState<File | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [top, setTop] = useState('');
  const [bottom, setBottom] = useState('');
  const [style, setStyle] = useState<MemeStyle>(DEFAULT_MEME_STYLE);
  const job = useJob<void>('image_meme');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const previewUrl = useObjectUrl(file);
  const { image, error, loading } = useDecodedImage(previewUrl);
  const caption = { top, bottom };

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context || !image) return;
    const { width, height } = fitWithin(image.naturalWidth, image.naturalHeight, PREVIEW_MAX_SIDE);
    canvas.width = width;
    canvas.height = height;
    paintMeme(context, image, width, height, caption, style);
    // caption is rebuilt every render; its parts are the real inputs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [image, top, bottom, style]);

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
    if (!file || !image) return;
    void job.run(async () => {
      const mime = outputMime(file.type);
      const { canvas, context } = createCanvas(image.naturalWidth, image.naturalHeight);
      paintBackground(context, mime);
      paintMeme(context, image, image.naturalWidth, image.naturalHeight, caption, style);
      const blob = await canvasToBlob(canvas, mime);
      downloadBlob(blob, `${stem(file.name)}-meme.${extensionFor(mime)}`);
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
      {image && <CanvasFrame ref={canvasRef} label="Preview of the meme" />}
    </SingleImageWorkspace>
  );

  const sidebar = (
    <>
      <Panel title="Captions">
        <div className="space-y-3">
          <label className="block space-y-1.5">
            <span className="text-[13px] font-medium">Top</span>
            <Input
              value={top}
              maxLength={80}
              placeholder="TOP TEXT"
              onChange={(event) => edit(() => setTop(event.target.value))}
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-[13px] font-medium">Bottom</span>
            <Input
              value={bottom}
              maxLength={80}
              placeholder="BOTTOM TEXT"
              onChange={(event) => edit(() => setBottom(event.target.value))}
            />
          </label>
        </div>
      </Panel>
      <Panel title="Type">
        <div className="space-y-4">
          <Slider
            label="Size"
            value={style.sizePercent}
            min={5}
            max={16}
            format={(value) => `${value}%`}
            onChange={(sizePercent) => edit(() => setStyle((current) => ({ ...current, sizePercent })))}
          />
          <Field label="Fill">
            <ColorSwatches
              label="Fill colour"
              value={style.color}
              colors={['#ffffff', '#fde68a', '#111111']}
              onChange={(color) => edit(() => setStyle((current) => ({ ...current, color })))}
            />
          </Field>
          <Field label="Outline">
            <ColorSwatches
              label="Outline colour"
              value={style.outline}
              colors={['#000000', '#111111', '#ffffff']}
              onChange={(outline) => edit(() => setStyle((current) => ({ ...current, outline })))}
            />
          </Field>
        </div>
      </Panel>
      <ActionPanel
        label="Download image"
        disabledReason={
          !image ? 'Add an image first.' : !top.trim() && !bottom.trim() ? 'Type a caption first.' : null
        }
        job={job.state}
        onRun={save}
      />
      <p className="px-1 text-xs leading-5 text-muted-foreground">
        Saved at full resolution in the original format (GIF and AVIF become PNG).
      </p>
    </>
  );

  return <ToolLayout main={main} sidebar={sidebar} active={!!file} />;
}
