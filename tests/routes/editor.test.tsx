import { PREVIEW_PROTOCOL_VERSION } from "@scaffold-cms/preview";
import { cleanup, configure, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useAuth } from "@/lib/auth";
import { loadPageTemplates } from "@/lib/page-templates-data";
import {
  deleteEditablePage,
  discardEditablePageConcept,
  loadEditablePage,
  saveEditablePage,
  type EditablePage,
} from "@/lib/page-editor";

// The editor tests wait on many re-renders; allow for a busy machine.
configure({ asyncUtilTimeout: 4000 });

const navigate = vi.fn();
let pageId = "page-1";
let testNumber = 0;

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: Record<string, unknown>) => ({
    ...options,
    useSearch: () => ({ page: pageId }),
  }),
  useNavigate: () => navigate,
}));

vi.mock("@/lib/auth", () => ({ useAuth: vi.fn() }));
vi.mock("@/lib/page-editor", () => ({
  deleteEditablePage: vi.fn(),
  discardEditablePageConcept: vi.fn(),
  loadEditablePage: vi.fn(),
  pageFromRevision: (
    page: EditablePage,
    snapshot: NonNullable<EditablePage["publishedRevision"]>["snapshot"],
  ) => ({ ...page, ...snapshot }),
  saveEditablePage: vi.fn(),
}));
vi.mock("@/lib/page-templates-data", () => ({ loadPageTemplates: vi.fn() }));
vi.mock("@/lib/media-assets", () => ({
  acceptedImageTypes: ["image/png"],
  imageFileProblem: () => "",
  listMediaAssets: () =>
    Promise.resolve([
      {
        name: "fixture.png",
        url: "http://127.0.0.1:55221/fixture.png",
        bytes: 2048,
        updatedAt: null,
      },
    ]),
  uploadMediaAsset: vi.fn(),
}));

vi.mock("@/components/loading", () => ({
  LoadingSplash: () => <div>Authentication loading</div>,
  RouteLoading: ({ title }: { title: string }) => <div>{title}</div>,
}));

const makePage = (): EditablePage => ({
  id: pageId,
  title: "Product launch",
  slug: "product-launch",
  path: "/news/product-launch",
  parentPath: "/news/",
  parentTitle: "News",
  breadcrumbs: ["Pages", "News", "Product launch"],
  templateName: "News article",
  templateKey: "news-article",
  status: "concept",
  validationStatus: "needs_attention",
  blocks: [
    {
      id: "hero-1",
      type: "hero",
      data: { eyebrow: "News", headline: "Launch", subheadline: "Today" },
    },
    { id: "rich-1", type: "richtext", data: { body: "First paragraph\n\nSecond paragraph" } },
    { id: "quote-1", type: "quote", data: { text: "A quote", cite: "A person" } },
    { id: "image-1", type: "image", data: { alt: "", caption: "Launch image" } },
    { id: "cta-1", type: "cta", data: { heading: "Start", button: "Join" } },
  ],
  seoTitle: "Product launch",
  seoDescription: "",
  socialImage: null,
  preferredChildTemplate: null,
  siteLanguageId: "language-1",
  language: { code: "en", name: "English" },
  previewUrl: "",
  siteKey: "site-one",
  siteName: "Acme",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-07-12T00:00:00.000Z",
  conceptRevision: null,
  publishedRevision: null,
});

async function renderRoute() {
  const { Route } = await import("@/routes/editor");
  const Component = (Route as unknown as { component: React.ComponentType }).component;

  return render(<Component />);
}

function dispatchPreviewMessage(preview: HTMLIFrameElement, data: Record<string, unknown>) {
  window.dispatchEvent(
    new MessageEvent("message", {
      data: { source: "sc-preview", ...data },
      source: preview.contentWindow,
    }),
  );
}

