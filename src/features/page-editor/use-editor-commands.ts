import { imageFileProblem, uploadMediaAsset } from "@/lib/media-assets";
import type { ContentBlock, EditablePage } from "@/lib/page-editor";
import type {
  PreviewBlockAction,
  PreviewChangedField,
  PreviewShortcut,
} from "@scaffold-cms/preview";

import { blockDefinitions, nextBlockId } from "./editor-model";
import type { Dispatch, RefObject, SetStateAction } from "react";
import { useEffect, useMemo, useRef, useState } from "react";

export interface EditorCommandHandlers {
  blockAction: (blockId: string, action: PreviewBlockAction) => void;
  dropImage: (blockId: string, fieldKey: string, file: File) => void;
  run: (action: PreviewShortcut) => void;
}

interface UseEditorCommandsOptions {
  /** Lets the preview bridge, which is created earlier, reach these commands. */
  commandRef: RefObject<EditorCommandHandlers | null>;
  editable: boolean;
  page: EditablePage | null;
  setPage: Dispatch<SetStateAction<EditablePage | null>>;
  setSavedLabel: Dispatch<SetStateAction<string>>;
  onApply: (id: string, fieldKey: string, value: string) => void;
  onReleasePreviewEdit: () => void;
  onSave: () => void;
  onSelectBlock: (id: string) => void;
  showToast: (message: string) => void;
}

interface History {
  past: ContentBlock[][];
  future: ContentBlock[][];
}

const emptyHistory: History = { past: [], future: [] };
/** Changes closer together than this are undone as one step, so typing undoes in phrases. */
const coalesceMilliseconds = 700;

/** The fields of the concept that differ from the published page. */
export function changedFields(page: EditablePage | null): PreviewChangedField[] {
  const published = page?.publishedRevision?.snapshot.blocks;
  if (!page || !published) return [];

  return page.blocks.flatMap((block) => {
    const before = published.find((item) => item.id === block.id)?.data ?? {};
    const keys = new Set([...Object.keys(block.data), ...Object.keys(before)]);

    return [...keys]
      .filter((key) => (block.data[key] ?? "") !== (before[key] ?? ""))
      .map((fieldKey) => ({ blockId: block.id, fieldKey }));
  });
}

const noChanges: PreviewChangedField[] = [];

/** The "show changes" toggle: marks on the page what differs from the published version. */
export function useChangeHighlight(page: EditablePage | null, editable: boolean) {
  const [active, setActive] = useState(false);
  const changed = useMemo(() => changedFields(page), [page]);
  const entries = useMemo(
    () =>
      changed.flatMap(({ blockId, fieldKey }) => {
        const block = page?.blocks.find((item) => item.id === blockId);
        if (!block) return [];
        const definition = blockDefinitions[block.type];
        const field = definition.fields.find((item) => item.key === fieldKey)?.label ?? fieldKey;

        return [
          {
            blockId,
            fieldKey,
            label: `${definition.label} · ${field}`,
            value: block.data[fieldKey] ?? "",
          },
        ];
      }),
    [changed, page],
  );

  return {
    active: editable && active,
    changed: editable && active ? changed : noChanges,
    entries,
    count: changed.length,
    toggle: () => setActive((value) => !value),
  };
}

/**
 * Undo and redo for content blocks, Save and Undo shortcuts that also work while the preview has
 * keyboard focus, and image files dropped on the page.
 */
