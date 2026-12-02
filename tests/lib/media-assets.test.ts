import { imageFileProblem, maximumImageBytes, storageNameFor } from "@/lib/media-assets";
import { describe, expect, it } from "vitest";

describe("media assets", () => {
  it("accepts the image types the media bucket stores", () => {
    for (const type of ["image/png", "image/jpeg", "image/webp", "image/gif"]) {
      expect(imageFileProblem({ name: "photo", size: 1024, type })).toBe("");
    }
  });

  it("explains why a file cannot be used", () => {
    expect(imageFileProblem({ name: "logo.svg", size: 10, type: "image/svg+xml" })).toContain(
      "not a supported image",
    );
    expect(imageFileProblem({ name: "notes.pdf", size: 10, type: "application/pdf" })).toContain(
      "PNG, JPEG, WebP or GIF",
    );
    expect(
      imageFileProblem({ name: "huge.png", size: maximumImageBytes + 1, type: "image/png" }),
    ).toContain("larger than 10 MB");
    expect(imageFileProblem({ name: "empty.png", size: 0, type: "image/png" })).toContain("empty");
  });

  it("builds unique, URL-safe storage names", () => {
    expect(storageNameFor("Second Fixture (final).PNG", 1000)).toBe("second-fixture-final-rs.png");
    expect(storageNameFor("…", 1000)).toBe("image-rs");
    expect(storageNameFor("a.png", 1)).not.toBe(storageNameFor("a.png", 2));
  });
});
