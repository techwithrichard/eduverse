"use client";

import React, { useRef, useEffect } from "react";

const CONSOLE_MESSAGE_TYPE = "eduverse-ide-console";

type IDEPreviewProps = {
  /** HTML string to inject: can include script with code. */
  html: string;
  onConsoleMessage?: (args: unknown[]) => void;
  className?: string;
  /** Optional ref to the iframe (e.g. for postMessage from sprite/backdrop panel). */
  iframeRef?: React.RefObject<HTMLIFrameElement | null>;
};

export function IDEPreview({
  html,
  onConsoleMessage,
  className = "",
  iframeRef: externalRef,
}: IDEPreviewProps) {
  const internalRef = useRef<HTMLIFrameElement>(null);
  const iframeRef = externalRef ?? internalRef;
  const onMessageRef = useRef(onConsoleMessage);
  onMessageRef.current = onConsoleMessage;

  useEffect(() => {
    if (!onConsoleMessage) return;
    const handler = (event: MessageEvent) => {
      if (event?.data?.type !== CONSOLE_MESSAGE_TYPE || !event.data.args) return;
      const args = event.data.args as unknown[];
      const method = (event.data.method as string) || "log";
      const prefix = method === "warn" ? "[warn] " : method === "error" ? "[error] " : "";
      onMessageRef.current?.(
        prefix ? args.map((a) => (typeof a === "string" ? prefix + a : a)) : args
      );
    };
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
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
