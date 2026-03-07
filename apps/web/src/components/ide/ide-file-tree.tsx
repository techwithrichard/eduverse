"use client";

import React from "react";

export type FileEntry = { path: string; name: string };

type IDEFileTreeProps = {
  files: FileEntry[];
  selectedPath: string | null;
  onSelect: (path: string) => void;
  onCreateFile?: () => void;
  className?: string;
};

export function IDEFileTree({
  files,
  selectedPath,
  onSelect,
  onCreateFile,
  className = "",
}: IDEFileTreeProps) {
  return (
    <div className={`flex flex-col overflow-hidden ${className}`}>
      <div className="flex items-center justify-between border-b border-border px-2 py-1.5">
        <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Project
        </span>
        {onCreateFile && (
          <button
            type="button"
            onClick={onCreateFile}
            className="rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
            title="Add file"
          >
            <span className="text-sm">+</span>
          </button>
        )}
      </div>
      <ul className="flex-1 list-none overflow-y-auto p-1">
        {files.map((f) => (
          <li key={f.path}>
            <button
              type="button"
              onClick={() => onSelect(f.path)}
              className={`w-full rounded px-2 py-1.5 text-left text-sm ${
                selectedPath === f.path
                  ? "bg-primary/15 text-primary"
                  : "text-foreground hover:bg-muted"
              }`}
            >
              <span className="mr-2 text-muted-foreground">📄</span>
              {f.name}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
