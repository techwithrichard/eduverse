"use client";

import React, { useRef, useEffect } from "react";

type IDEConsoleProps = {
  lines: string[];
  className?: string;
};

export function IDEConsole({ lines, className = "" }: IDEConsoleProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [lines]);

  return (
    <div
      className={`flex flex-col overflow-hidden rounded border border-border bg-slate-950 font-mono text-sm text-slate-200 ${className}`}
    >
      <div className="border-b border-border px-2 py-1 text-xs font-medium text-muted-foreground">
        Console
      </div>
      <div className="flex-1 overflow-y-auto p-2">
        {lines.length === 0 ? (
          <div className="text-muted-foreground">Run your code to see output here.</div>
        ) : (
          lines.map((line, i) => (
            <div key={i} className="whitespace-pre-wrap break-all">
              {line}
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
