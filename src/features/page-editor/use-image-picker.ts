import type { ContentBlock } from "@/lib/page-editor";
import { useState } from "react";

export interface ImagePickerTarget {
  altKey: string;
  blockId: string;
  fieldKey: string;
  originalAlt: string;
  originalSource: string;
  originalStatusLabel: string;
}

interface UseImagePickerOptions {
  blocks: ContentBlock[];
  editable: boolean;
  statusLabel: string;
  onApply: (id: string, fieldKey: string, value: string) => void;
  onRestore: (id: string, fieldKey: string, value: string, statusLabel: string) => void;
}

/**
 * Tracks which image field the asset picker is replacing. Choices apply to the concept at once;
 * cancelling puts back the image and alt text that were there when the picker opened.
 */
export function useImagePicker({
  blocks,
  editable,
  statusLabel,
  onApply,
  onRestore,
}: UseImagePickerOptions) {
  const [target, setTarget] = useState<ImagePickerTarget | null>(null);
  const block = target ? blocks.find((item) => item.id === target.blockId) : undefined;

  return {
    alt: block && target ? (block.data[target.altKey] ?? "") : "",
    source: block && target ? (block.data[target.fieldKey] ?? "") : "",
    target: editable && block ? target : null,
    open: (blockId: string, fieldKey: string, altKey: string) => {
      const current = blocks.find((item) => item.id === blockId);
      if (!editable || !current) return;
      setTarget({
        altKey,
        blockId,
        fieldKey,
        originalAlt: current.data[altKey] ?? "",
        originalSource: current.data[fieldKey] ?? "",
        originalStatusLabel: statusLabel,
      });
    },
    pick: (url: string) => target && onApply(target.blockId, target.fieldKey, url),
    describe: (alt: string) => target && onApply(target.blockId, target.altKey, alt),
    cancel: () => {
      if (target && block) {
        const changed =
          block.data[target.fieldKey] !== target.originalSource ||
          (block.data[target.altKey] ?? "") !== target.originalAlt;
        if (changed) {
          onRestore(target.blockId, target.altKey, target.originalAlt, target.originalStatusLabel);
          onRestore(
            target.blockId,
            target.fieldKey,
            target.originalSource,
            target.originalStatusLabel,
          );
        }
      }

      setTarget(null);
    },
    done: () => setTarget(null),
  };
}
