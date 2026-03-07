"use client";

import React, { useState, useRef, useCallback, useMemo } from "react";
import Link from "next/link";
import { Group, Panel, Separator } from "react-resizable-panels";
import { BlocklyWorkspace, type BlocklyWorkspaceRef } from "./blockly-workspace";
import { MonacoEditorIDE } from "./monaco-editor";
import { IDEFileTree } from "./ide-file-tree";
import { IDEPreview } from "./ide-preview";
import { IDEConsole } from "./ide-console";
import { Button } from "@eduverse/ui";

export type LearnerLevel = "blocks" | "blocks-and-code" | "text" | "full-ide";

export type ProjectContent = {
  files?: Record<string, string>;
  blocklyXml?: string;
  versions?: { at: string; snapshot: ProjectContent }[];
};

const VISIBILITY_OPTIONS: { value: string; label: string; description: string }[] = [
  { value: "PRIVATE", label: "Private", description: "Only you can see this project." },
  { value: "CLASS", label: "Class", description: "Your class and teachers can see it." },
  { value: "SCHOOL", label: "School", description: "Everyone in your school can see it." },
  { value: "PUBLIC", label: "Public", description: "Anyone can see it. Get parent permission first." },
];

type CodeWorkspaceProps = {
  projectId: string;
  title: string;
  initialContent: ProjectContent;
  initialVisibility: string;
  learnerLevel: LearnerLevel;
  onSave?: (content: ProjectContent, visibility: string) => Promise<void>;
};

