import {
  PREVIEW_PROTOCOL_VERSION,
  buildScaffoldPreviewUrl,
  isPreviewClientMessage,
  type PreviewChangedField,
  type PreviewHostMessage,
  type PreviewLabels,
} from "@scaffold-cms/preview";
import type { ContentBlock } from "@/lib/page-editor";
import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";

import { blockDefinitions } from "./editor-model";
import type { EditorCommandHandlers } from "./use-editor-commands";
import { isHeroInlineFieldKey, previewDocument } from "./preview-document";

export interface InlineEditingField {
  blockId: string;
  fieldKey: string;
}

interface ActiveInlineEdit extends InlineEditingField {
  initialStatusLabel: string;
  initialValue: string;
}

interface UsePreviewBridgeOptions {
  blocks: ContentBlock[];
  /** Fields to mark on the page as different from the published version. */
  changed: PreviewChangedField[];
  /** Editor commands the page can trigger: shortcuts, dropped images, and block actions. */
  commandRef: RefObject<EditorCommandHandlers | null>;
  editable: boolean;
  path: string;
  previewBaseUrl: string;
  selected: string | null;
  siteKey: string;
  statusLabel: string;
  onBlockSelected: (id: string) => void;
  onFieldCancel: (id: string, fieldKey: string, value: string, statusLabel: string) => void;
  onFieldEdit: (id: string, fieldKey: string, value: string) => void;
  onImageRequested: (id: string, fieldKey: string, altKey: string) => void;
}

/** Editor names for blocks and fields, shown on the page next to what is being edited. */
const previewLabels: PreviewLabels = {
  blocks: Object.fromEntries(
    Object.entries(blockDefinitions).map(([type, definition]) => [type, definition.label]),
  ),
  fields: Object.fromEntries(
    Object.entries(blockDefinitions).map(([type, definition]) => [
      type,
      Object.fromEntries(definition.fields.map((field) => [field.key, field.label])),
    ]),
  ),
};

function hasField(block: ContentBlock, fieldKey: string) {
  return blockDefinitions[block.type].fields.some((field) => field.key === fieldKey);
}

/** Opens a link destination from the preview in a new tab, so the editor itself never navigates. */
function openDestination(href: string, pageUrl: string) {
  try {
    const page = new URL(pageUrl);
    page.search = "";
    page.hash = "";
    const url = new URL(href, page);
    if (url.protocol !== "https:" && url.origin !== page.origin) return;
    window.open(url, "_blank", "noopener,noreferrer");
  } catch {
    // An unparsable destination is ignored; the preview already reports it to the editor.
  }
}

function inspectorField(id: string, fieldKey: string) {
  return document.querySelector<HTMLElement>(
    `[data-editor-block="${CSS.escape(id)}"][data-editor-field="${CSS.escape(fieldKey)}"]`,
  );
}

function messageValue(message: Record<string, unknown>, key: string) {
  return typeof message[key] === "string" ? message[key] : "";
}

function originOf(value: string) {
  try {
    return new URL(value).origin;
  } catch {
    return "";
  }
}

function createChannel() {
  const values = new Uint32Array(4);
  window.crypto.getRandomValues(values);

  return [...values].map((value) => value.toString(36)).join("-");
}