export function useEditorCommands({
  commandRef,
  editable,
  page,
  setPage,
  setSavedLabel,
  onApply,
  onReleasePreviewEdit,
  onSave,
  onSelectBlock,
  showToast,
}: UseEditorCommandsOptions) {
  const [history, setHistory] = useState<History>(emptyHistory);
  // The same history, readable right away by a command that follows a change within one frame.
  const latestHistory = useRef<History>(emptyHistory);
  const commitHistory = (next: History) => {
    latestHistory.current = next;
    setHistory(next);
  };

  const blocks = page?.blocks;
  const pageId = page?.id;
  // `isolate` marks a change that must be its own undo step, such as moving a block.
  const tracker = useRef({
    pageId,
    blocks,
    at: 0,
    stepping: false,
    isolate: false,
    isolated: false,
  });

  useEffect(() => {
    const tracked = tracker.current;
    if (tracked.pageId !== pageId) {
      tracker.current = {
        pageId,
        blocks,
        at: 0,
        stepping: false,
        isolate: false,
        isolated: false,
      };
      commitHistory(emptyHistory);

      return;
    }

    if (tracked.blocks === blocks) return;
    const before = tracked.blocks;
    tracked.blocks = blocks;
    if (tracked.stepping) {
      tracked.stepping = false;

      return;
    }

    if (!before || !blocks || JSON.stringify(before) === JSON.stringify(blocks)) return;
    const startsStep =
      tracked.isolate || tracked.isolated || Date.now() - tracked.at > coalesceMilliseconds;
    tracked.isolated = tracked.isolate;
    tracked.isolate = false;
    tracked.at = Date.now();
    const { past } = latestHistory.current;
    commitHistory({ past: startsStep ? [...past.slice(-99), before] : past, future: [] });
  }, [blocks, pageId]);

  const step = (direction: "undo" | "redo") => {
    const { past, future } = latestHistory.current;
    const target = (direction === "undo" ? past : future).at(-1);
    if (!page || !editable || !target) return;
    onReleasePreviewEdit();
    tracker.current.stepping = true;
    tracker.current.at = 0;
    commitHistory(
      direction === "undo"
        ? { past: past.slice(0, -1), future: [...future, page.blocks] }
        : { past: [...past, page.blocks], future: future.slice(0, -1) },
    );
    setPage((value) => (value ? { ...value, blocks: target } : value));
    setSavedLabel("Unsaved changes");
  };

  const dropImage = (blockId: string, fieldKey: string, file: File) => {
    const problem = imageFileProblem(file);
    if (problem) {
      showToast(`${problem} The current image was kept.`);

      return;
    }

    showToast(`Uploading ${file.name}…`);
    uploadMediaAsset(file)
      .then((asset) => {
        onApply(blockId, fieldKey, asset.url);
        showToast("Image replaced");
      })
      .catch((error: unknown) =>
        showToast(
          `${error instanceof Error ? error.message : "The upload failed."} The current image was kept.`,
        ),
      );
  };

  const blockAction = (blockId: string, action: PreviewBlockAction) => {
    const index = page?.blocks.findIndex((block) => block.id === blockId) ?? -1;
    const block = page?.blocks[index];
    if (!page || !editable || !block) return;
    const next = [...page.blocks];
    if (action === "remove") {
      next.splice(index, 1);
      showToast(`Removed ${blockDefinitions[block.type].label} block · Cmd+Z brings it back`);
    } else if (action === "duplicate") {
      const copy = { ...block, id: nextBlockId(page.blocks), data: { ...block.data } };
      next.splice(index + 1, 0, copy);
      window.setTimeout(() => onSelectBlock(copy.id), 60);
    } else {
      const target = index + (action === "up" ? -1 : 1);
      const other = next[target];
      if (!other) return;
      next[target] = block;
      next[index] = other;
      window.setTimeout(() => onSelectBlock(block.id), 60);
    }

    tracker.current.isolate = true;
    setPage((value) => (value ? { ...value, blocks: next } : value));
    setSavedLabel("Unsaved changes");
  };

  const run = (action: PreviewShortcut) => {
    if (action === "save") {
      if (editable) onSave();
    } else {
      step(action);
    }
  };

  useEffect(() => {
    commandRef.current = { blockAction, dropImage, run };
  });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.altKey) return;
      const key = event.key.toLowerCase();
      const target = event.target;
      const typing =
        target instanceof HTMLElement &&
        (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
      if (key === "s") {
        event.preventDefault();
        commandRef.current?.run("save");
      } else if ((key === "z" || key === "y") && !typing) {
        event.preventDefault();
        commandRef.current?.run(key === "y" || event.shiftKey ? "redo" : "undo");
      }
    };

    window.addEventListener("keydown", onKeyDown);

    return () => window.removeEventListener("keydown", onKeyDown);
  }, [commandRef]);

  return {
    canRedo: editable && history.future.length > 0,
    canUndo: editable && history.past.length > 0,
    redo: () => step("redo"),
    undo: () => step("undo"),
  };
}
