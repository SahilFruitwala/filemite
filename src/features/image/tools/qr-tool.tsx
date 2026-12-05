import { useMemo, useState } from 'react';

import { ActionPanel, Field, Panel, Segmented, Slider, ToolLayout } from '@/components/tool/tool-ui';
import { Button } from '@/components/ui/button';
import { canvasToBlob, createCanvas } from '@/features/image/lib/canvas';
import { paintQr, qrMatrix, qrSvg, QR_ECC, type QrEcc } from '@/features/image/lib/qr';
import { useJob } from '@/hooks/use-job';
import { downloadBlob } from '@/lib/download';
import { getTool } from '@/lib/tools';

const tool = getTool('image-qr');

const AREA =
  'min-h-28 w-full resize-y rounded-lg border border-input bg-card px-3 py-2 text-sm shadow-xs outline-none placeholder:text-subtle focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/25';

export function QrTool() {
  const [text, setText] = useState('');
  const [ecc, setEcc] = useState<QrEcc>('M');
  const [module, setModule] = useState(12);
  const job = useJob<void>('image_qr');

  const matrix = useMemo(() => {
    const value = text.trim();
    if (!value) return null;
    try {
      return qrMatrix(value, ecc);
    } catch {
      return null;
    }
  }, [text, ecc]);

  const preview = useMemo(() => {
    if (!matrix) return null;
    const { canvas, context } = createCanvas(matrix.size * 4, matrix.size * 4);
    paintQr(context, matrix, 4);
    return canvas.toDataURL('image/png');
  }, [matrix]);

  const size = matrix ? matrix.size * module : 0;

  const savePng = () => {
    if (!matrix) return;
    void job.run(async () => {
      const { canvas, context } = createCanvas(size, size);
      paintQr(context, matrix, module);
      const blob = await canvasToBlob(canvas, 'image/png');
      downloadBlob(blob, 'qr-code.png');
    });
  };

  const saveSvg = () => {
    const value = text.trim();
    if (!value) return;
    const svg = qrSvg(value, ecc);
    downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), 'qr-code.svg');
  };

  const main = preview ? (
    <figure>
      <div className="flex items-center justify-center overflow-hidden rounded-xl border border-border bg-card p-6">
        <img src={preview} alt="QR code preview" className="max-h-[28rem] w-full max-w-md object-contain" />
      </div>
      <figcaption className="mt-2 text-center font-mono text-[11px] text-muted-foreground tabular">
        Saves as {size}×{size} px
      </figcaption>
    </figure>
  ) : (
    <div className="flex min-h-72 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border-strong bg-card px-6 py-16 text-center">
      <p className="font-display text-xl font-semibold">{tool.emptyTitle}</p>
      <p className="mt-2 max-w-sm text-sm text-muted-foreground">{tool.emptyDescription}</p>
    </div>
  );

  const sidebar = (
    <>
      <Panel title="Contents">
        <textarea
          className={AREA}
          value={text}
          maxLength={1200}
          onChange={(event) => {
            job.reset();
            setText(event.target.value);
          }}
          placeholder="https://example.com"
          aria-label="Text or URL to encode"
        />
      </Panel>
      <Panel title="Code">
        <div className="space-y-4">
          <Field label="Error correction" hint={QR_ECC.find((item) => item.value === ecc)?.hint}>
            <Segmented<QrEcc>
              label="Error correction"
              value={ecc}
              onChange={(value) => {
                job.reset();
                setEcc(value);
              }}
              options={QR_ECC.map(({ value, label }) => ({ value, label }))}
            />
          </Field>
          <Slider
            label="Module size"
            value={module}
            min={4}
            max={24}
            format={(value) => `${value} px`}
            onChange={(value) => {
              job.reset();
              setModule(value);
            }}
          />
        </div>
      </Panel>
      <ActionPanel
        label="Download PNG"
        disabledReason={!text.trim() ? 'Type something to encode.' : matrix ? null : 'This text is too long for a QR code.'}
        job={job.state}
        onRun={savePng}
      >
        <Button variant="outline" block disabled={!matrix} onClick={saveSvg}>
          Download SVG
        </Button>
      </ActionPanel>
      <p className="px-1 text-xs leading-5 text-muted-foreground">
        Built in your browser. Nothing is uploaded.
      </p>
    </>
  );

  return <ToolLayout main={main} sidebar={sidebar} active={!!text.trim()} />;
}
