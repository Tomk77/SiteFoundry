import { LoadingSplash, RouteLoading } from "@/components/loading";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import {
  deleteEditablePage,
  loadEditablePage,
  type BlockType,
  type ContentBlock,
  type EditablePage,
} from "@/lib/page-editor";
import type { PageTemplateDefinition } from "@/lib/page-templates";
import { loadPageTemplates } from "@/lib/page-templates-data";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { EditorPanel } from "./components/editor-panel";
import { EditorOverlays } from "./components/editor-overlays";
import { EditorToolbar } from "./components/editor-toolbar";
import { ImagePickerDialog } from "./components/image-picker-dialog";
import { PreviewPane } from "./components/preview-pane";
import { VersionContextBar } from "./components/version-context-bar";
import {
  blockDefinitions,
  defaults,
  nextBlockId,
  websitePreviewLabel,
  withBlockField,
  type Device,
  type Tab,
} from "./editor-model";
import { useImagePicker } from "./use-image-picker";
import { usePageVersions } from "./use-page-versions";
import { usePreviewBridge } from "./use-preview-bridge";

const editorPageCache = new Map<string, EditablePage>();

interface PageEditorScreenProps {
  pageId?: string;
}

export function PageEditorScreen({ pageId }: PageEditorScreenProps) {
  const navigate = useNavigate({ from: "/editor" });
  const { user, loading: authLoading } = useAuth();

  const [page, setPage] = useState<EditablePage | null>(() =>
    pageId ? (editorPageCache.get(pageId) ?? null) : null,
  );
  const [loadError, setLoadError] = useState("");
  const [tab, setTab] = useState<Tab>("content");
  const [device, setDevice] = useState<Device>("desktop");
  const [selected, setSelected] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [addMenu, setAddMenu] = useState(false);
  const [savingAction, setSavingAction] = useState<"concept" | "publish" | "delete" | null>(null);
  const [savedLabel, setSavedLabel] = useState("All changes saved");
  const [refreshing, setRefreshing] = useState(false);
  const [previewKey, setPreviewKey] = useState(0);
  const [toast, setToast] = useState("");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [availableTemplates, setAvailableTemplates] = useState<PageTemplateDefinition[]>([]);

  const toastTimer = useRef<number | undefined>(undefined);

  const saving = savingAction !== null;
  const { changeCount, discardConcept, displayedPage, save, setView, viewingPublished } =
    usePageVersions({
      page,
      saving,
      setPage,
      setSavedLabel,
      setSavingAction,
      showToast,
    });

  const previewBlocks = (displayedPage ?? page)?.blocks ?? [];
  const path = displayedPage
    ? `${displayedPage.parentPath}${displayedPage.slug}`.replace(/\/{2,}/g, "/")
    : "/";
  const applyBlockEdit = (id: string, key: string, value: string) => {
    if (viewingPublished) return;
    setPage((currentPage) =>
      currentPage ? withBlockField(currentPage, id, key, value) : currentPage,
    );
    setSavedLabel("Unsaved changes");
  };

  const cancelBlockEdit = (id: string, key: string, value: string, statusLabel: string) => {
    setPage((currentPage) =>
      currentPage ? withBlockField(currentPage, id, key, value) : currentPage,
    );
    setSavedLabel(statusLabel);
  };

  const handlePreviewBlockSelected = (id: string) => {
    setSelected(id);
    setExpanded((value) => ({ ...value, [id]: true }));
    setTab("content");
  };

  const imagePicker = useImagePicker({
    blocks: page?.blocks ?? [],
    editable: !viewingPublished,
    statusLabel: savedLabel,
    onApply: applyBlockEdit,
    onRestore: cancelBlockEdit,
  });

  const {
    inlineEditing,
    previewRef,
    previewStatus,
    previewUrl,
    rememberPreviewScroll,
    selectBlock,
    selectField,
    selectedField,
    srcDoc,
  } = usePreviewBridge({
    blocks: previewBlocks,
    editable: !viewingPublished,
    path,
    previewBaseUrl: page?.previewUrl ?? "",
    selected,
    siteKey: page?.siteKey ?? "",
    statusLabel: savedLabel,
    onBlockSelected: handlePreviewBlockSelected,
    onFieldCancel: cancelBlockEdit,
    onFieldEdit: applyBlockEdit,
    onImageRequested: imagePicker.open,
  });

  useEffect(() => {
    if (!authLoading && !user) void navigate({ to: "/auth" });
  }, [authLoading, user, navigate]);

  useEffect(() => {
    if (!user) return;
    setLoadError("");
    void loadEditablePage(pageId)
      .then((value) => {
        if (!value) {
          setLoadError("The page was not found.");

          return;
        }

        if (value && pageId) editorPageCache.set(pageId, value);
        setPage(value);
        if (value?.blocks[0]) {
          setSelected(value.blocks[0].id);
          setExpanded({ [value.blocks[0].id]: true });
        }
      })
      .catch((error: unknown) =>
        setLoadError(error instanceof Error ? error.message : "Unable to load this page."),
      );
  }, [pageId, user]);

  useEffect(() => {
    if (page && pageId) editorPageCache.set(pageId, page);
  }, [page, pageId]);

  useEffect(() => {
    if (!page?.siteLanguageId) return;
    void loadPageTemplates(page.siteLanguageId)
      .then(setAvailableTemplates)
      .catch(() => setAvailableTemplates([]));
  }, [page?.siteLanguageId]);

  function showToast(message: string) {
    window.clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = window.setTimeout(() => setToast(""), 2800);
  }

  const problems = useMemo(
    () =>
      displayedPage
        ? [
            ...(!displayedPage.seoDescription.trim() ? ["Meta description is empty."] : []),
            ...displayedPage.blocks
              .filter((block) => block.type === "image" && !block.data.alt?.trim())
              .map(() => "An image block is missing alt text."),
          ]
        : [],
    [displayedPage],
  );

  const previewLabel = websitePreviewLabel(page, path);

  const update = (changes: Partial<EditablePage>) => {
    if (viewingPublished) return;
    setPage((value) => (value ? { ...value, ...changes } : value));
    setSavedLabel("Unsaved changes");
  };

  const editBlock = (id: string, key: string, value: string) => {
    rememberPreviewScroll();
    applyBlockEdit(id, key, value);
  };

  const moveBlock = (id: string, direction: number) => {
    if (!page) return;
    const blocks = [...page.blocks];
    const index = blocks.findIndex((block) => block.id === id);
    const target = index + direction;
    if (target < 0 || target >= blocks.length) return;
    const currentBlock = blocks[index];
    const targetBlock = blocks[target];
    if (!currentBlock || !targetBlock) return;
    blocks[index] = targetBlock;
    blocks[target] = currentBlock;
    update({ blocks });
  };

  const removeBlock = (id: string) => {
    if (!page) return;
    const block = page.blocks.find((item) => item.id === id);
    update({ blocks: page.blocks.filter((item) => item.id !== id) });
    if (selected === id) setSelected(null);
    showToast(`Removed ${block ? blockDefinitions[block.type].label : "content"} block`);
  };

  const addBlock = (type: BlockType) => {
    if (!page) return;
    const block: ContentBlock = {
      id: nextBlockId(page.blocks),
      type,
      data: defaults[type],
    };
    update({ blocks: [...page.blocks, block] });
    selectBlock(block.id);
    setExpanded((value) => ({ ...value, [block.id]: true }));
    setAddMenu(false);
  };

  const deletePage = async () => {
    if (saving || !page) return;
    setSavingAction("delete");
    try {
      await deleteEditablePage(page.id);
      setDeleteOpen(false);
      await navigate({ to: "/" });
    } catch (error) {
      setDeleteOpen(false);
      showToast(error instanceof Error ? error.message : "Unable to delete this page");
      setSavingAction(null);
    }
  };

  if (authLoading || !user) return <LoadingSplash />;

  if (!page && !loadError)
    return (
      <RouteLoading
        detail="Preparing content blocks and the live preview."
        title="Loading your page editor"
      />
    );

  if (loadError || !page)
    return (
      <div className="sc-loading [display:grid] [height:100vh] [width:100vw] [place-items:center] bg-canvas [font-size:13px] text-ink-muted [transition:background-color_140ms_ease,_color_140ms_ease,_border-color_140ms_ease] motion-reduce:[transition:none] dark:[color:#a7aeb8] dark:[background:#15181c]">
        <div className="sc-editor-load-error [display:flex] [flex-direction:column] [align-items:center] [gap:8px] [&>i]:[font-size:28px] [&>span]:[margin-bottom:8px]">
          <i className="ph ph-warning-circle" />
          <strong>Couldn’t open this page</strong>
          <span>{loadError || "The page was not found."}</span>
          <Button
            unstyled
            className="sc-action [display:inline-flex] [height:36px] [cursor:pointer] [align-items:center] [gap:7px] [border-radius:8px] bg-surface [padding:0_12px] [font-size:13px] [font-weight:600] [white-space:nowrap] [border:1px_solid_#cfd6d0] [&.danger]:border-danger [&.danger]:[color:#fff] [&.danger]:[background:var(--sc-danger)] [&.danger:hover:not(:disabled)]:bg-danger-soft [&.primary]:border-action [&.primary]:bg-action [&.primary]:[padding:0_14px] [&.primary]:[color:#fff] [&.primary]:[box-shadow:0_1px_2px_rgba(23,_35,_38,_0.1)] [&:disabled]:[cursor:not-allowed] [&:disabled]:[opacity:0.48] dark:[&:not(.primary)]:[border-color:#3d444e] dark:[&:not(.primary)]:[color:#e9ecf1] dark:[&:not(.primary)]:[background:#1d2126]"
            onClick={() => void navigate({ to: "/" })}
          >
            Back to pages
          </Button>
        </div>
      </div>
    );

  const activePage = displayedPage ?? page;
  const deviceWidth = { desktop: "100%", tablet: "820px", mobile: "390px" }[device];

  return (
    <main className="sc-editor [display:flex] [height:100vh] [width:100vw] [animation:sc-route-enter_140ms_ease-out] [flex-direction:column] [overflow:hidden] bg-canvas text-ink motion-reduce:[animation:none] dark:[color:#e9ecf1] dark:[background:#15181c] [&_button]:[font-family:inherit]">
      <EditorToolbar
        page={activePage}
        path={path}
        problems={problems}
        savedLabel={savedLabel}
        saving={saving}
        savingAction={savingAction}
        changeCount={changeCount}
        viewingPublished={viewingPublished}
        onBack={() => void navigate({ to: "/" })}
        onSave={(publish) => void save(publish)}
        onSelectTab={setTab}
        onViewChange={setView}
      />
      <VersionContextBar
        changeCount={page.publishedRevision ? changeCount : 0}
        viewingPublished={viewingPublished}
        onDiscard={() => void discardConcept()}
        onViewConcept={() => setView("concept")}
        onViewPublished={() => setView("published")}
      />
      <div className="sc-editor-workspace [display:flex] [min-height:0] [flex:1] max-[760px]:[position:relative]">
        <PreviewPane
          device={device}
          deviceWidth={deviceWidth}
          path={path}
          previewKey={previewKey}
          previewLabel={previewLabel}
          previewRef={previewRef}
          previewStatus={previewStatus}
          previewUrl={previewUrl}
          refreshing={refreshing}
          srcDoc={srcDoc}
          onDeviceChange={setDevice}
          onOpenPreview={() => {
            if (!page.previewUrl) {
              showToast("Configure a preview website in Site Settings first");

              return;
            }

            window.open(previewLabel, "_blank", "noopener,noreferrer");
          }}
          onRefresh={() => {
            setRefreshing(true);
            setPreviewKey((value) => value + 1);
            window.setTimeout(() => setRefreshing(false), 500);
          }}
        />
        <EditorPanel
          addMenu={addMenu}
          availableTemplates={availableTemplates}
          expanded={expanded}
          inlineEditing={inlineEditing}
          page={activePage}
          path={path}
          problems={problems}
          readOnly={viewingPublished}
          selected={selected}
          selectedField={selectedField}
          tab={tab}
          onAddBlock={addBlock}
          onChange={update}
          onChooseImage={imagePicker.open}
          onDeleteRequest={() => setDeleteOpen(true)}
          onEditBlock={editBlock}
          onMoveBlock={moveBlock}
          onRemoveBlock={removeBlock}
          onSelectBlock={selectBlock}
          onSelectField={selectField}
          onSelectTab={setTab}
          onShowToast={showToast}
          onToggleAddMenu={() => setAddMenu((value) => !value)}
          onToggleExpanded={(id) => setExpanded((value) => ({ ...value, [id]: !value[id] }))}
        />
      </div>
      {imagePicker.target ? (
        <ImagePickerDialog
          alt={imagePicker.alt}
          source={imagePicker.source}
          onAltChange={imagePicker.describe}
          onCancel={imagePicker.cancel}
          onDone={imagePicker.done}
          onPick={imagePicker.pick}
        />
      ) : null}
      <EditorOverlays
        deleteOpen={deleteOpen}
        saving={saving}
        savingAction={savingAction}
        toast={toast}
        onCloseDelete={() => setDeleteOpen(false)}
        onDelete={() => void deletePage()}
      />
    </main>
  );
}
