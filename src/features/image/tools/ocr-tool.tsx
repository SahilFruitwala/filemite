import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

import { ActionPanel, Message, Panel, ToolLayout } from '@/components/tool/tool-ui';
import { Button } from '@/components/ui/button';
import { ImagePreview, SingleImageWorkspace } from '@/features/image/components/image-workspace';
import {
  BROWSER_IMAGE_HINT,
  BROWSER_IMAGE_TYPES,
  partitionImages,
  useObjectUrl,
} from '@/features/image/lib/files';
import { recognizeText } from '@/features/image/lib/ocr';
import { useDecodedImage } from '@/features/image/lib/use-decoded-image';
import { useJob } from '@/hooks/use-job';
import { getTool } from '@/lib/tools';

const tool = getTool('image-ocr');

const AREA =
  'min-h-40 w-full resize-y rounded-lg border border-input bg-card px-3 py-2 font-mono text-sm shadow-xs outline-none placeholder:text-subtle focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/25';

export function OcrTool() {
  const [file, setFile] = useState<File | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [copied, setCopied] = useState(false);
  const job = useJob<string>('image_ocr');

  const previewUrl = useObjectUrl(file);
  const { image, error, loading } = useDecodedImage(previewUrl);

  const add = (files: File[]) => {
    const { accepted, notice: problem } = partitionImages(files.slice(0, 1), 'browser');
    setNotice(problem);
    if (!accepted[0]) return;
    job.reset();
    setText('');
    setCopied(false);
    setFile(accepted[0]);
  };

  const extract = () => {
    if (!file) return;
    void job.run(async (progress) => {
      const result = await recognizeText(file, (value) => progress(Math.round(value * 100), 100));
      setText(result);
      return result;
    });
  };

  const copy = async () => {
    if (!text) return;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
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
        setText('');
      }}
    >
      {error && <Message tone="error">{error}</Message>}
      {loading && <p className="py-10 text-center text-sm text-muted-foreground">Opening image…</p>}
      {previewUrl && image && <ImagePreview src={previewUrl} alt="" label="Original" />}
    </SingleImageWorkspace>
  );

  const sidebar = (
    <>
      <ActionPanel
        label="Extract text"
        disabledReason={!file ? 'Add an image first.' : error}
        job={job.state}
        onRun={extract}
      />
      <Panel
        title="Text"
        action={
          <Button variant="ghost" size="xs" disabled={!text} onClick={() => void copy()}>
            {copied ? <Check /> : <Copy />}
            {copied ? 'Copied' : 'Copy'}
          </Button>
        }
      >
        <textarea
          className={AREA}
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="English text from the picture appears here."
          aria-label="Extracted text"
        />
        {job.state.status === 'done' && !text && (
          <p className="mt-2 text-xs text-muted-foreground">No English text was found in this picture.</p>
        )}
      </Panel>
      <p className="px-1 text-xs leading-5 text-muted-foreground">
        Reads English in your browser. The image is never uploaded.
      </p>
    </>
  );

  return <ToolLayout main={main} sidebar={sidebar} active={!!file} />;
}
