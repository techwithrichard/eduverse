"use client";

import React from "react";
import type { SpriteState } from "./code-workspace";

type SpriteBackdropPanelProps = {
  sprite: SpriteState;
  onSpriteChange: (patch: Partial<SpriteState>) => void;
  backdropUrl: string | null;
  onBackdropChange: (url: string | null) => void;
  iframeRef: React.RefObject<HTMLIFrameElement | null>;
  visible: boolean;
};

export function SpriteBackdropPanel({
  sprite,
  onSpriteChange,
  backdropUrl,
  onBackdropChange,
  iframeRef,
  visible,
}: SpriteBackdropPanelProps) {
  const sendToStage = (msg: Record<string, unknown>) => {
    try {
      iframeRef.current?.contentWindow?.postMessage(msg, "*");
    } catch {
      // ignore
    }
  };

  const handleXChange = (v: number) => {
    onSpriteChange({ x: v });
    sendToStage({ type: "eduverse-set-sprite", x: v });
  };
  const handleYChange = (v: number) => {
    onSpriteChange({ y: v });
    sendToStage({ type: "eduverse-set-sprite", y: v });
  };
  const handleDirectionChange = (v: number) => {
    onSpriteChange({ direction: v });
    sendToStage({ type: "eduverse-set-sprite", direction: v });
  };
  const handleSizeChange = (v: number) => {
    onSpriteChange({ size: v });
    sendToStage({ type: "eduverse-set-sprite", size: v });
  };
  const handleVisibleChange = (v: boolean) => {
    onSpriteChange({ visible: v });
    sendToStage({ type: "eduverse-set-sprite", visible: v });
  };

  const handleBackdropSelect = (url: string | null) => {
    onBackdropChange(url);
    sendToStage({ type: "eduverse-set-backdrop", url: url ?? "" });
  };

  if (!visible) return null;

  const BACKDROP_OPTIONS: { value: string; label: string }[] = [
    { value: "", label: "White" },
    { value: "linear-gradient(180deg, #87CEEB 0%, #E0F6FF 100%)", label: "Blue sky" },
    { value: "linear-gradient(180deg, #2d5016 0%, #87CEEB 50%, #E0F6FF 100%)", label: "Grass & sky" },
  ];

  return (
    <div className="flex flex-col gap-3 border-t border-border bg-muted/30 p-3">
      <div className="flex flex-wrap items-start gap-4">
        {/* Sprite section */}
        <div className="min-w-[200px] rounded-lg border border-border bg-background p-3">
          <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Sprite
          </div>
          <input
            type="text"
            value={sprite.name}
            onChange={(e) => onSpriteChange({ name: e.target.value })}
            className="mb-2 w-full rounded border border-input bg-background px-2 py-1 text-sm"
            placeholder="Sprite name"
          />
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div>
              <label className="text-muted-foreground">x</label>
              <input
                type="number"
                value={sprite.x}
                onChange={(e) => handleXChange(Number(e.target.value) || 0)}
                className="ml-1 w-14 rounded border border-input bg-background px-1 py-0.5"
              />
            </div>
            <div>
              <label className="text-muted-foreground">y</label>
              <input
                type="number"
                value={sprite.y}
                onChange={(e) => handleYChange(Number(e.target.value) || 0)}
                className="ml-1 w-14 rounded border border-input bg-background px-1 py-0.5"
              />
            </div>
            <div>
              <label className="text-muted-foreground">Size</label>
              <input
                type="number"
                value={sprite.size}
                onChange={(e) => handleSizeChange(Math.max(5, Math.min(500, Number(e.target.value) || 100)))}
                className="ml-1 w-14 rounded border border-input bg-background px-1 py-0.5"
              />
            </div>
            <div>
              <label className="text-muted-foreground">Direction</label>
              <input
                type="number"
                value={sprite.direction}
                onChange={(e) => handleDirectionChange(Number(e.target.value) || 0)}
                className="ml-1 w-14 rounded border border-input bg-background px-1 py-0.5"
              />
            </div>
          </div>
          <div className="mt-2 flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleVisibleChange(!sprite.visible)}
              className="rounded p-1.5 text-muted-foreground hover:bg-muted"
              title={sprite.visible ? "Hide" : "Show"}
            >
              {sprite.visible ? "👁" : "👁‍🗨"}
            </button>
            <span className="text-xs text-muted-foreground">
              {sprite.visible ? "Show" : "Hide"}
            </span>
          </div>
          <div className="mt-2 flex items-center gap-1">
            <div className="h-10 w-10 rounded border border-border bg-gradient-to-br from-orange-300 to-orange-100" />
            <button
              type="button"
              className="rounded border border-primary bg-primary/10 px-2 py-1 text-xs text-primary hover:bg-primary/20"
            >
              + Add sprite
            </button>
          </div>
        </div>

        {/* Stage / Backdrop section */}
        <div className="min-w-[180px] rounded-lg border border-border bg-background p-3">
          <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Stage
          </div>
          <div className="mb-2 text-xs text-muted-foreground">Backdrops</div>
          <div className="mb-2 flex h-12 w-20 items-center justify-center rounded border border-border bg-white text-xs text-muted-foreground">
            {backdropUrl ? "🖼" : "—"}
          </div>
          <label className="block text-xs text-muted-foreground">Select background</label>
          <select
            value={backdropUrl ?? ""}
            onChange={(e) => handleBackdropSelect(e.target.value || null)}
            className="mt-1 w-full rounded border border-input bg-background px-2 py-1 text-sm"
          >
            {BACKDROP_OPTIONS.map((opt) => (
              <option key={opt.value || "none"} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
