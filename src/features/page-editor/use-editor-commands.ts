import { imageFileProblem, uploadMediaAsset } from "@/lib/media-assets";
import type { ContentBlock, EditablePage } from "@/lib/page-editor";
import type { PreviewChangedField, PreviewShortcut } from "@scaffold-cms/preview";
import type { Dispatch, RefObject, SetStateAction } from "react";
import { useEffect, useMemo, useRef, useState } from "react";

export interface EditorCommandHandlers {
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

  return {
    active: editable && active,
    changed: editable && active ? changed : noChanges,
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
  showToast,
}: UseEditorCommandsOptions) {
  const [history, setHistory] = useState<History>(emptyHistory);
  const blocks = page?.blocks;
  const pageId = page?.id;
  const tracker = useRef({ pageId, blocks, at: 0, stepping: false });

  useEffect(() => {
    const tracked = tracker.current;
    if (tracked.pageId !== pageId) {
      tracker.current = { pageId, blocks, at: 0, stepping: false };
      setHistory(emptyHistory);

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
    const startsStep = Date.now() - tracked.at > coalesceMilliseconds;
    tracked.at = Date.now();
    setHistory((value) => ({
      past: startsStep ? [...value.past.slice(-99), before] : value.past,
      future: [],
    }));
  }, [blocks, pageId]);

  const step = (direction: "undo" | "redo") => {
    const target = (direction === "undo" ? history.past : history.future).at(-1);
    if (!page || !editable || !target) return;
    onReleasePreviewEdit();
    tracker.current.stepping = true;
    tracker.current.at = 0;
    setHistory((value) =>
      direction === "undo"
        ? { past: value.past.slice(0, -1), future: [...value.future, page.blocks] }
        : { past: [...value.past, page.blocks], future: value.future.slice(0, -1) },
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

  const run = (action: PreviewShortcut) => {
    if (action === "save") {
      if (editable) onSave();
    } else {
      step(action);
    }
  };

  useEffect(() => {
    commandRef.current = { dropImage, run };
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
