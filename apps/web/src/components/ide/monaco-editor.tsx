"use client";

import React, { useCallback } from "react";
import dynamic from "next/dynamic";

const MonacoEditor = dynamic(
  () => import("@monaco-editor/react").then((mod) => mod.default),
  { ssr: false }
);

type MonacoEditorIDEProps = {
  value: string;
  onChange: (value: string) => void;
  language?: string;
  filename?: string;
  className?: string;
  readOnly?: boolean;
};

export function MonacoEditorIDE({
  value,
  onChange,
  language = "javascript",
  filename,
  className = "",
  readOnly = false,
}: MonacoEditorIDEProps) {
  const lang = filename?.endsWith(".html")
    ? "html"
    : filename?.endsWith(".css")
      ? "css"
      : language;

  const handleChange = useCallback(
    (v: string | undefined) => {
      onChange(v ?? "");
    },
    [onChange]
  );

  return (
    <div className={className}>
      <MonacoEditor
        height="100%"
        language={lang}
        value={value}
        onChange={handleChange}
        theme="vs-dark"
        options={{
          readOnly,
          minimap: { enabled: true },
          fontSize: 14,
          lineNumbers: "on",
          scrollBeyondLastLine: false,
          wordWrap: "on",
          padding: { top: 12 },
          suggest: { showWords: true },
        }}
        loading={
          <div className="flex h-64 items-center justify-center text-muted-foreground">
            Loading editor…
          </div>
        }
      />
    </div>
  );
}
