import { getSupabaseBrowserClient, getSupabaseConfigError } from "./supabase";

const configuredBucket: unknown = import.meta.env.VITE_SUPABASE_MEDIA_BUCKET;

/** The public storage bucket that holds editor-uploaded images. */
export const mediaBucket =
  typeof configuredBucket === "string" && configuredBucket.trim()
    ? configuredBucket.trim()
    : "hack-friday-media";

export const acceptedImageTypes = ["image/png", "image/jpeg", "image/webp", "image/gif"] as const;
export const maximumImageBytes = 10 * 1024 * 1024;

export interface MediaAsset {
  name: string;
  url: string;
  bytes: number | null;
  updatedAt: string | null;
}

/** Returns the reason a file cannot be used as an image, or an empty string when it can. */
export function imageFileProblem(file: { name: string; size: number; type: string }) {
  if (!(acceptedImageTypes as readonly string[]).includes(file.type)) {
    return `"${file.name}" is not a supported image. Choose a PNG, JPEG, WebP or GIF file.`;
  }

  if (file.size > maximumImageBytes) {
    return `"${file.name}" is larger than 10 MB. Choose a smaller image.`;
  }

  if (file.size === 0) return `"${file.name}" is empty.`;

  return "";
}

/** Builds a unique, URL-safe object name that keeps the original name recognisable. */
export function storageNameFor(fileName: string, now = Date.now()) {
  const dot = fileName.lastIndexOf(".");
  const base = (dot > 0 ? fileName.slice(0, dot) : fileName)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  const extension =
    dot > 0
      ? fileName
          .slice(dot + 1)
          .toLowerCase()
          .replace(/[^a-z0-9]/g, "")
      : "";

  return `${base || "image"}-${now.toString(36)}${extension ? `.${extension}` : ""}`;
}

function client() {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) throw getSupabaseConfigError();

  return supabase.storage.from(mediaBucket);
}

export async function listMediaAssets(): Promise<MediaAsset[]> {
  const bucket = client();
  const { data, error } = await bucket.list("", {
    limit: 200,
    sortBy: { column: "created_at", order: "desc" },
  });
  if (error) throw new Error(`The media library could not be loaded. ${error.message}`);

  return (data ?? [])
    .filter((item) => item.id && /\.(png|jpe?g|webp|gif)$/i.test(item.name))
    .map((item) => {
      const metadata = item.metadata as { size?: unknown } | null;

      return {
        name: item.name,
        url: bucket.getPublicUrl(item.name).data.publicUrl,
        bytes: typeof metadata?.size === "number" ? metadata.size : null,
        updatedAt: item.updated_at ?? item.created_at ?? null,
      };
    });
}

export async function uploadMediaAsset(file: File): Promise<MediaAsset> {
  const problem = imageFileProblem(file);
  if (problem) throw new Error(problem);
  const bucket = client();
  const name = storageNameFor(file.name);
  const { error } = await bucket.upload(name, file, {
    cacheControl: "3600",
    contentType: file.type,
    upsert: false,
  });
  if (error) throw new Error(`"${file.name}" could not be uploaded. ${error.message}`);

  return {
    name,
    url: bucket.getPublicUrl(name).data.publicUrl,
    bytes: file.size,
    updatedAt: new Date().toISOString(),
  };
}
