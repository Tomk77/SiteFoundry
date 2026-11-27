# Page editor and content composition

- Status: Implemented (initial block-composition scope)
- Owner: Unassigned
- Created: 2026-07-28
- Last updated: 2026-08-28
- Related specifications: Page tree, page templates, revisions, GraphQL API, REST API

## Summary

Pages contain an ordered list of content blocks. Editors can add, edit, reorder, and remove blocks in
the page editor. Every explicit save stores the complete list in a new immutable concept revision;
publishing creates a separate published snapshot used by delivery APIs.

The initial block catalog is code-defined. Templates copy block values into new pages but do not retain
control over those pages.

## Block catalog

The supported blocks are:

- `hero`: eyebrow, headline, supporting copy, two actions, highlights, and an optional image.
- `richtext`: paragraph-oriented body copy.
- `quote`: quotation and optional attribution.
- `image`: image metadata and caption.
- `cta`: heading, supporting copy, and two actions.
- `metrics`: compact value/label proof points.
- `steps`: section copy and an ordered set of icon, title, and body items.
- `feature`: feature copy, benefits, and one of image, redirect, record, or code visuals.
- `pageList`: section copy and a bounded list of live published pages.
- `faq`: section copy and question/answer items.

Blocks have stable string identifiers, a type, a version, and scalar string data in persisted JSON.
Delivery GraphQL converts repeated scalar values into strongly typed item objects.

## Repeated-field authoring

The initial editor uses line-oriented fields until a reusable nested-item editor is implemented:

- highlights and benefit points: one item per line;
- metrics: `value | label`;
- steps: `icon | title | body`;
- redirect examples: `source | destination | status`;
- record fields: `label | value`;
- FAQ entries: `question | answer`.

The last column may contain additional `|` characters. Empty lines are ignored. `pageList` text may use
`{siteName}`, and metric values may use `{pageCount}`; consuming websites replace these delivery-time
tokens with public site data.

## Delivery

REST preserves the ordered block JSON. GraphQL exposes an ordered `PageBlock` union with one strongly
typed variant per catalog entry. Templates never create GraphQL types.

Published delivery remains token-gated and read-only. Concept content is not exposed by publishable
tokens.

## Visual editing proof of concept

The generated administration preview supports direct plain-text editing for every non-image Hero
field: eyebrow, headline, supporting copy, both action labels and destinations, and highlights. These
fields and their sidebar controls are two synchronized surfaces over the same in-memory concept.

- Clicking Hero copy places the caret in the preview; the matching sidebar field is highlighted but
  does not take focus.
- Hover, selection, focus, and empty-field placeholders make editable regions visible.
- Single-line fields commit on Enter or blur. Multiline fields accept Enter and commit on blur or
  Control/Command+Enter.
- Escape restores the field value and editor save-status label from the start of the edit.
- Paste is normalized to plain text. Published-version previews remain read-only.
- Image path, alt text, and image label remain sidebar-only during this proof of concept.
- The iframe document is not replaced while a field is active, preserving its caret and selection.

This generated document remains an administration-owned fallback and is separate from confidential
draft delivery.

When a site has a Preview website URL, the editor now loads that real consuming website instead of the
generated document. The separately installable preview package synchronizes the in-memory concept over
an exact-origin browser bridge. The website renders the whole concept with its own components, so
every sidebar field updates the real page while typing. Editors can type directly into annotated
text, replace images through an asset picker with upload, and edit link labels and destinations on
the page (see [live preview](live-preview.md) and [ADR 0009](../decisions/0009-visual-editing-in-website-preview.md)).
Selecting a field on the page highlights and reveals the matching sidebar field without taking
keyboard focus. Image path fields in the sidebar offer the same asset picker. The generated preview
remains the fallback when no preview website is configured. Neither preview mode changes public
delivery until Publish.

## Validation

- Page SEO descriptions participate in readiness validation.
- Standalone image blocks require alt text.
- Hero and feature blocks require alt text when an image path is present.
- The page editor keeps authored order unchanged in concept and published snapshots.

## Deferred work

- Rich text editing and portable rich-text delivery.
- Dedicated nested-item controls instead of line-oriented entry.
- Media-library references instead of string image paths.
- User-defined block types or custom website components.
- Inline visual editing for non-Hero blocks and image/media controls.
- Draft preview delivery and confidential preview tokens.
- Arbitrary revision browsing and restoration.
