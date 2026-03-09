"use client";

import React, { useState, useRef, useCallback, useMemo } from "react";
import Link from "next/link";
import { Group, Panel, Separator } from "react-resizable-panels";
import { BlocklyWorkspace, type BlocklyWorkspaceRef } from "./blockly-workspace";
import { MonacoEditorIDE } from "./monaco-editor";
import { IDEFileTree } from "./ide-file-tree";
import { IDEPreview } from "./ide-preview";
import { IDEConsole } from "./ide-console";
import { SpriteBackdropPanel } from "./sprite-backdrop-panel";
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
  backHref?: string;
};

export type SpriteState = { x: number; y: number; direction: number; size: number; visible: boolean; name: string };
export type StageOptions = { sprite: SpriteState; backdropUrl: string | null };

const CONSOLE_MESSAGE_TYPE = "eduverse-ide-console";
const STAGE_SET_SPRITE = "eduverse-set-sprite";
const STAGE_SET_BACKDROP = "eduverse-set-backdrop";


const DEFAULT_SPRITE: SpriteState = { x: 0, y: 0, direction: 90, size: 100, visible: true, name: "Sprite1" };
const DEFAULT_STAGE_HTML = buildPreviewHtml("", { sprite: DEFAULT_SPRITE, backdropUrl: null });

