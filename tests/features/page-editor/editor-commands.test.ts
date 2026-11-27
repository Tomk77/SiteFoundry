import { changedFields } from "@/features/page-editor/use-editor-commands";
import type { ContentBlock, EditablePage } from "@/lib/page-editor";
import { describe, expect, it } from "vitest";

function pageWith(blocks: ContentBlock[], published: ContentBlock[] | null) {
  return {
    blocks,
    publishedRevision: published ? { snapshot: { blocks: published } } : null,
  } as unknown as EditablePage;
}

describe("changed fields", () => {
  const hero: ContentBlock = {
    id: "hero",
    type: "hero",
    data: { headline: "Published", eyebrow: "News", imageSrc: "/a.png" },
  };

  it("lists the fields that differ from the published page", () => {
    const concept: ContentBlock = {
      ...hero,
      data: { headline: "Concept", eyebrow: "News", imageSrc: "/a.png", subheadline: "New" },
    };
    expect(changedFields(pageWith([concept], [hero]))).toEqual([
      { blockId: "hero", fieldKey: "headline" },
      { blockId: "hero", fieldKey: "subheadline" },
    ]);
  });

  it("treats every filled field of a new block as changed and ignores empty ones", () => {
    const added: ContentBlock = { id: "cta", type: "cta", data: { heading: "Go", body: "" } };
    expect(changedFields(pageWith([hero, added], [hero]))).toEqual([
      { blockId: "cta", fieldKey: "heading" },
    ]);
  });

  it("reports nothing for a page that was never published", () => {
    expect(changedFields(pageWith([hero], null))).toEqual([]);
    expect(changedFields(null)).toEqual([]);
  });
});
