"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import type { QaBug } from "../qaContract";
import { QA_NO_CAPTURES, qaBugCaptureCaption, qaEnlargeCaptureLabel } from "../qaCopy";
import { QA_IMAGE_FAILURE_LABEL, QA_IMAGE_ROUTE, QA_IMAGE_UNAVAILABLE } from "../qaImageSource";
import { QaCaptureDialog, type OpenedCapture } from "./QaCaptureDialog";

type Capture = QaBug["images"][number];
type ThumbnailProps = { capture: Capture; caption: string; onOpen: (opened: OpenedCapture, button: HTMLButtonElement) => void };

const THUMB_WIDTH = 320;
const THUMB_HEIGHT = 200;

function Thumbnail({ capture, caption, onOpen }: ThumbnailProps) {
  if (capture.failure) return <span className="text-sm text-ink-2">{caption} · {QA_IMAGE_UNAVAILABLE}: {QA_IMAGE_FAILURE_LABEL[capture.failure]}</span>;
  if (!capture.imageId) return <span className="text-sm text-ink-2">{caption}</span>;
  const src = `${QA_IMAGE_ROUTE}/${encodeURIComponent(capture.imageId)}`;
  return (
    <button type="button" aria-label={qaEnlargeCaptureLabel(caption)} onClick={(event) => onOpen({ src, caption }, event.currentTarget)} className="block space-y-1 rounded-md text-left focus-visible:outline-2 focus-visible:outline-project">
      <Image src={src} alt="" width={THUMB_WIDTH} height={THUMB_HEIGHT} unoptimized loading="lazy" className="block h-auto max-h-40 w-auto max-w-[min(16rem,100%)] rounded-md border border-line bg-surface object-contain" />
      <span className="block text-xs text-ink-2">{caption}</span>
    </button>
  );
}

export function QaCaptureGallery({ title, images }: { title: string; images: Capture[] }) {
  const [opened, setOpened] = useState<OpenedCapture | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  if (images.length === 0) return <p className="text-sm text-ink-2">{QA_NO_CAPTURES}</p>;
  const open = (capture: OpenedCapture, button: HTMLButtonElement) => {
    trigger.current = button;
    setOpened(capture);
  };
  return (
    <>
      <ul className="flex flex-wrap items-start gap-3">
        {images.map((capture, index) => <li key={capture.sourcePath}><Thumbnail capture={capture} caption={capture.alt.trim() || qaBugCaptureCaption(index + 1)} onOpen={open} /></li>)}
      </ul>
      {opened ? <QaCaptureDialog title={title} capture={opened} trigger={trigger} onClose={() => setOpened(null)} /> : null}
    </>
  );
}
