import { useState } from "react";

import { PdfOutputPreview } from "@/features/pdf/components/output-preview";
import { PageThumbnail } from "@/features/pdf/components/page-thumbnail";
import { SingleDocumentWorkspace } from "@/features/pdf/components/single-document";
import {
  ActionPanel,
  Checkbox,
  ChoiceList,
  Message,
  ResultPanel,
  Segmented,
  SizeBar,
  ToolLayout,
} from "@/components/tool/tool-ui";
import { Input } from "@/components/ui/input";
import { useJob } from "@/hooks/use-job";
import { usePdfDocuments } from "@/features/pdf/hooks/use-pdf-documents";
import { downloadFile, type OutputFile } from "@/lib/download";
import { baseName, formatBytes } from "@/lib/format";
import { COMPRESS_PRESETS, type CompressLevel } from "@/features/pdf/lib/compress-presets";
import { compressFile, compressFileToTarget } from "@/features/pdf/lib/engine";
import type { CompressStats } from "@/features/pdf/lib/operations";
import { useUi } from "@/i18n/react";
import type { Ui } from "@/i18n/ui";
import { getTool } from "@/lib/tools";
import { cn } from "@/lib/utils";

const tool = getTool("pdf-compress");

type Mode = "quality" | "size";

const LEVEL_IDS: CompressLevel[] = ["light", "balanced", "strong"];

const MB = 1024 * 1024;
const SIZE_PRESETS = [1, 2, 5, 10];

/** Treat anything under 2% savings as "already optimized". */
const MEANINGFUL_SAVINGS = 0.02;

type CompressResult = OutputFile & {
  originalSize: number;
  stats: CompressStats;
  target?: { bytes: number; fits: boolean };
};

function defaultTargetMb(fileSize: number) {
  const below = SIZE_PRESETS.filter((mb) => mb * MB < fileSize);
  if (below.length) return below[below.length - 1];
  return Math.max(0.1, Math.round((fileSize / MB / 2) * 10) / 10);
}

function describeWork(stats: CompressStats, t: Ui["pdfCompress"]): string[] {
  const lines: string[] = [];
  const { jpeg, palette, lossless, bilevel } = stats.encodings;
  if (jpeg) lines.push(t.photos(jpeg));
  if (palette + lossless) lines.push(t.graphics(palette + lossless));
  if (bilevel) lines.push(t.scans(bilevel));
  if (stats.fontsSubset && stats.fontsEmbedded) lines.push(t.fonts);
  if (stats.streamsOptimized) lines.push(t.vectors);
  return lines;
}

