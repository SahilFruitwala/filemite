import { useState } from 'react';
import { capture } from '@/lib/capture';
import { AlertTriangle, Link2, Unlink2 } from 'lucide-react';

import {
  ActionPanel,
  Field,
  Panel,
  ResultPanel,
  Segmented,
  ToolLayout,
} from '@/components/tool/tool-ui';
import { Input } from '@/components/ui/input';
import { ImagePreview, SingleImageWorkspace } from '@/features/image/components/image-workspace';
import { postImageForm } from '@/features/image/lib/api';
import { processInBrowser } from '@/features/image/lib/browser-image';
import { extensionFor, stem, useImageSize, useObjectUrl } from '@/features/image/lib/files';
import {
  ProcessingModeField,
  acceptFor,
  hintFor,
  partitionForMode,
  useProcessingMode,
} from '@/features/image/lib/processing-mode';
import { useJob } from '@/hooks/use-job';
import { downloadBlob } from '@/lib/download';
import { formatBytes } from '@/lib/format';
import { MAX_OUTPUT_DIMENSION } from '@/lib/limits';
import { useUi } from '@/i18n/react';
import { getTool } from '@/lib/tools';
import { cn } from '@/lib/utils';

const tool = getTool('image-resize');

type Fit = 'cover' | 'contain' | 'fill' | 'inside';

const PRESETS = [
  { key: 'square', width: 1080, height: 1080 },
  { key: 'story', width: 1080, height: 1920 },
  { key: 'fullHd', width: 1920, height: 1080 },
  { key: 'linkPreview', width: 1200, height: 630 },
  { key: 'thumbnail', width: 400, height: 400 },
  { key: 'half', width: 0.5, height: 0.5 },
] as const;

type ResizeResult = { blob: Blob; width: number; height: number };