function buildPreviewHtml(code: string): string {
  const escaped = code.replace(/<\/script/gi, "<\\/script");
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>Preview</title></head>
<body>
<script>
try {
${escaped}
} catch (e) {
  console.error(e.message || e);
}
<\/script>
</body>
</html>`;
}

export function CodeWorkspace({
  projectId,
  title,
  initialContent,
  initialVisibility,
  learnerLevel,
  onSave,
}: CodeWorkspaceProps) {
  const [content, setContent] = useState<ProjectContent>(() => ({
    ...initialContent,
    files: {
      "main.js": "// Welcome!\nconsole.log('Hello, coder!');\n",
      ...initialContent?.files,
    },
  }));
  const [blocklyXml, setBlocklyXml] = useState<string>(initialContent?.blocklyXml ?? "");
  const [codeFromBlocks, setCodeFromBlocks] = useState<string>("");
  const [visibility, setVisibility] = useState(initialVisibility);
  const [selectedPath, setSelectedPath] = useState<string>("main.js");
  const [consoleLines, setConsoleLines] = useState<string[]>([]);
  const [previewHtml, setPreviewHtml] = useState<string>("");
  const [editorMode, setEditorMode] = useState<"blocks" | "text">(
    learnerLevel === "blocks" ? "blocks" : "text"
  );
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const blocklyRef = useRef<BlocklyWorkspaceRef | null>(null);

  const files = useMemo((): { path: string; name: string }[] => {
    const f = content?.files ?? {};
    return Object.keys(f).map((path) => ({ path, name: path.split("/").pop() ?? path }));
  }, [content?.files]);

  const currentCode = content?.files?.[selectedPath] ?? "";
  const setCurrentCode = useCallback(
    (value: string) => {
      setContent((prev) => ({
        ...prev,
        files: { ...prev?.files, [selectedPath]: value },
      }));
      setDirty(true);
    },
    [selectedPath]
  );

  const codeForPreview = editorMode === "blocks" ? codeFromBlocks : currentCode;
  const runPreview = useCallback(() => {
    setPreviewHtml(buildPreviewHtml(codeForPreview));
  }, [codeForPreview]);

  const handleConsoleMessage = useCallback((args: unknown[]) => {
    setConsoleLines((prev) => [
      ...prev,
      args.map((a) => (typeof a === "object" ? JSON.stringify(a) : String(a))).join(" "),
    ]);
  }, []);

  const handleSave = useCallback(async () => {
    if (!onSave) return;
    setSaving(true);
    try {
      const xml = blocklyRef.current?.getXml?.() ?? blocklyXml;
      const filesToSave = { ...content?.files };
      if (editorMode === "blocks" && blocklyRef.current?.getCode) {
        filesToSave["main.js"] = blocklyRef.current.getCode();
      }
      await onSave(
        { ...content, files: filesToSave, blocklyXml: xml },
        visibility
      );
      setDirty(false);
    } finally {
      setSaving(false);
    }
  }, [onSave, content, visibility, editorMode, blocklyXml]);

  const showBlocks = learnerLevel !== "text" && learnerLevel !== "full-ide";
  const showSeeCode = learnerLevel === "blocks-and-code" && editorMode === "blocks";
  const showVisualHelp = learnerLevel === "text" || learnerLevel === "full-ide";

  return (
    <div className="flex h-screen flex-col bg-background text-foreground">
      {/* Toolbar */}
      <header className="flex shrink-0 items-center gap-2 border-b border-border bg-muted/30 px-3 py-2">
        <Link
          href="/learn"
          className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
          title="My Projects"
        >
          ←
        </Link>
        <span className="font-semibold text-foreground">{title}</span>
        <div className="flex-1" />
        {showBlocks && (
          <>
            <Button
              size="sm"
              variant={editorMode === "blocks" ? "default" : "outline"}
              onClick={() => setEditorMode("blocks")}
            >
              Blocks
            </Button>
            <Button
              size="sm"
              variant={editorMode === "text" ? "default" : "outline"}
              onClick={() => setEditorMode("text")}
            >
              {learnerLevel === "blocks-and-code" ? "See Code" : "Code"}
            </Button>
          </>
        )}
        <Button size="sm" variant="outline" onClick={runPreview}>
          Run ▶
        </Button>
        {onSave && (
          <Button size="sm" onClick={handleSave} disabled={saving || !dirty}>
            {saving ? "Saving…" : "Save"}
          </Button>
        )}
        <select
          value={visibility}
          onChange={(e) => {
            setVisibility(e.target.value);
            setDirty(true);
          }}
          className="rounded border border-input bg-background px-2 py-1 text-sm"
          title={VISIBILITY_OPTIONS.find((o) => o.value === visibility)?.description ?? "Who can see this project"}
        >
          {VISIBILITY_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </header>

      {/* Resizable panels */}
      <div className="flex-1 overflow-hidden">
        <Group id="code-workspace-main" orientation="horizontal" style={{ height: "100%" }}>
          {learnerLevel !== "blocks" && (
            <>
              <Panel id="files" defaultSize={14} minSize={10} maxSize={24}>
                <div className="flex h-full flex-col border-r border-border bg-muted/20">
                  <IDEFileTree
                    files={files}
                    selectedPath={selectedPath}
                    onSelect={setSelectedPath}
                  />
                </div>
              </Panel>
              <Separator id="files-sep" className="w-1 bg-border hover:bg-primary/30" />
            </>
          )}

          <Panel id="editor" defaultSize={learnerLevel === "blocks" ? 60 : 50} minSize={30}>
            <div className="flex h-full flex-col">
              {editorMode === "blocks" ? (
                <div className="flex-1 overflow-hidden p-2">
                  <BlocklyWorkspace
                    initialXml={blocklyXml}
                    onCodeChange={setCodeFromBlocks}
                    onXmlChange={setBlocklyXml}
                    workspaceRef={blocklyRef}
                    className="h-full w-full rounded border border-border"
                  />
                </div>
              ) : (
                <div className="h-full min-h-0">
                  <MonacoEditorIDE
                    value={currentCode}
                    onChange={setCurrentCode}
                    filename={selectedPath}
                    className="h-full"
                  />
                </div>
              )}
            </div>
          </Panel>

          <Separator id="editor-sep" className="w-1 bg-border hover:bg-primary/30" />

          <Panel id="preview" defaultSize={30} minSize={20} maxSize={50}>
            <Group id="code-workspace-right" orientation="vertical" style={{ height: "100%" }}>
              <Panel id="preview-frame" defaultSize={55} minSize={20}>
                <div className="flex h-full flex-col border-b border-border">
                  <div className="border-b border-border px-2 py-1 text-xs font-medium text-muted-foreground">
                    Preview
                  </div>
                  <div className="flex-1 overflow-hidden">
                    <IDEPreview
                      html={previewHtml || "<p class='p-4 text-gray-500'>Click Run to see output.</p>"}
                      onConsoleMessage={handleConsoleMessage}
                      className="h-full w-full"
                    />
                  </div>
                </div>
              </Panel>
              <Separator id="console-sep" className="h-1 bg-border hover:bg-primary/30" />
              <Panel id="console" defaultSize={45} minSize={15}>
                <IDEConsole lines={consoleLines} className="h-full" />
              </Panel>
            </Group>
          </Panel>
        </Group>
      </div>
    </div>
  );
}
