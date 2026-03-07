"use client";

import React, { useRef, useEffect } from "react";

type IDEPreviewProps = {
  /** HTML string to inject: can include script with code. */
  html: string;
  onConsoleMessage?: (args: unknown[]) => void;
  className?: string;
};

export function IDEPreview({
  html,
  onConsoleMessage,
  className = "",
}: IDEPreviewProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe?.contentWindow || !onConsoleMessage) return;

    const win = iframe.contentWindow as (Window & { console?: Console }) | null;
    const cons = win?.console;
    if (!cons) return;
    const originalLog = cons.log;
    cons.log = (...args: unknown[]) => {
      originalLog.apply(cons, args);
      onConsoleMessage(args);
    };
    const originalWarn = cons.warn;
    cons.warn = (...args: unknown[]) => {
      originalWarn.apply(cons, args);
      onConsoleMessage(args.map((a) => (typeof a === "string" ? `[warn] ${a}` : a)));
    };
    const originalError = cons.error;
    cons.error = (...args: unknown[]) => {
      originalError.apply(cons, args);
      onConsoleMessage(args.map((a) => (typeof a === "string" ? `[error] ${a}` : a)));
    };

    return () => {
      cons.log = originalLog;
      cons.warn = originalWarn;
      cons.error = originalError;
    };
  }, [onConsoleMessage]);

  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe?.contentDocument) return;
    iframe.contentDocument.open();
    iframe.contentDocument.write(html);
    iframe.contentDocument.close();
  }, [html]);

  return (
    <iframe
      ref={iframeRef}
      title="Preview"
      sandbox="allow-scripts"
      className={`w-full border-0 bg-white ${className}`}
      style={{ minHeight: 120 }}
    />
  );
}