export function ResizeTool() {
  const { resize: t } = useUi();
  const fits: { value: Fit; label: string }[] = [
    { value: 'cover', label: t.fits.cover },
    { value: 'contain', label: t.fits.contain },
    { value: 'inside', label: t.fits.inside },
    { value: 'fill', label: t.fits.fill },
  ];
  const [file, setFile] = useState<File | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  // null = not edited yet, so the inputs show the original size.
  const [widthInput, setWidth] = useState<string | null>(null);
  const [heightInput, setHeight] = useState<string | null>(null);
  const [locked, setLocked] = useState(true);
  const [fit, setFit] = useState<Fit>('cover');
  const [mode, setMode] = useProcessingMode();
  const job = useJob<ResizeResult>();

  const previewUrl = useObjectUrl(file);
  const natural = useImageSize(previewUrl);
  const result = job.state.status === 'done' ? job.state.result : null;
  const resultUrl = useObjectUrl(result?.blob);

  const width = widthInput ?? (natural ? String(natural.width) : '');
  const height = heightInput ?? (natural ? String(natural.height) : '');

  const ratio = natural ? natural.width / natural.height : null;
  const w = Number.parseInt(width, 10);
  const h = Number.parseInt(height, 10);
  const valid = w > 0 && h > 0 && w <= MAX_OUTPUT_DIMENSION && h <= MAX_OUTPUT_DIMENSION;
  const upscaling = !!natural && valid && (w > natural.width || h > natural.height);

  const add = (files: File[]) => {
    const { accepted, notice: problem } = partitionForMode(files.slice(0, 1), mode);
    setNotice(problem);
    if (!accepted[0]) return;
    job.reset();
    setFile(accepted[0]);
    setWidth(null);
    setHeight(null);
  };

  const clear = () => {
    job.reset();
    setFile(null);
    setNotice(null);
    setWidth(null);
    setHeight(null);
  };

  const onWidth = (value: string) => {
    setWidth(value);
    job.reset();
    const next = Number.parseInt(value, 10);
    if (locked && ratio && next > 0) setHeight(String(Math.max(1, Math.round(next / ratio))));
  };

  const onHeight = (value: string) => {
    setHeight(value);
    job.reset();
    const next = Number.parseInt(value, 10);
    if (locked && ratio && next > 0) setWidth(String(Math.max(1, Math.round(next * ratio))));
  };

  const applyPreset = (preset: (typeof PRESETS)[number]) => {
    job.reset();
    if (preset.width < 1 && natural) {
      setWidth(String(Math.round(natural.width * preset.width)));
      setHeight(String(Math.round(natural.height * preset.height)));
      return;
    }
    setWidth(String(preset.width));
    setHeight(String(preset.height));
    // A fixed preset defines its own shape.
    setLocked(false);
  };

  const run = () => {
    if (!file || !valid) return;
    capture('image_resize_started', { fit, width: w, height: h, processing: mode });
    void job.run(async () => {
      const blob =
        mode === 'browser'
          ? await processInBrowser(file, { level: 'lossless', width: w, height: h, fit })
          : await postImageForm(
              '/api/image/compress',
              () => {
                const form = new FormData();
                form.append('file', file);
                form.append('level', 'lossless');
                form.append('width', String(w));
                form.append('height', String(h));
                form.append('fit', fit);
                return form;
              },
              'Resize failed',
            );
      const size = await new Promise<{ width: number; height: number }>((resolve) => {
        const img = new Image();
        const url = URL.createObjectURL(blob);
        img.onload = () => {
          resolve({ width: img.naturalWidth, height: img.naturalHeight });
          URL.revokeObjectURL(url);
        };
        img.onerror = () => {
          resolve({ width: w, height: h });
          URL.revokeObjectURL(url);
        };
        img.src = url;
      });
      capture('image_resize_completed', { fit, width: w, height: h, size: blob.size });
      return { blob, ...size };
    });
  };

  const disabledReason = !file
    ? t.addFirst
    : !valid
      ? t.invalidSize(MAX_OUTPUT_DIMENSION)
      : null;

  const main = (
    <SingleImageWorkspace
      tool={tool}
      file={file}
      previewUrl={previewUrl}
      dimensions={natural}
      accept={acceptFor(mode)}
      hint={hintFor(mode)}
      notice={notice}
      onFiles={add}
      onClear={clear}
    >
      {previewUrl && (
        <div className={cn('grid gap-4', resultUrl && 'sm:grid-cols-2')}>
          <ImagePreview
            src={previewUrl}
            alt={t.original}
            label={t.original}
            caption={
              natural ? `${natural.width}×${natural.height} · ${formatBytes(file!.size)}` : null
            }
          />
          {resultUrl && result && (
            <ImagePreview
              src={resultUrl}
              alt={t.resized}
              label={t.resized}
              caption={`${result.width}×${result.height} · ${formatBytes(result.blob.size)}`}
            />
          )}
        </div>
      )}
    </SingleImageWorkspace>
  );

  const settings = (
    <Panel title={t.size}>
      <div className="space-y-5">
        <div className="grid grid-cols-3 gap-1.5">
          {PRESETS.map((preset) => (
            <button
              key={preset.key}
              type="button"
              disabled={!file}
              onClick={() => applyPreset(preset)}
              className="rounded-lg border border-border bg-card px-2 py-2 text-left transition-colors hover:border-primary-line hover:bg-primary-soft disabled:opacity-40"
            >
              <span className="block text-xs font-medium">{t.presets[preset.key]}</span>
              <span className="block font-mono text-[10px] text-muted-foreground">
                {preset.width < 1 ? '50%' : `${preset.width}×${preset.height}`}
              </span>
            </button>
          ))}
        </div>

        <div className="flex items-end gap-2">
          <label className="flex-1 space-y-1.5">
            <span className="text-[13px] font-medium">{t.width}</span>
            <Input
              type="number"
              inputMode="numeric"
              min={1}
              max={MAX_OUTPUT_DIMENSION}
              value={width}
              disabled={!file}
              className="font-mono"
              onChange={(event) => onWidth(event.target.value)}
            />
          </label>
          <button
            type="button"
            disabled={!file}
            aria-pressed={locked}
            aria-label={locked ? t.unlock : t.lock}
            title={locked ? t.locked : t.unlocked}
            onClick={() => setLocked((value) => !value)}
            className={cn(
              'mb-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg border transition-colors disabled:opacity-40',
              locked
                ? 'border-primary-line bg-primary-soft text-primary'
                : 'border-border bg-card text-muted-foreground',
            )}
          >
            {locked ? <Link2 className="size-4" /> : <Unlink2 className="size-4" />}
          </button>
          <label className="flex-1 space-y-1.5">
            <span className="text-[13px] font-medium">{t.height}</span>
            <Input
              type="number"
              inputMode="numeric"
              min={1}
              max={MAX_OUTPUT_DIMENSION}
              value={height}
              disabled={!file}
              className="font-mono"
              onChange={(event) => onHeight(event.target.value)}
            />
          </label>
        </div>

        {upscaling && (
          <p className="flex gap-2 rounded-lg bg-muted px-3 py-2 text-xs leading-5">
            <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-warning" />
            {t.upscaling}
          </p>
        )}

        <Field label={t.fit} hint={t.fitHint[fit]}>
          <Segmented
            label={t.fit}
            value={fit}
            disabled={!file}
            onChange={(next) => {
              setFit(next);
              job.reset();
            }}
            options={fits}
          />
        </Field>

        <ProcessingModeField
          mode={mode}
          onChange={(next) => {
            setMode(next);
            job.reset();
          }}
          disabled={job.state.status === 'running'}
        />
      </div>
    </Panel>
  );

  // Settings stay visible with the result: changing any of them clears it.
  const sidebar = (
    <>
      {settings}
      {result ? (
        <ResultPanel
          title={t.resizedTo(result.width, result.height)}
          onDownload={() =>
            downloadBlob(
              result.blob,
              `${stem(file!.name)}-${result.width}x${result.height}.${extensionFor(result.blob.type)}`,
            )
          }
          onStartOver={clear}
          startOverLabel={t.differentImage}
        >
          <p className="text-sm text-muted-foreground">
            {formatBytes(result.blob.size)} · {extensionFor(result.blob.type).toUpperCase()}
          </p>
        </ResultPanel>
      ) : (
        <ActionPanel
          label={valid ? t.resizeTo(w, h) : t.resizeImage}
          disabledReason={disabledReason}
          job={job.state}
          onRun={run}
        />
      )}
    </>
  );

  return <ToolLayout main={main} sidebar={sidebar} active={!!file} />;
}
