import { useState } from 'react';
import { FileCode2 } from 'lucide-react';

import { FileDrop } from '@/components/tool/file-drop';
import { ActionPanel, Message, Panel, ResultPanel, ToolLayout } from '@/components/tool/tool-ui';
import { formatBytes } from '@/lib/format';
import { optimizeSvg, svgProblem } from '@/features/image/lib/svg';
import { stem, useObjectUrl } from '@/features/image/lib/files';
import { useJob } from '@/hooks/use-job';
import { downloadBlob } from '@/lib/download';
import { MAX_BROWSER_IMAGE_BYTES } from '@/lib/limits';
import { getTool } from '@/lib/tools';

const tool = getTool('image-svg');

type Result = { output: string; original: number; optimized: number; name: string };

export function SvgTool() {
  const [file, setFile] = useState<File | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const job = useJob<Result>('image_svg');
  const previewUrl = useObjectUrl(file);

  const add = (files: File[]) => {
    const next = files[0];
    const problem = next ? svgProblem(next) : 'Choose an SVG file.';
    const tooBig = next && next.size > MAX_BROWSER_IMAGE_BYTES ? `“${next.name}” is over ${formatBytes(MAX_BROWSER_IMAGE_BYTES)}.` : null;
    setNotice(problem ?? tooBig);
    if (problem || tooBig || !next) return;
    job.reset();
    setResult(null);
    setFile(next);
  };

  const run = () => {
    if (!file) return;
    void job.run(async () => {
      const input = await file.text();
      const optimized = optimizeSvg(input);
      const next = { ...optimized, name: `${stem(file.name)}.svg` };
      setResult(next);
      return next;
    });
  };

  const main = !file ? (
    <div className="space-y-3">
      <FileDrop
        accept="image/svg+xml,.svg"
        multiple={false}
        onFiles={add}
        title={tool.emptyTitle}
        description={tool.emptyDescription}
        buttonLabel="Choose SVG"
        hint="SVG · text files only"
        icon={FileCode2}
      />
      {notice && <Message tone="error">{notice}</Message>}
    </div>
  ) : (
    <div className="space-y-4">
      {notice && <Message tone="error">{notice}</Message>}
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        {previewUrl && (
          <div className="bg-checker flex max-h-[28rem] items-center justify-center p-6">
            <img src={previewUrl} alt="" className="max-h-[24rem] max-w-full object-contain" />
          </div>
        )}
        <p className="border-t border-border px-4 py-3 font-mono text-[12px] text-muted-foreground tabular">
          {file.name} · {formatBytes(file.size)}
        </p>
      </div>
    </div>
  );

  const saved = result && job.state.status === 'done';
  const sidebar = saved ? (
    <ResultPanel
      title="SVG optimized"
      downloadLabel="Download SVG"
      onDownload={() => downloadBlob(new Blob([result.output], { type: 'image/svg+xml' }), result.name)}
      onStartOver={() => {
        job.reset();
        setFile(null);
        setResult(null);
        setNotice(null);
      }}
    >
      <p className="font-mono text-sm tabular">
        {formatBytes(result.original)} → {formatBytes(result.optimized)}
      </p>
    </ResultPanel>
  ) : (
    <>
      <Panel title="Optimize">
        <p className="text-sm leading-6 text-muted-foreground">
          Comments, editor metadata and extra whitespace are stripped. The picture itself is not
          redrawn.
        </p>
      </Panel>
      <ActionPanel
        label="Optimize SVG"
        disabledReason={!file ? 'Add an SVG first.' : null}
        job={job.state}
        onRun={run}
      />
      <p className="px-1 text-xs leading-5 text-muted-foreground">
        Runs in your browser. Files with script are refused.
      </p>
    </>
  );

  return <ToolLayout main={main} sidebar={sidebar} active={!!file} />;
}