function dispatchWebsitePreviewMessage(
  preview: HTMLIFrameElement,
  identity: { channel: string; siteKey: string },
  data: Record<string, unknown>,
  origin = "http://localhost:4001",
) {
  window.dispatchEvent(
    new MessageEvent("message", {
      data: {
        source: "scaffold-preview",
        version: PREVIEW_PROTOCOL_VERSION,
        ...identity,
        ...data,
      },
      origin,
      source: preview.contentWindow,
    }),
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  testNumber += 1;
  pageId = `editor-page-${testNumber}`;
  vi.mocked(useAuth).mockReturnValue({
    user: { id: "editor-user", email: "editor@example.com" },
    loading: false,
  } as never);
  vi.mocked(loadEditablePage).mockResolvedValue(makePage());
  vi.mocked(loadPageTemplates).mockResolvedValue([]);
  vi.mocked(saveEditablePage).mockResolvedValue({
    status: "published",
    validationStatus: "ready",
    updatedAt: "2026-07-15T12:00:00.000Z",
    conceptRevision: { id: "revision-2", version: 2, createdAt: "2026-07-15T12:00:00.000Z" },
    publishedRevisionId: "published-1",
    publishedRevisionVersion: 1,
    publishedAt: "2026-07-15T12:00:00.000Z",
  });
  vi.mocked(deleteEditablePage).mockResolvedValue(undefined);
  vi.mocked(discardEditablePageConcept).mockResolvedValue(makePage());
  Object.defineProperty(globalThis, "CSS", {
    configurable: true,
    value: { escape: (value: string) => value },
  });
  Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
    configurable: true,
    value: vi.fn(),
  });
});

afterEach(cleanup);

