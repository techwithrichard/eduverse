"use client";

import React, { useRef, useEffect, useCallback } from "react";
import { BLOCKLY_TOOLBOX } from "./toolbox";
import { registerMotionBlocks } from "./motion-blocks";

// Blockly loads client-side only. Main bundle + blocks + JS generator.
let Blockly: typeof import("blockly") | null = null;
let javascriptGenerator: { workspaceToCode: (workspace?: unknown) => string } | null = null;

async function loadBlockly() {
  if (Blockly) return;
  const [b, blocks, js] = await Promise.all([
    import("blockly"),
    import("blockly/blocks"),
    import("blockly/javascript"),
  ]);
  Blockly = b;
  void blocks; // register default blocks
  const gen = (js.javascriptGenerator ?? js.default) as typeof javascriptGenerator;
  javascriptGenerator = gen;
  if (gen && typeof (gen as Record<string, unknown>).forBlock === "object") // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Blockly JS generator has forBlock at runtime
  registerMotionBlocks(Blockly, gen as any);
}

export type BlocklyWorkspaceRef = {
  getCode: () => string;
  setCode: (code: string) => void;
  getXml: () => string;
  setXml: (xml: string) => void;
};

type BlocklyWorkspaceProps = {
  initialXml?: string;
  initialCode?: string;
  onCodeChange?: (code: string) => void;
  onXmlChange?: (xml: string) => void;
  workspaceRef?: React.MutableRefObject<BlocklyWorkspaceRef | null>;
  className?: string;
};

export function BlocklyWorkspace({
  initialXml,
  initialCode,
  onCodeChange,
  onXmlChange,
  workspaceRef,
  className = "",
}: BlocklyWorkspaceProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const workspaceInstance = useRef<unknown>(null);
  const loaded = useRef(false);

  const getCode = useCallback(() => {
    if (!workspaceInstance.current || !javascriptGenerator) return "";
    return javascriptGenerator.workspaceToCode(workspaceInstance.current);
  }, []);

  const setCode = useCallback((_code: string) => {
    // Setting code back into Blockly would require a code→blocks parser; we only support blocks→code.
    // Caller can use setXml if they have stored XML.
  }, []);

  const getXml = useCallback(() => {
    if (!workspaceInstance.current || !Blockly) return "";
    const xml = Blockly.Xml.workspaceToDom(workspaceInstance.current as Parameters<typeof Blockly.Xml.workspaceToDom>[0]);
    return Blockly.Xml.domToText(xml);
  }, []);

  const setXml = useCallback((xml: string) => {
    if (!workspaceInstance.current || !Blockly || !xml.trim()) return;
    try {
      const dom = Blockly.utils.xml.textToDom(xml);
      Blockly.Xml.domToWorkspace(dom, workspaceInstance.current as Parameters<typeof Blockly.Xml.domToWorkspace>[1]);
    } catch {
      // ignore parse errors
    }
  }, []);

  useEffect(() => {
    if (workspaceRef) {
      workspaceRef.current = {
        getCode,
        setCode,
        getXml,
        setXml,
      };
      return () => {
        workspaceRef.current = null;
      };
    }
  }, [workspaceRef, getCode, setCode, getXml, setXml]);

  const disposeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadBlockly().then(() => {
      if (cancelled || !containerRef.current || !Blockly) return;
      if (loaded.current) return;
      loaded.current = true;
      const B = Blockly;

      const workspace = B.inject(containerRef.current, {
        toolbox: BLOCKLY_TOOLBOX,
        grid: { spacing: 20, length: 3, colour: "#ccc", snap: true },
        zoom: { controls: true, wheel: true, startScale: 1, maxScale: 3, minScale: 0.3 },
        trashcan: true,
        move: { scrollbars: true, drag: true, wheel: true },
      });
      workspaceInstance.current = workspace;

      if (initialXml?.trim()) {
        try {
          const dom = B.utils.xml.textToDom(initialXml);
          B.Xml.domToWorkspace(dom, workspace);
        } catch {
          // ignore
        }
      }

      const onChange = () => {
        if (!javascriptGenerator) return;
        const code = javascriptGenerator.workspaceToCode(workspace);
        onCodeChange?.(code);
        const xml = B.Xml.workspaceToDom(workspace);
        onXmlChange?.(B.Xml.domToText(xml));
      };
      workspace.addChangeListener(onChange);
      onChange();

      disposeRef.current = () => {
        workspace.removeChangeListener(onChange);
        workspace.dispose();
        workspaceInstance.current = null;
        loaded.current = false;
        disposeRef.current = null;
      };
    });
    return () => {
      cancelled = true;
      disposeRef.current?.();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={`scratch-blocks-workspace ${className}`.trim()}
      style={{ minHeight: 280 }}
    />
  );
}
