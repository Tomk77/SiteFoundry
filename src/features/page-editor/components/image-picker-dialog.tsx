import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  acceptedImageTypes,
  imageFileProblem,
  listMediaAssets,
  uploadMediaAsset,
  type MediaAsset,
} from "@/lib/media-assets";
import { useEffect, useId, useRef, useState } from "react";

interface ImagePickerDialogProps {
  alt: string;
  source: string;
  onAltChange: (alt: string) => void;
  onCancel: () => void;
  onDone: () => void;
  onPick: (url: string) => void;
}

function formatBytes(bytes: number | null) {
  if (bytes === null) return "";

  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function ImagePickerDialog({
  alt,
  source,
  onAltChange,
  onCancel,
  onDone,
  onPick,
}: ImagePickerDialogProps) {
  const titleId = useId();
  const altId = useId();
  const fileInput = useRef<HTMLInputElement | null>(null);
  const dialog = useRef<HTMLElement | null>(null);
  const [assets, setAssets] = useState<MediaAsset[] | null>(null);
  const [problem, setProblem] = useState("");
  const [uploading, setUploading] = useState("");
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    let current = true;
    listMediaAssets()
      .then((items) => current && setAssets(items))
      .catch((error: unknown) => {
        if (!current) return;
        setAssets([]);
        setProblem(
          error instanceof Error ? error.message : "The media library could not be loaded.",
        );
      });
    dialog.current?.focus();

    return () => {
      current = false;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCancel();
    };

    window.addEventListener("keydown", onKeyDown);

    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onCancel]);

  const upload = async (file: File | undefined) => {
    if (!file || uploading) return;
    const fileProblem = imageFileProblem(file);
    if (fileProblem) {
      setProblem(`${fileProblem} The current image was kept.`);

      return;
    }

    setProblem("");
    setUploading(file.name);
    try {
      const asset = await uploadMediaAsset(file);
      setAssets((items) => [asset, ...(items ?? [])]);
      onPick(asset.url);
    } catch (error) {
      setProblem(
        `${error instanceof Error ? error.message : "The upload failed."} The current image was kept.`,
      );
    } finally {
      setUploading("");
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] grid place-items-center bg-[rgb(15_27_29_/_42%)] p-5 backdrop-blur-[2px]"
      onMouseDown={(event) => event.target === event.currentTarget && onCancel()}
      role="presentation"
    >
      <section
        ref={dialog}
        aria-labelledby={titleId}
        aria-modal="true"
        className="flex max-h-[calc(100vh-40px)] w-[min(720px,100%)] flex-col overflow-hidden rounded-[13px] bg-surface text-ink shadow-[0_24px_70px_rgb(23_35_38_/_25%)] outline-none dark:bg-[#1d2126] dark:text-[#e9ecf1]"
        role="dialog"
        tabIndex={-1}
      >
        <header className="flex items-center gap-3 border-b border-border px-5 py-4 dark:border-[#323841]">
          <div className="min-w-0 flex-1">
            <h2 className="m-0 text-[16px] font-semibold" id={titleId}>
              Replace image
            </h2>
            <p className="m-0 text-[12.5px] text-ink-muted dark:text-[#a7aeb8]">
              Choose an image from the media library or upload a new one. The page updates right
              away.
            </p>
          </div>
          <Button
            disabled={Boolean(uploading)}
            loading={Boolean(uploading)}
            onClick={() => fileInput.current?.click()}
          >
            <i className="ph-bold ph-upload-simple" />
            Upload image
          </Button>
          <input
            ref={fileInput}
            accept={acceptedImageTypes.join(",")}
            aria-label="Upload an image file"
            className="sr-only"
            type="file"
            onChange={(event) => {
              void upload(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
        </header>
        {problem ? (
          <p
            className="m-0 flex items-start gap-2 border-b border-border bg-danger-soft px-5 py-3 text-[12.5px] font-medium text-danger dark:border-[#323841]"
            role="alert"
          >
            <i className="ph-fill ph-warning-circle mt-[2px]" />
            {problem}
          </p>
        ) : null}
        <div
          className={`min-h-[220px] flex-1 overflow-auto p-5 ${dragging ? "bg-selection" : ""}`}
          onDragLeave={() => setDragging(false)}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            void upload(event.dataTransfer.files[0]);
          }}
        >
          {assets === null ? (
            <p className="m-0 text-[13px] text-ink-muted">Loading the media library…</p>
          ) : assets.length === 0 && !uploading ? (
            <p className="m-0 text-[13px] text-ink-muted">
              No images yet. Upload a PNG, JPEG, WebP or GIF file, or drop one here.
            </p>
          ) : (
            <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3 p-0">
              {uploading ? (
                <li className="grid aspect-[4/3] place-items-center rounded-[10px] border border-dashed border-border text-[12px] text-ink-muted">
                  Uploading {uploading}…
                </li>
              ) : null}
              {assets.map((asset) => {
                const active = asset.url === source;

                return (
                  <li key={asset.name}>
                    <button
                      aria-pressed={active}
                      className={`flex w-full cursor-pointer flex-col overflow-hidden rounded-[10px] border-2 bg-surface p-0 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-focus-ring dark:bg-[#242930] ${active ? "border-action" : "border-border hover:border-selection-border dark:border-[#3d444e]"}`}
                      title={`Use ${asset.name}`}
                      type="button"
                      onClick={() => {
                        setProblem("");
                        onPick(asset.url);
                      }}
                    >
                      <img
                        alt=""
                        className="aspect-[4/3] w-full bg-sunken object-cover"
                        loading="lazy"
                        src={asset.url}
                      />
                      <span className="flex items-center gap-2 px-2 py-[7px] text-[11.5px]">
                        <span className="min-w-0 flex-1 truncate font-medium">{asset.name}</span>
                        {active ? (
                          <i className="ph-fill ph-check-circle text-action" />
                        ) : (
                          <span className="text-ink-subtle">{formatBytes(asset.bytes)}</span>
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <footer className="flex items-end gap-3 border-t border-border px-5 py-4 dark:border-[#323841]">
          <label
            className="flex min-w-0 flex-1 flex-col gap-[5px] text-[11px] font-semibold tracking-[0.04em] text-ink-subtle uppercase"
            htmlFor={altId}
          >
            Alt text
            <Input
              id={altId}
              placeholder="Describe the image for people who cannot see it"
              value={alt}
              onChange={(event) => onAltChange(event.target.value)}
            />
          </label>
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button disabled={Boolean(uploading)} onClick={onDone}>
            Done
          </Button>
        </footer>
      </section>
    </div>
  );
}