describe("page editor route", () => {
  it("shows authentication, page loading, missing, and error states", async () => {
    vi.mocked(useAuth).mockReturnValue({ user: null, loading: true } as never);
    const auth = await renderRoute();
    expect(screen.getByText("Authentication loading")).toBeTruthy();
    auth.unmount();

    vi.mocked(useAuth).mockReturnValue({ user: { id: "user" }, loading: false } as never);
    let resolvePage: (page: EditablePage | null) => void = () => undefined;
    vi.mocked(loadEditablePage).mockReturnValueOnce(
      new Promise((resolve) => {
        resolvePage = resolve;
      }),
    );
    const loading = await renderRoute();
    expect(screen.getByText("Loading your page editor")).toBeTruthy();
    resolvePage(makePage());
    expect(await screen.findByText("Save concept")).toBeTruthy();
    loading.unmount();

    pageId = `missing-${testNumber}`;
    vi.mocked(loadEditablePage).mockResolvedValueOnce(null);
    const missing = await renderRoute();
    expect(await screen.findByText("The page was not found.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Back to pages" }));
    expect(navigate).toHaveBeenCalledWith({ to: "/" });
    missing.unmount();

    pageId = `error-${testNumber}`;
    vi.mocked(loadEditablePage).mockRejectedValueOnce(new Error("database offline"));
    await renderRoute();
    expect(await screen.findByText("database offline")).toBeTruthy();
  });

  it("renders every block in the live preview and changes preview controls", async () => {
    const { container } = await renderRoute();
    expect(await screen.findByText("Product launch")).toBeTruthy();
    const preview = screen.getByTitle("Live page preview") as HTMLIFrameElement;
    await waitFor(() => expect(preview.srcdoc).toContain("Launch"));
    expect(preview.srcdoc).toContain("First paragraph");
    expect(preview.srcdoc).toContain("A quote");
    expect(preview.srcdoc).toContain("Launch image");
    expect(preview.srcdoc).toContain("Start");

    fireEvent.click(screen.getByTitle("Mobile"));
    expect(preview.style.width).toBe("390px");
    fireEvent.click(screen.getByTitle("Refresh preview"));
    fireEvent.click(screen.getByTitle("Open preview"));
    expect(screen.getByText("Configure a preview website in Site Settings first")).toBeTruthy();
    expect(container.querySelector(".sc-editor-problems")?.textContent).toContain("2 problems");
  });

  it("edits SEO and page information", async () => {
    await renderRoute();
    await screen.findByText("Product launch");
    fireEvent.click(screen.getByRole("button", { name: /SEO/ }));
    expect(screen.getByText("2 to resolve before publishing")).toBeTruthy();
    fireEvent.change(document.querySelector("#seo-description")!, {
      target: { value: "A useful launch description" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Replace" }));
    expect(screen.getByText("Media selection will be connected with uploading later")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Page information" }));
    const slug = screen.getByDisplayValue("product-launch");
    fireEvent.change(slug, { target: { value: "New Product!" } });
    expect(screen.getByDisplayValue("new-product-")).toBeTruthy();
    expect(screen.getByText(/Changing the slug updates this URL/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Create" }));
    expect(screen.getByText("Translation creation will be connected later")).toBeTruthy();
  });

  it("expands, edits, reorders, removes, and adds content blocks", async () => {
    await renderRoute();
    await screen.findByText("Product launch");
    fireEvent.change(screen.getByPlaceholderText("Headline"), { target: { value: "Updated" } });
    await waitFor(() =>
      expect((screen.getByTitle("Live page preview") as HTMLIFrameElement).srcdoc).toContain(
        "Updated",
      ),
    );

    const moveDown = screen.getAllByTitle("Move down")[0]!;
    fireEvent.click(moveDown);
    fireEvent.click(screen.getAllByTitle("Remove block")[1]!);
    expect(screen.getByText(/Removed/)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Add block" }));
    fireEvent.click(screen.getAllByRole("button", { name: /Call to action/ }).at(-1)!);
    expect(screen.getAllByText("Call to action").length).toBeGreaterThan(0);
  });

  it("reacts to preview selection and ready messages", async () => {
    const { container } = await renderRoute();
    await screen.findByText("Product launch");
    const preview = screen.getByTitle("Live page preview") as HTMLIFrameElement;
    await waitFor(() => expect(preview.srcdoc).toContain("A quote"));
    dispatchPreviewMessage(preview, {
      type: "select-field",
      id: "quote-1",
      fieldKey: "cite",
    });
    await waitFor(() => expect(container.querySelector("[data-editor-field='cite']")).toBeTruthy());
    dispatchPreviewMessage(preview, { type: "ready" });
    window.dispatchEvent(new MessageEvent("message", { data: null }));
  });

  it("edits Hero text inline without replacing the active preview document", async () => {
    await renderRoute();
    await screen.findByText("Product launch");
    const preview = screen.getByTitle("Live page preview") as HTMLIFrameElement;
    await waitFor(() => expect(preview.srcdoc).toContain("Launch"));
    const initialSource = preview.srcdoc;
    dispatchPreviewMessage(preview, {
      type: "edit-start",
      id: "hero-1",
      fieldKey: "headline",
    });
    expect(await screen.findByText("Editing on page")).toBeTruthy();

    dispatchPreviewMessage(preview, {
      type: "edit-input",
      id: "hero-1",
      fieldKey: "headline",
      value: "Inline launch",
    });
    await waitFor(() =>
      expect((screen.getByPlaceholderText("Headline") as HTMLInputElement).value).toBe(
        "Inline launch",
      ),
    );
    expect(preview.srcdoc).toBe(initialSource);

    dispatchPreviewMessage(preview, {
      type: "edit-commit",
      id: "hero-1",
      fieldKey: "headline",
    });
    await waitFor(() => expect(screen.queryByText("Editing on page")).toBeNull());
    expect(screen.getByText("Unsaved changes")).toBeTruthy();
  });

  it(
    "loads the configured website and accepts its origin-checked Hero headline edits",
    {
      timeout: 20000,
    },
    async () => {
      vi.mocked(loadEditablePage).mockResolvedValueOnce({
        ...makePage(),
        parentPath: "/",
        path: "/",
        previewUrl: "http://localhost:4001",
        slug: "",
      });
      await renderRoute();
      await screen.findByText("Product launch");
      const preview = screen.getByTitle("Live page preview") as HTMLIFrameElement;
      await waitFor(() => expect(preview.src).toContain("http://localhost:4001/?sc-preview=1"));
      expect(preview.srcdoc).toBe("");
      expect(preview.getAttribute("sandbox")).toBe("allow-same-origin allow-scripts");
      const url = new URL(preview.src);
      const channel = new URLSearchParams(url.hash.slice(1)).get("sc-preview-channel") ?? "";
      const identity = { channel, siteKey: "site-one" };

      // The real website announces itself after the editor is listening. Repeat the announcement
      // here until the editor has picked it up, because the test cannot observe that moment.
      await waitFor(() => {
        dispatchWebsitePreviewMessage(preview, identity, { type: "ready" });
        expect(screen.getByText("connected")).toBeTruthy();
      });
      dispatchWebsitePreviewMessage(preview, identity, {
        type: "edit-start",
        blockId: "hero-1",
        fieldKey: "headline",
      });
      dispatchWebsitePreviewMessage(preview, identity, {
        type: "edit-input",
        blockId: "hero-1",
        fieldKey: "headline",
        value: "Website headline",
      });
      await waitFor(() =>
        expect((screen.getByPlaceholderText("Headline") as HTMLInputElement).value).toBe(
          "Website headline",
        ),
      );

      dispatchWebsitePreviewMessage(
        preview,
        identity,
        {
          type: "edit-input",
          blockId: "hero-1",
          fieldKey: "headline",
          value: "Rejected headline",
        },
        "http://attacker.example",
      );
      expect((screen.getByPlaceholderText("Headline") as HTMLInputElement).value).toBe(
        "Website headline",
      );

      dispatchWebsitePreviewMessage(preview, identity, {
        type: "edit-input",
        blockId: "hero-1",
        fieldKey: "notAField",
        value: "Ignored",
      });
      dispatchWebsitePreviewMessage(preview, identity, {
        type: "edit-input",
        blockId: "hero-1",
        fieldKey: "primaryUrl",
        value: "#features",
      });
      await waitFor(() =>
        expect(
          (screen.getByPlaceholderText("/help/getting-started") as HTMLInputElement).value,
        ).toBe("#features"),
      );

      dispatchWebsitePreviewMessage(preview, identity, { type: "shortcut", action: "undo" });
      await waitFor(() =>
        expect(
          (screen.getByPlaceholderText("/help/getting-started") as HTMLInputElement).value,
        ).toBe(""),
      );
      dispatchWebsitePreviewMessage(preview, identity, { type: "shortcut", action: "redo" });
      await waitFor(() =>
        expect(
          (screen.getByPlaceholderText("/help/getting-started") as HTMLInputElement).value,
        ).toBe("#features"),
      );
      dispatchWebsitePreviewMessage(preview, identity, { type: "shortcut", action: "save" });
      await waitFor(() => expect(saveEditablePage).toHaveBeenCalledOnce());

      expect(screen.getAllByText("Pull quote")).toHaveLength(1);
      dispatchWebsitePreviewMessage(preview, identity, {
        type: "block-action",
        blockId: "quote-1",
        action: "duplicate",
      });
      await waitFor(() => expect(screen.getAllByText("Pull quote")).toHaveLength(2));
      dispatchWebsitePreviewMessage(preview, identity, {
        type: "block-action",
        blockId: "quote-1",
        action: "remove",
      });
      await waitFor(() => expect(screen.getAllByText("Pull quote")).toHaveLength(1));
      dispatchWebsitePreviewMessage(preview, identity, { type: "shortcut", action: "undo" });
      await waitFor(() => expect(screen.getAllByText("Pull quote")).toHaveLength(2));

      const open = vi.spyOn(window, "open").mockReturnValue(null);
      dispatchWebsitePreviewMessage(preview, identity, { type: "open-link", href: "#features" });
      dispatchWebsitePreviewMessage(preview, identity, {
        type: "open-link",
        href: "javascript:alert(1)",
      });
      expect(open).toHaveBeenCalledOnce();
      expect(String(open.mock.calls[0]?.[0])).toBe("http://localhost:4001/#features");
      expect(open.mock.calls[0]?.[2]).toBe("noopener,noreferrer");

      dispatchWebsitePreviewMessage(preview, identity, {
        type: "request-image",
        blockId: "hero-1",
        fieldKey: "imageSrc",
        altKey: "imageAlt",
      });
      expect(await screen.findByRole("dialog", { name: "Replace image" })).toBeTruthy();
      fireEvent.click(await screen.findByTitle("Use fixture.png"));
      await waitFor(() =>
        expect(
          (screen.getByPlaceholderText("/screenshots/page-tree-dark.png") as HTMLInputElement)
            .value,
        ).toBe("http://127.0.0.1:55221/fixture.png"),
      );
      fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
      await waitFor(() =>
        expect(screen.queryByRole("dialog", { name: "Replace image" })).toBeNull(),
      );
      expect(
        (screen.getByPlaceholderText("/screenshots/page-tree-dark.png") as HTMLInputElement).value,
      ).toBe("");
    },
  );

  it("restores the initial Hero value when inline editing is cancelled", async () => {
    await renderRoute();
    await screen.findByText("Product launch");
    const preview = screen.getByTitle("Live page preview") as HTMLIFrameElement;
    await waitFor(() => expect(preview.srcdoc).toContain("Today"));

    dispatchPreviewMessage(preview, {
      type: "edit-start",
      id: "hero-1",
      fieldKey: "subheadline",
    });
    dispatchPreviewMessage(preview, {
      type: "edit-input",
      id: "hero-1",
      fieldKey: "subheadline",
      value: "Temporary copy",
    });
    dispatchPreviewMessage(preview, {
      type: "edit-cancel",
      id: "hero-1",
      fieldKey: "subheadline",
    });

    await waitFor(() =>
      expect(
        (screen.getByPlaceholderText("Supporting sentence") as HTMLTextAreaElement).value,
      ).toBe("Today"),
    );
    expect(screen.getByText("All changes saved")).toBeTruthy();
  });

  it("saves a concept, publishes, and reports save failures", async () => {
    await renderRoute();
    await screen.findByText("Product launch");
    fireEvent.click(screen.getByRole("button", { name: "Save concept" }));
    await waitFor(() => expect(saveEditablePage).toHaveBeenCalledWith(expect.anything(), false));
    expect(await screen.findByText("Concept saved")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Publish" }));
    await waitFor(() => expect(saveEditablePage).toHaveBeenCalledWith(expect.anything(), true));

    vi.mocked(saveEditablePage).mockRejectedValueOnce(new Error("save exploded"));
    fireEvent.click(screen.getByRole("button", { name: "Save concept" }));
    expect(await screen.findByText("save exploded")).toBeTruthy();
  });

  it("switches between the editable concept and read-only live version", async () => {
    const concept = makePage();
    concept.status = "published";
    concept.conceptRevision = {
      id: "concept-2",
      version: 2,
      createdAt: "2026-07-15T12:00:00.000Z",
    };
    concept.publishedRevision = {
      id: "published-1",
      version: 1,
      publishedAt: "2026-07-14T12:00:00.000Z",
      sourceConceptRevisionId: "concept-1",
      snapshot: {
        title: concept.title,
        slug: concept.slug,
        path: concept.path,
        blocks: [
          {
            id: "hero-1",
            type: "hero",
            data: { eyebrow: "News", headline: "Live headline", subheadline: "Today" },
          },
        ],
        seoTitle: concept.seoTitle,
        seoDescription: "Published description",
        socialImage: null,
        preferredChildTemplate: null,
        validationStatus: "ready",
      },
    };
    vi.mocked(loadEditablePage).mockResolvedValueOnce(concept);
    vi.mocked(discardEditablePageConcept).mockResolvedValueOnce({
      ...concept,
      blocks: concept.publishedRevision.snapshot.blocks,
      seoDescription: "Published description",
      conceptRevision: { ...concept.conceptRevision, id: "concept-1" },
    });

    await renderRoute();
    expect(await screen.findByText(/unpublished changes/)).toBeTruthy();
    await waitFor(() =>
      expect((screen.getByTitle("Live page preview") as HTMLIFrameElement).srcdoc).toContain(
        "Launch",
      ),
    );
    fireEvent.click(screen.getByRole("button", { name: "View published" }));
    expect(
      await screen.findByLabelText("Published page details (read-only)", {}, { timeout: 5_000 }),
    ).toBeTruthy();
    await waitFor(() =>
      expect((screen.getByTitle("Live page preview") as HTMLIFrameElement).srcdoc).toContain(
        "Live headline",
      ),
    );
    expect(screen.getByRole("button", { name: "Save concept" }).hasAttribute("disabled")).toBe(
      true,
    );

    fireEvent.click(screen.getByRole("button", { name: "Edit concept" }));
    fireEvent.click(screen.getByRole("button", { name: "Discard concept" }));
    await waitFor(() => expect(discardEditablePageConcept).toHaveBeenCalledWith(pageId));
  });

  it("deletes a page and reports deletion failures", async () => {
    await renderRoute();
    await screen.findByText("Product launch");
    fireEvent.click(screen.getByRole("button", { name: "Page information" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete this page" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete page" }));
    await waitFor(() => expect(deleteEditablePage).toHaveBeenCalledWith(pageId));
    expect(navigate).toHaveBeenCalledWith({ to: "/" });

    pageId = `delete-fail-${testNumber}`;
    vi.mocked(loadEditablePage).mockResolvedValueOnce(makePage());
    vi.mocked(deleteEditablePage).mockRejectedValueOnce(new Error("delete failed"));
    cleanup();
    await renderRoute();
    await screen.findByText("Product launch");
    fireEvent.click(screen.getByRole("button", { name: "Page information" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete this page" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete page" }));
    expect(await screen.findByText("delete failed")).toBeTruthy();
  });
});