export function usePreviewBridge({
  blocks,
  editable,
  path,
  previewBaseUrl,
  selected,
  siteKey,
  statusLabel,
  onBlockSelected,
  onFieldCancel,
  onFieldEdit,
  onImageRequested,
  changed,
  commandRef,
}: UsePreviewBridgeOptions) {
  const previewRef = useRef<HTMLIFrameElement | null>(null);
  const pendingPreviewScroll = useRef<number | null>(null);
  const reportedWebsiteScroll = useRef(0);
  const activeEditRef = useRef<ActiveInlineEdit | null>(null);
  const blocksRef = useRef(blocks);
  const editableRef = useRef(editable);
  const selectedRef = useRef(selected);
  const statusLabelRef = useRef(statusLabel);
  const onBlockSelectedRef = useRef(onBlockSelected);
  const onFieldCancelRef = useRef(onFieldCancel);
  const onFieldEditRef = useRef(onFieldEdit);
  const onImageRequestedRef = useRef(onImageRequested);
  const changedRef = useRef(changed);
  const [selectedField, setSelectedField] = useState<InlineEditingField | null>(null);
  const [channel, setChannel] = useState("");
  const [inlineEditing, setInlineEditing] = useState<InlineEditingField | null>(null);
  const [previewStatus, setPreviewStatus] = useState<"connected" | "connecting" | "generated">(
    "generated",
  );
  const [srcDoc, setSrcDoc] = useState(() => previewDocument(blocks, { editable }));

  const websiteOrigin = originOf(previewBaseUrl);
  const websiteConfigured = Boolean(websiteOrigin && siteKey);
  const websitePreviewUrl = useMemo(() => {
    if (!websiteConfigured || !channel) return null;

    try {
      return buildScaffoldPreviewUrl(previewBaseUrl, path, channel);
    } catch {
      return null;
    }
  }, [channel, path, previewBaseUrl, websiteConfigured]);

  useEffect(() => {
    blocksRef.current = blocks;
    editableRef.current = editable;
    selectedRef.current = selected;
    statusLabelRef.current = statusLabel;
    onBlockSelectedRef.current = onBlockSelected;
    onFieldCancelRef.current = onFieldCancel;
    onFieldEditRef.current = onFieldEdit;
    onImageRequestedRef.current = onImageRequested;
  }, [
    blocks,
    editable,
    onBlockSelected,
    onFieldCancel,
    onFieldEdit,
    onImageRequested,
    selected,
    statusLabel,
  ]);

  // Shows the matching inspector field without taking keyboard focus away from the page.
  const revealField = useCallback((id: string, fieldKey: string) => {
    setSelectedField({ blockId: id, fieldKey });
    window.setTimeout(() => {
      inspectorField(id, fieldKey)?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 80);
  }, []);

  useEffect(() => {
    if (!activeEditRef.current) setSrcDoc(previewDocument(blocks, { editable }));
  }, [blocks, editable]);

  useEffect(() => {
    if (!websiteConfigured) {
      setChannel("");
      setPreviewStatus("generated");

      return;
    }

    setChannel(createChannel());
    setPreviewStatus("connecting");
  }, [previewBaseUrl, siteKey, websiteConfigured]);

  useEffect(() => {
    if (editable) return;
    activeEditRef.current = null;
    setInlineEditing(null);
  }, [editable]);

  const postWebsite = useCallback(
    (message: PreviewHostMessage) => {
      previewRef.current?.contentWindow?.postMessage(message, websiteOrigin);
    },
    [websiteOrigin],
  );

  const websiteIdentity = useCallback(
    () => ({
      channel,
      siteKey,
      source: "scaffold-cms" as const,
      version: PREVIEW_PROTOCOL_VERSION,
    }),
    [channel, siteKey],
  );

  const sendWebsiteSnapshot = useCallback(() => {
    if (!websitePreviewUrl) return;
    postWebsite({
      ...websiteIdentity(),
      type: "snapshot",
      blocks: blocksRef.current,
      editable: editableRef.current,
      changed: changedRef.current,
      labels: previewLabels,
    });
  }, [postWebsite, websiteIdentity, websitePreviewUrl]);

  const postLegacy = useCallback((message: Record<string, unknown>) => {
    previewRef.current?.contentWindow?.postMessage(message, window.location.origin);
  }, []);

  const beginEdit = useCallback((block: ContentBlock, fieldKey: string) => {
    activeEditRef.current = {
      blockId: block.id,
      fieldKey,
      initialStatusLabel: statusLabelRef.current,
      initialValue: block.data[fieldKey] || "",
    };
    setInlineEditing({ blockId: block.id, fieldKey });
    onBlockSelectedRef.current(block.id);
  }, []);

  const finishEdit = useCallback((id: string, fieldKey: string, cancelled: boolean) => {
    const activeEdit = activeEditRef.current;
    if (!activeEdit || activeEdit.blockId !== id || activeEdit.fieldKey !== fieldKey) return;
    activeEditRef.current = null;
    setInlineEditing(null);
    if (cancelled) {
      onFieldCancelRef.current(
        id,
        fieldKey,
        activeEdit.initialValue,
        activeEdit.initialStatusLabel,
      );
    } else {
      setSrcDoc(previewDocument(blocksRef.current, { editable: editableRef.current }));
    }
  }, []);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== previewRef.current?.contentWindow) return;

      if (websitePreviewUrl && isPreviewClientMessage(event.data)) {
        const message = event.data;
        if (
          event.origin !== websiteOrigin ||
          message.channel !== channel ||
          message.siteKey !== siteKey ||
          message.version !== PREVIEW_PROTOCOL_VERSION
        ) {
          return;
        }

        if (message.type === "scroll") {
          reportedWebsiteScroll.current = message.top;

          return;
        }

        if (message.type === "ready") {
          setPreviewStatus("connected");
          sendWebsiteSnapshot();
          if (selectedRef.current) {
            postWebsite({
              ...websiteIdentity(),
              type: "select-block",
              blockId: selectedRef.current,
              scroll: false,
            });
          }

          if (pendingPreviewScroll.current !== null) {
            postWebsite({
              ...websiteIdentity(),
              type: "restore-scroll",
              top: pendingPreviewScroll.current,
            });
            pendingPreviewScroll.current = null;
          }

          return;
        }

        if (message.type === "shortcut") {
          commandRef.current?.run(message.action);

          return;
        }

        if (message.type === "open-link") {
          if (websitePreviewUrl) openDestination(message.href, websitePreviewUrl);

          return;
        }

        const id = "blockId" in message ? message.blockId : "";
        const block = blocksRef.current.find((item) => item.id === id);
        if (!block) return;
        if (message.type === "select-block") {
          setSelectedField(null);
          onBlockSelectedRef.current(id);

          return;
        }

        if (message.type === "block-action") {
          if (editableRef.current) commandRef.current?.blockAction(id, message.action);

          return;
        }

        const fieldKey = "fieldKey" in message ? message.fieldKey : "";
        if (!fieldKey || !hasField(block, fieldKey)) return;
        if (message.type === "select-field") {
          onBlockSelectedRef.current(id);
          revealField(id, fieldKey);

          return;
        }

        if (!editableRef.current) return;
        if (message.type === "drop-image") {
          if (hasField(block, message.altKey) && message.file instanceof File) {
            commandRef.current?.dropImage(id, fieldKey, message.file);
          }

          return;
        }

        if (message.type === "request-image") {
          if (hasField(block, message.altKey)) {
            onImageRequestedRef.current(id, fieldKey, message.altKey);
          }

          return;
        }

        if (message.type === "edit-start") {
          beginEdit(block, fieldKey);
          revealField(id, fieldKey);
        }

        if (message.type === "edit-input") onFieldEditRef.current(id, fieldKey, message.value);
        if (message.type === "edit-commit") finishEdit(id, fieldKey, false);
        if (message.type === "edit-cancel") finishEdit(id, fieldKey, true);

        return;
      }

      const rawMessage: unknown = event.data;
      if (websitePreviewUrl || !rawMessage || typeof rawMessage !== "object") return;
      if (event.origin && event.origin !== window.location.origin) return;
      const message = rawMessage as Record<string, unknown>;
      if (message.source !== "sc-preview") return;
      if (message.type === "ready") {
        if (selectedRef.current) {
          postLegacy({
            source: "sc-editor",
            type: "select",
            id: selectedRef.current,
            scroll: false,
          });
        }

        return;
      }

      if (!editableRef.current) return;
      const id = messageValue(message, "id");
      const block = blocksRef.current.find((item) => item.id === id);
      if (!block) return;
      if (message.type === "select") {
        onBlockSelectedRef.current(id);

        return;
      }

      const fieldKey = messageValue(message, "fieldKey");
      if (!fieldKey) return;
      if (message.type === "select-field") {
        onBlockSelectedRef.current(id);
        if (message.inline === true) return;
        window.setTimeout(() => {
          document
            .querySelector<HTMLElement>(
              `[data-editor-block="${CSS.escape(id)}"][data-editor-field="${CSS.escape(fieldKey)}"]`,
            )
            ?.focus({ preventScroll: true });
        }, 80);

        return;
      }

      if (block.type !== "hero" || !isHeroInlineFieldKey(fieldKey)) return;
      if (message.type === "edit-start") beginEdit(block, fieldKey);
      const activeEdit = activeEditRef.current;
      if (!activeEdit || activeEdit.blockId !== id || activeEdit.fieldKey !== fieldKey) return;
      if (message.type === "edit-input")
        onFieldEditRef.current(id, fieldKey, messageValue(message, "value"));
      if (message.type === "edit-commit") finishEdit(id, fieldKey, false);
      if (message.type === "edit-cancel") finishEdit(id, fieldKey, true);
    };

    window.addEventListener("message", onMessage);

    return () => window.removeEventListener("message", onMessage);
  }, [
    beginEdit,
    channel,
    commandRef,
    finishEdit,
    postLegacy,
    postWebsite,
    revealField,
    sendWebsiteSnapshot,
    siteKey,
    websiteIdentity,
    websiteOrigin,
    websitePreviewUrl,
  ]);

  useEffect(() => {
    changedRef.current = changed;
    sendWebsiteSnapshot();
  }, [blocks, changed, editable, sendWebsiteSnapshot]);

  /** Ends an edit in progress on the page without applying it, before undo or redo. */
  function releaseEdit() {
    if (websitePreviewUrl) postWebsite({ ...websiteIdentity(), type: "release-edit" });
  }

  function selectBlock(id: string, scroll = true) {
    setSelectedField(null);
    onBlockSelectedRef.current(id);
    if (websitePreviewUrl) {
      postWebsite({ ...websiteIdentity(), type: "select-block", blockId: id, scroll });
    } else {
      postLegacy({ source: "sc-editor", type: "select", id, scroll });
    }
  }

  function selectField(id: string, fieldKey: string) {
    onBlockSelectedRef.current(id);
    revealField(id, fieldKey);
    if (websitePreviewUrl) {
      postWebsite({
        ...websiteIdentity(),
        type: "select-field",
        blockId: id,
        fieldKey,
        scroll: true,
      });
    } else {
      postLegacy({ source: "sc-editor", type: "select-field", id, fieldKey, scroll: false });
    }
  }

  function rememberPreviewScroll() {
    if (websitePreviewUrl) {
      pendingPreviewScroll.current = reportedWebsiteScroll.current;

      return;
    }

    try {
      pendingPreviewScroll.current = previewRef.current?.contentWindow?.scrollY ?? null;
    } catch {
      pendingPreviewScroll.current = null;
    }
  }

  return {
    inlineEditing,
    previewRef,
    previewStatus,
    previewUrl: websitePreviewUrl,
    releaseEdit,
    rememberPreviewScroll,
    selectBlock,
    selectField,
    selectedField,
    srcDoc,
  };
}
