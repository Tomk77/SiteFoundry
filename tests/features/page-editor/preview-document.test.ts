import { describe, expect, it } from "vitest";

import { previewDocument } from "@/features/page-editor/preview-document";

describe("page editor preview document", () => {
  it("escapes content and makes every non-image Hero field inline editable", () => {
    const document = previewDocument([
      {
        id: "hero-1",
        type: "hero",
        data: {
          headline: '<script>alert("no")</script>',
          primaryUrl: "/start",
          imageLabel: "Browser preview",
        },
      },
    ]);

    expect(document).toContain("&lt;script&gt;alert(&quot;no&quot;)&lt;/script&gt;");
    expect(document).not.toContain('<script>alert("no")</script>');
    expect(document).toContain('data-field-key="primaryUrl"');
    expect(document).toContain('data-field-key="highlights"');
    expect(document).toContain('contenteditable="plaintext-only"');
    expect(document).toContain('<div class="ph">Browser preview</div>');
    expect(document).not.toContain('data-field-key="imageLabel"');
    expect(document).toContain("sc-preview");
    expect(document).toContain("edit-input");
    expect(document).toContain("edit-cancel");
    expect(document).toContain("restore-scroll");
  });

  it("keeps the published preview read-only", () => {
    const document = previewDocument(
      [{ id: "hero-1", type: "hero", data: { headline: "Published" } }],
      { editable: false },
    );

    expect(document).not.toContain('contenteditable="plaintext-only"');
    expect(document).toContain('data-field-key="headline"');
  });
});
