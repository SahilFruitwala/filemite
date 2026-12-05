import { useEffect, useRef, useState } from 'react';

import { ColorSwatches } from '@/components/tool/color-swatches';
import { ActionPanel, Field, Message, Panel, Segmented, Slider, ToolLayout } from '@/components/tool/tool-ui';
import { CanvasFrame } from '@/features/image/components/canvas-frame';
import { SingleImageWorkspace } from '@/features/image/components/image-workspace';
import {
  PREVIEW_MAX_SIDE,
  canvasToBlob,
  createCanvas,
  fitWithin,
} from '@/features/image/lib/canvas';
import {
  BROWSER_IMAGE_HINT,
  BROWSER_IMAGE_TYPES,
  partitionImages,
  stem,
  useObjectUrl,
} from '@/features/image/lib/files';
import { DEFAULT_FRAME, frameLayout, paintFrame, type FrameOptions } from '@/features/image/lib/frame';
import { useDecodedImage } from '@/features/image/lib/use-decoded-image';
import { useJob } from '@/hooks/use-job';
import { downloadBlob } from '@/lib/download';
import { getTool } from '@/lib/tools';

const tool = getTool('image-border');

type Format = 'png' | 'jpeg';

export function BorderTool() {
  const [file, setFile] = useState<File | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [options, setOptions] = useState<FrameOptions>(DEFAULT_FRAME);
  const [borderColor, setBorderColor] = useState('#111111');
  const [format, setFormat] = useState<Format>('png');
  const job = useJob<void>('image_border');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const previewUrl = useObjectUrl(file);
  const { image, error, loading } = useDecodedImage(previewUrl);
  const layout = image ? frameLayout(image.naturalWidth, image.naturalHeight, options) : null;

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context || !image || !layout) return;
    const { width, height, scale } = fitWithin(layout.width, layout.height, PREVIEW_MAX_SIDE);
    canvas.width = width;
    canvas.height = height;
    paintFrame(context, image, layout, borderColor, scale);
  }, [image, layout, borderColor]);

  const change = (patch: Partial<FrameOptions>) => {
    job.reset();
    setOptions((current) => ({ ...current, ...patch }));
  };

  const add = (files: File[]) => {
    const { accepted, notice: problem } = partitionImages(files.slice(0, 1), 'browser');
    setNotice(problem);
    if (!accepted[0]) return;
    job.reset();
    setFile(accepted[0]);
  };

  const save = () => {
    if (!file || !image || !layout) return;
    void job.run(async () => {
      const { canvas, context } = createCanvas(layout.width, layout.height);
      paintFrame(context, image, layout, borderColor, 1, format === 'jpeg' ? '#fff' : undefined);
      const blob = await canvasToBlob(canvas, format === 'jpeg' ? 'image/jpeg' : 'image/png', 0.95);
      downloadBlob(blob, `${stem(file.name)}-framed.${format === 'jpeg' ? 'jpg' : 'png'}`);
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
      onClear={() => {
        job.reset();
        setFile(null);
        setNotice(null);
      }}
    >
      {error && <Message tone="error">{error}</Message>}
      {loading && <p className="py-10 text-center text-sm text-muted-foreground">Opening image…</p>}
      {image && <CanvasFrame ref={canvasRef} label="Preview with rounded corners and a border" />}
      {layout && (
        <p className="text-center font-mono text-[11px] text-muted-foreground tabular">
          Saves as {layout.width}×{layout.height} px
        </p>
      )}
    </SingleImageWorkspace>
  );

  const sidebar = (
    <>
      <Panel title="Frame">
        <div className="space-y-4">
          <Slider
            label="Rounded corners"
            value={options.radius}
            min={0}
            max={50}
            format={(value) => `${value}%`}
            onChange={(radius) => change({ radius })}
          />
          <Slider
            label="Border"
            value={options.border}
            min={0}
            max={80}
            format={(value) => `${value} px`}
            onChange={(border) => change({ border })}
          />
          <Slider
            label="Padding"
            value={options.padding}
            min={0}
            max={80}
            format={(value) => `${value} px`}
            onChange={(padding) => change({ padding })}
          />
          <Field label="Border colour">
            <ColorSwatches
              label="Border colour"
              value={borderColor}
              colors={['#111111', '#ffffff', '#d92d20', '#1d4ed8', '#17803d', '#f4efe6']}
              onChange={(color) => {
                job.reset();
                setBorderColor(color);
              }}
            />
          </Field>
        </div>
      </Panel>
      <ActionPanel
        label="Download image"
        disabledReason={!image ? 'Add an image first.' : null}
        job={job.state}
        onRun={save}
      >
        <Segmented<Format>
          label="File format"
          value={format}
          onChange={setFormat}
          options={[
            { value: 'png', label: 'PNG', title: 'Keeps transparent corners' },
            { value: 'jpeg', label: 'JPG', title: 'Smaller file; no transparency' },
          ]}
        />
      </ActionPanel>
      <p className="px-1 text-xs leading-5 text-muted-foreground">
        Saved at full resolution in your browser. Camera metadata isn’t kept.
      </p>
    </>
  );

  return <ToolLayout main={main} sidebar={sidebar} active={!!file} />;
}
