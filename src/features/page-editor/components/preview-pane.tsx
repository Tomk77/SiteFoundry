import { Button } from "@/components/ui/button";
import type { RefObject } from "react";

import type { Device } from "../editor-model";

interface PreviewPaneProps {
  changes: {
    active: boolean;
    count: number;
    entries: Array<{ blockId: string; fieldKey: string; label: string; value: string }>;
    toggle: () => void;
  };
  commands: { canRedo: boolean; canUndo: boolean; redo: () => void; undo: () => void };
  device: Device;
  path: string;
  previewKey: number;
  previewLabel: string;
  previewRef: RefObject<HTMLIFrameElement | null>;
  previewStatus: "connected" | "connecting" | "generated";
  previewUrl: string | null;
  refreshing: boolean;
  srcDoc: string;
  onDeviceChange: (device: Device) => void;
  onSelectChange: (blockId: string, fieldKey: string) => void;
  onOpenPreview: () => void;
  onRefresh: () => void;
}

export function PreviewPane({
  changes,
  commands,
  device,
  path,
  previewKey,
  previewLabel,
  previewRef,
  previewStatus,
  previewUrl,
  refreshing,
  srcDoc,
  onDeviceChange,
  onSelectChange,
  onOpenPreview,
  onRefresh,
}: PreviewPaneProps) {
  const deviceWidth = { desktop: "100%", tablet: "820px", mobile: "390px" }[device];

  return (
    <section className="sc-preview-pane [position:relative] [display:flex] [min-width:0] [flex:1] [flex-direction:column] bg-sunken dark:[background:#15181c]">
      <div className="sc-preview-tools [display:flex] [height:48px] [flex:none] [align-items:center] [gap:12px] [padding:0_16px] [background:#fafcfa] [border-bottom:1px_solid_var(--sc-border)] dark:[border-color:#323841] dark:[background:#1d2126] [&>button]:[display:grid] [&>button]:[height:32px] [&>button]:[width:32px] [&>button]:[cursor:pointer] [&>button]:[place-items:center] [&>button]:[border-radius:6px] [&>button]:[font-size:16px] [&>button]:text-ink-muted [&>button]:[background:transparent] [&>button]:[border:0] [&>button.on]:[color:#b45f38] [&>button.on]:[background:#fbebe1] [&>button.spin_i]:[animation:sc-editor-spin_0.55s_linear_infinite] [&>button:disabled]:[cursor:default] [&>button:disabled]:[opacity:0.35] dark:[&>button:hover]:[color:#e9ecf1] dark:[&>button:hover]:[background:#242930] [&>button:hover:not(:disabled)]:bg-sunken [&>button:hover:not(:disabled)]:text-ink">
        <div className="sc-device-toggle [display:flex] [gap:2px] [border-radius:8px] [padding:2px] [background:#eaeeea] dark:[background:#15181c] [&_button]:[display:grid] [&_button]:[height:28px] [&_button]:[width:30px] [&_button]:[cursor:pointer] [&_button]:[place-items:center] [&_button]:[border-radius:6px] [&_button]:[font-size:16px] [&_button]:text-ink-subtle [&_button]:[background:transparent] [&_button]:[border:0] [&_button.active]:bg-surface [&_button.active]:text-action [&_button.active]:[box-shadow:0_1px_2px_rgba(23,_35,_38,_0.14)] dark:[&_button.active]:[color:#b994f8] dark:[&_button.active]:[box-shadow:none] dark:[&_button.active]:[background:#2c333b]">
          {(
            [
              ["desktop", "ph-monitor", "Desktop"],
              ["tablet", "ph-device-tablet", "Tablet"],
              ["mobile", "ph-device-mobile", "Mobile"],
            ] as const
          ).map(([id, icon, label]) => (
            <Button
              unstyled
              className={device === id ? "active" : ""}
              title={label}
              onClick={() => onDeviceChange(id)}
              key={id}
            >
              <i className={`ph-bold ${icon}`} />
            </Button>
          ))}
        </div>
        <div className="sc-preview-url [display:flex] [height:32px] [max-width:440px] [min-width:0] [flex:1] [align-items:center] [gap:8px] [border-radius:999px] bg-surface [padding:0_12px] [border:1px_solid_var(--sc-border)] dark:[border-color:#3d444e] dark:[color:#e9ecf1] dark:[background:#1d2126] [&>b]:[border-radius:999px] [&>b]:bg-concept-soft [&>b]:[padding:1px_6px] [&>b]:[font-size:10px] [&>b]:text-concept [&>i]:[font-size:12px] [&>i]:[color:#1f9d57] [&>span]:[flex:1] [&>span]:[overflow:hidden] [&>span]:[text-overflow:ellipsis] [&>span]:[white-space:nowrap] [&>span]:text-ink-muted [&>span]:[font:12px_'Geist_Mono'] dark:[&>span]:[color:#a7aeb8]">
          <i className="ph-fill ph-lock-simple" />
          <span>{previewLabel || path}</span>
          <b>{previewStatus === "generated" ? "Generated" : previewStatus}</b>
        </div>
        <Button unstyled disabled={!commands.canUndo} title="Undo (Cmd+Z)" onClick={commands.undo}>
          <i className="ph ph-arrow-counter-clockwise" />
        </Button>
        <Button
          unstyled
          disabled={!commands.canRedo}
          title="Redo (Shift+Cmd+Z)"
          onClick={commands.redo}
        >
          <i className="ph ph-arrow-clockwise" />
        </Button>
        <Button
          unstyled
          aria-pressed={changes.active}
          className={changes.active ? "on" : ""}
          disabled={changes.count === 0}
          title={
            changes.count
              ? `Highlight ${changes.count} unpublished change${changes.count === 1 ? "" : "s"} on the page`
              : "No unpublished content changes"
          }
          onClick={changes.toggle}
        >
          <i className="ph ph-git-diff" />
        </Button>
        <Button
          unstyled
          className={refreshing ? "spin" : ""}
          title="Refresh preview"
          onClick={onRefresh}
        >
          <i className="ph ph-arrows-clockwise" />
        </Button>
        <Button unstyled title="Open preview" onClick={onOpenPreview}>
          <i className="ph ph-arrow-square-out" />
        </Button>
      </div>
      {changes.active && changes.entries.length > 0 ? (
        <aside
          aria-label="Unpublished changes"
          className="absolute top-[58px] right-[14px] z-[5] flex max-h-[min(340px,60%)] w-[290px] flex-col overflow-hidden rounded-[11px] border border-[#f1d3c2] bg-surface text-ink shadow-[0_14px_38px_rgb(23_35_38_/_20%)] dark:border-[#5a4034] dark:bg-[#1d2126] dark:text-[#e9ecf1]"
        >
          <header className="bg-[#fbebe1] px-3 py-2 text-[12px] font-semibold text-[#8a4525] dark:bg-[#3a2a22] dark:text-[#f3c3a8]">
            {changes.entries.length} unpublished change{changes.entries.length === 1 ? "" : "s"}
          </header>
          <ul className="m-0 list-none overflow-auto p-1">
            {changes.entries.map((entry) => (
              <li key={`${entry.blockId}-${entry.fieldKey}`}>
                <button
                  className="flex w-full cursor-pointer flex-col gap-[1px] rounded-[7px] border-0 bg-transparent px-2 py-[6px] text-left hover:bg-sunken dark:hover:bg-[#242930]"
                  title="Show this field"
                  type="button"
                  onClick={() => onSelectChange(entry.blockId, entry.fieldKey)}
                >
                  <span className="text-[11px] font-semibold text-ink-subtle">{entry.label}</span>
                  <span className="truncate text-[12.5px]">
                    {entry.value.trim() || <em className="text-ink-subtle">emptied</em>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </aside>
      ) : null}
      <div className="sc-preview-stage sc-scroll [display:flex] [flex:1] [scrollbar-width:thin] [scrollbar-color:#cfd6d0_transparent] [align-items:flex-start] [justify-content:center] [overflow:auto] [padding:24px] dark:[background:#15181c] [&_iframe]:[height:100%] [&_iframe]:[min-height:100%] [&_iframe]:[max-width:100%] [&_iframe]:bg-surface [&_iframe]:[box-shadow:0_8px_30px_rgba(23,_35,_38,_0.12)] [&_iframe]:[border:0] [&_iframe]:[transition:width_0.2s_ease] dark:[&_iframe]:[box-shadow:0_12px_36px_rgb(0_0_0_/_32%)] dark:[&_iframe]:[outline:1px_solid_#323841] [&::-webkit-scrollbar]:[height:10px] [&::-webkit-scrollbar]:[width:10px] [&::-webkit-scrollbar-thumb]:[border-radius:8px] [&::-webkit-scrollbar-thumb]:[background:#d7ddd8] [&::-webkit-scrollbar-thumb]:[border:3px_solid_#fff]">
        <iframe
          ref={previewRef}
          key={previewKey}
          title="Live page preview"
          sandbox={previewUrl ? "allow-same-origin allow-scripts" : undefined}
          src={previewUrl ?? undefined}
          srcDoc={previewUrl ? undefined : srcDoc}
          style={{
            width: deviceWidth,
            borderRadius: device === "desktop" ? 6 : 14,
          }}
        />
      </div>
    </section>
  );
}