export function CompressTool() {
  const { pdfCompress: t } = useUi();
  const documents = usePdfDocuments({ multiple: false });
  const job = useJob<CompressResult>('pdf_compress');
  const [mode, setMode] = useState<Mode>("quality");
  const [level, setLevel] = useState<CompressLevel>("balanced");
  const [grayscale, setGrayscale] = useState(false);
  const [targetMb, setTargetMb] = useState<number | null>(null);

  const doc = documents.documents[0];
  const ready = doc?.status === "ready";
  const target = targetMb ?? (doc ? defaultTargetMb(doc.file.size) : 2);
  const targetBytes = Math.round(target * MB);

  const documentsApi = {
    ...documents,
    add: (files: File[]) => {
      job.reset();
      setTargetMb(null);
      documents.add(files);
    },
    clear: () => {
      job.reset();
      setTargetMb(null);
      documents.clear();
    },
  };

  const run = () => {
    if (!doc) return;
    const file = { file: doc.file, password: doc.password };
    const name = `${baseName(doc.file.name)}-compressed.pdf`;
    void job.run(async (progress) => {
      if (mode === "size") {
        const result = await compressFileToTarget(file, targetBytes, grayscale, progress);
        return {
          name,
          bytes: result.bytes,
          stats: result.stats,
          originalSize: doc.file.size,
          target: { bytes: targetBytes, fits: result.fitsTarget },
        };
      }
      const result = await compressFile(file, { ...COMPRESS_PRESETS[level], grayscale }, progress);
      return { name, bytes: result.bytes, stats: result.stats, originalSize: doc.file.size };
    });
  };

  const disabledReason = !ready
    ? t.addPdf
    : mode === "size" && !(targetBytes > 0)
      ? t.enterTarget
      : mode === "size" && targetBytes >= doc.file.size
        ? t.alreadyUnder(formatBytes(targetBytes))
        : null;

  const main = (
    <SingleDocumentWorkspace documents={documentsApi} tool={tool}>
      {(readyDoc) => (
        <div className="grid gap-5 sm:grid-cols-[9rem_minmax(0,1fr)]">
          <div className="hidden self-start overflow-hidden rounded-lg border border-border bg-card shadow-sm sm:block">
            <PageThumbnail docId={readyDoc.id} pageIndex={0} />
          </div>
          <div className="space-y-4">
            <Segmented
              label={t.modeLabel}
              value={mode}
              onChange={(next) => {
                setMode(next);
                job.reset();
              }}
              options={[
                { value: "quality", label: t.byQuality },
                { value: "size", label: t.toSize },
              ]}
            />

            {mode === "quality" ? (
              <ChoiceList
                label={t.levelLabel}
                value={level}
                onChange={(next) => {
                  setLevel(next);
                  job.reset();
                }}
                options={LEVEL_IDS.map((id) => ({
                  value: id,
                  label: t.levels[id].label,
                  description: t.levels[id].description,
                  badge: id === "balanced" ? t.recommended : undefined,
                }))}
              />
            ) : (
              <div className="space-y-3 rounded-xl border border-border bg-card p-4">
                <label className="block space-y-1.5">
                  <span className="text-[13px] font-medium">{t.smallerThan}</span>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      inputMode="decimal"
                      min={0.1}
                      step={0.1}
                      className="w-28 font-mono"
                      value={target}
                      onChange={(event) => {
                        setTargetMb(Math.max(0, Number(event.target.value)));
                        job.reset();
                      }}
                    />
                    <span className="text-sm text-muted-foreground">MB</span>
                  </div>
                </label>
                <div className="flex flex-wrap gap-2">
                  {SIZE_PRESETS.map((mb) => (
                    <button
                      key={mb}
                      type="button"
                      onClick={() => {
                        setTargetMb(mb);
                        job.reset();
                      }}
                      className={cn(
                        "rounded-full border px-3 py-1 font-mono text-xs transition-colors",
                        target === mb
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card text-muted-foreground hover:border-border-strong hover:text-foreground"
                      )}
                    >
                      {mb} MB
                    </button>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  {t.keepsQuality(formatBytes(readyDoc.file.size))}
                </p>
              </div>
            )}

            <div className="rounded-xl border border-border bg-card p-4">
              <Checkbox
                checked={grayscale}
                onChange={(checked) => {
                  setGrayscale(checked);
                  job.reset();
                }}
                label={t.grayscale}
                description={t.grayscaleDescription}
              />
            </div>
            <p className="text-xs leading-5 text-muted-foreground">
              {t.explainer}
            </p>
          </div>
        </div>
      )}
    </SingleDocumentWorkspace>
  );

  const result = job.state.status === "done" ? job.state.result : null;
  const savings = result ? 1 - result.bytes.length / result.originalSize : 0;
  const worthwhile = savings >= MEANINGFUL_SAVINGS;

  const sidebar = result ? (
    <ResultPanel
      title={worthwhile ? t.smaller(Math.min(99, Math.round(savings * 100))) : t.alreadyOptimized}
      onDownload={worthwhile ? () => downloadFile(result) : undefined}
      onStartOver={documentsApi.clear}
    >
      {worthwhile ? (
        <>
          <div className="space-y-2 text-sm">
            <SizeBar label={t.before} bytes={result.originalSize} fraction={1} />
            <SizeBar label={t.after} bytes={result.bytes.length} fraction={1 - savings} highlight />
          </div>
          {result.target &&
            (result.target.fits ? (
              <Message tone="success">{t.fits(formatBytes(result.target.bytes))}</Message>
            ) : (
              <Message tone="info">
                {t.noFit(formatBytes(result.target.bytes))}
              </Message>
            ))}
          {describeWork(result.stats, t).length > 0 && (
            <ul className="space-y-1.5 border-t border-border pt-3 text-xs text-muted-foreground">
              {describeWork(result.stats, t).map((line) => (
                <li key={line} className="flex gap-2"><span className="text-primary">✓</span>{line}</li>
              ))}
            </ul>
          )}
        </>
      ) : (
        <Message tone="info">
          {t.compactNote}
          {mode === "quality" && level !== "strong" && t.tryStrong}
        </Message>
      )}
    </ResultPanel>
  ) : (
    <ActionPanel
      label={mode === "size" ? t.compressTo(formatBytes(targetBytes)) : t.compress}
      disabledReason={disabledReason}
      job={job.state}
      onRun={run}
    />
  );

  return <ToolLayout main={result && worthwhile ? <PdfOutputPreview files={[result]} onEdit={job.reset} /> : main} sidebar={sidebar} active={!!doc} />;
}