function buildPreviewHtml(code: string, options?: StageOptions): string {
  const escaped = code.replace(/<\/script/gi, "<\\/script");
  const sprite = options?.sprite ?? { x: 0, y: 0, direction: 90, size: 100, visible: true, name: "Sprite1" };
  const backdropUrl = options?.backdropUrl ?? "";

  const consoleOverride = `
(function() {
  var send = function(method, args) {
    try {
      window.parent.postMessage({ type: "${CONSOLE_MESSAGE_TYPE}", method: method, args: args }, "*");
    } catch (e) {}
  };
  var orig = { log: console.log, warn: console.warn, error: console.error };
  console.log = function() { orig.log.apply(console, arguments); send("log", [].slice.call(arguments)); };
  console.warn = function() { orig.warn.apply(console, arguments); send("warn", [].slice.call(arguments)); };
  console.error = function() { orig.error.apply(console, arguments); send("error", [].slice.call(arguments)); };
})();
`;

  const stageCenterX = 240;
  const stageCenterY = 180;
  const updateVisual = `
  _updateVisual: function() {
    var el = document.getElementById('stage-sprite');
    if (!el) return;
    el.style.transform = 'translate(' + (${stageCenterX} + this.x) + 'px,' + (${stageCenterY} - this.y) + 'px) rotate(' + this.direction + 'deg)';
    el.style.width = (this.size || 100) + 'px';
    el.style.height = (this.size || 100) + 'px';
    el.style.visibility = this.visible !== false ? 'visible' : 'hidden';
  },
`;

  const spriteStub = `
var __sprite = {
  x: ${sprite.x}, y: ${sprite.y}, direction: ${sprite.direction}, size: ${sprite.size}, visible: ${sprite.visible},
  move: function(n) { var r = this.direction * Math.PI / 180; this.x += n * Math.cos(r); this.y += n * Math.sin(r); this._updateVisual(); },
  turn: function(d) { this.direction = (this.direction + d + 360) % 360; this._updateVisual(); },
  goToRandom: function() { this.x = (Math.random() - 0.5) * 400; this.y = (Math.random() - 0.5) * 400; this._updateVisual(); },
  goToXY: function(x, y) { this.x = x; this.y = y; this._updateVisual(); },
  glide: function(secs, x, y) { this.x = x; this.y = y; this._updateVisual(); },
  pointInDirection: function(d) { this.direction = d; this._updateVisual(); },
  pointTowards: function(t) { },
  changeXBy: function(dx) { this.x += dx; this._updateVisual(); },
  changeYBy: function(dy) { this.y += dy; this._updateVisual(); },
  setX: function(x) { this.x = x; this._updateVisual(); },
  setY: function(y) { this.y = y; this._updateVisual(); },
  ifOnEdgeBounce: function() { if (this.x > 200) this.x = 200; if (this.x < -200) this.x = -200; if (this.y > 200) this.y = 200; if (this.y < -200) this.y = -200; this._updateVisual(); },
  setRotationStyle: function(s) { }
  ${updateVisual}
};
__sprite._updateVisual();
`;

  const messageListener = `
window.addEventListener('message', function(e) {
  if (e.data && e.data.type === '${STAGE_SET_SPRITE}' && typeof __sprite !== 'undefined') {
    if (e.data.x != null) __sprite.x = e.data.x;
    if (e.data.y != null) __sprite.y = e.data.y;
    if (e.data.direction != null) __sprite.direction = e.data.direction;
    if (e.data.size != null) __sprite.size = e.data.size;
    if (e.data.visible != null) __sprite.visible = e.data.visible;
    __sprite._updateVisual();
  }
  if (e.data && e.data.type === '${STAGE_SET_BACKDROP}') {
    var stage = document.getElementById('stage-container');
    if (stage) {
      var u = e.data.url;
      stage.style.backgroundImage = !u ? 'none' : (u.indexOf('linear-gradient') === 0 || u.indexOf('url(') === 0 ? u : 'url(' + u + ')');
    }
  }
});
`;

  const isGradient = backdropUrl && backdropUrl.indexOf("linear-gradient") === 0;
  const stageStyle = !backdropUrl
    ? "background: #fff;"
    : isGradient
      ? `background: #fff; background-image: ${backdropUrl.replace(/</g, "\\u003c")}; background-size: cover;`
      : `background: #fff center/cover url('${backdropUrl.replace(/'/g, "\\'")}');`;
  const stageHtml = options
    ? `
<div id="stage-container" style="width:480px;height:360px;position:relative;margin:0 auto;overflow:hidden;${stageStyle}">
  <div id="stage-sprite" style="position:absolute;left:0;top:0;width:${sprite.size}px;height:${sprite.size}px;transform-origin:center;pointer-events:none;background:linear-gradient(135deg,#ff9a56 0%,#ffb380 50%,#fff 100%);border-radius:50%;border:3px solid #e07d3a;box-sizing:border-box;"></div>
</div>
`
    : "";

  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>Stage</title></head>
<body style="margin:0;background:#e0e0e0;min-height:100vh;display:flex;align-items:center;justify-content:center;">
${stageHtml}
<script>${consoleOverride}<\/script>
<script>${spriteStub}<\/script>
<script>${messageListener}<\/script>
<script>
try {
${escaped}
} catch (e) {
  console.error(e.message || e);
}
if (typeof __sprite !== 'undefined' && __sprite._updateVisual) __sprite._updateVisual();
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
  backHref = "/learn",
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
  const [spriteState, setSpriteState] = useState<SpriteState>(() => ({
    x: 0,
    y: 0,
    direction: 90,
    size: 100,
    visible: true,
    name: "Sprite1",
  }));
  const [backdropUrl, setBackdropUrl] = useState<string | null>(null);
  const blocklyRef = useRef<BlocklyWorkspaceRef | null>(null);
  const previewIframeRef = useRef<HTMLIFrameElement>(null);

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
    setPreviewHtml(
      buildPreviewHtml(codeForPreview, {
        sprite: spriteState,
        backdropUrl,
      })
    );
  }, [codeForPreview, spriteState, backdropUrl]);

  const stopPreview = useCallback(() => {
    setPreviewHtml("");
    setConsoleLines([]);
  }, []);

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
          href={backHref}
          className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
          title={backHref === "/learn" ? "My Projects" : "Back to project"}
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
        {editorMode === "blocks" ? (
          <>
            <button
              type="button"
              onClick={runPreview}
              className="flex items-center gap-1.5 rounded bg-green-600 px-2 py-1.5 text-white shadow hover:bg-green-700"
              title="Run (green flag)"
            >
              <span className="text-lg">▶</span>
              <span className="text-sm">Run</span>
            </button>
            <button
              type="button"
              onClick={stopPreview}
              className="flex items-center gap-1.5 rounded bg-red-600 px-2 py-1.5 text-white shadow hover:bg-red-700"
              title="Stop"
            >
              <span className="text-sm">■</span>
              <span className="text-sm">Stop</span>
            </button>
          </>
        ) : (
          <Button size="sm" variant="outline" onClick={runPreview}>
            Run ▶
          </Button>
        )}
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
                <div className="flex h-full flex-col overflow-hidden">
                  <div className="flex shrink-0 border-b border-border bg-muted/40">
                    <div className="flex gap-0">
                      <div className="border-b-2 border-primary bg-background px-4 py-2 text-sm font-medium text-primary">
                        Code
                      </div>
                    </div>
                  </div>
                  <div className="flex-1 overflow-hidden bg-[linear-gradient(to_right,#e5e5e5_1px,transparent_1px),linear-gradient(to_bottom,#e5e5e5_1px,transparent_1px)] bg-[size:20px_20px] dark:bg-[linear-gradient(to_right,#27272a_1px,transparent_1px),linear-gradient(to_bottom,#27272a_1px,transparent_1px)]">
                    <BlocklyWorkspace
                      initialXml={blocklyXml}
                      onCodeChange={setCodeFromBlocks}
                      onXmlChange={setBlocklyXml}
                      workspaceRef={blocklyRef}
                      className="h-full w-full"
                    />
                  </div>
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
                  <div className="flex shrink-0 items-center justify-between border-b border-border bg-muted/40 px-2 py-1.5">
                    <span className="text-xs font-medium text-muted-foreground">
                      {editorMode === "blocks" ? "Stage" : "Preview"}
                    </span>
                    {editorMode === "blocks" && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={runPreview}
                          className="rounded bg-green-600 p-1 text-white hover:bg-green-700"
                          title="Run"
                        >
                          <span className="text-xs">▶</span>
                        </button>
                        <button
                          type="button"
                          onClick={stopPreview}
                          className="rounded bg-red-600 p-1 text-white hover:bg-red-700"
                          title="Stop"
                        >
                          <span className="text-xs">■</span>
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-h-0 overflow-hidden">
                    <IDEPreview
                      html={previewHtml || (editorMode === "blocks" ? DEFAULT_STAGE_HTML : "<p class='p-4 text-gray-500'>Click Run to see output.</p>")}
                      onConsoleMessage={handleConsoleMessage}
                      className="h-full w-full"
                      iframeRef={previewIframeRef}
                    />
                  </div>
                  {editorMode === "blocks" && (
                    <SpriteBackdropPanel
                      sprite={spriteState}
                      onSpriteChange={(patch) => setSpriteState((s) => ({ ...s, ...patch }))}
                      backdropUrl={backdropUrl}
                      onBackdropChange={setBackdropUrl}
                      iframeRef={previewIframeRef}
                      visible={true}
                    />
                  )}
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
