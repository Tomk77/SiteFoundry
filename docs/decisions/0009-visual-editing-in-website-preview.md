# ADR 0009: Render the concept in the website preview and edit text, images, and links in place

- Status: Accepted (Hack Friday experiment, Claude candidate)
- Date: 2026-11-27

## Context

ADR 0004 embeds the consuming website and lets the authenticated editor send its in-memory concept
over an exact-origin bridge. The first slice patched one annotated Hero headline in server-rendered
published markup. That cannot show list fields, conditional elements, replaced images, changed links,
or added and reordered blocks, and it gave editors no way to change images or links on the page.

## Decision

- The website keeps server-rendering published content for visitors. Inside the CMS preview only, a
  small client root swaps in the editor's blocks and renders them with the website's own block
  components. The renderer is lazy-loaded, so public visits do not download it.
- The website shapes editor blocks the same way the published GraphQL contract delivers them, then
  validates them with its existing schema before rendering.
- Text fields are plain-text `contenteditable` elements whose children React renders once and then
  leaves alone. Re-rendering with new editor state never touches the field being typed in, so the
  caret and selection survive every snapshot.
- List fields stay one stored string. The website marks each rendered item with its position and,
  for `|` separated lines, its column. The package rebuilds the whole field value from the edited
  piece, so the CMS still receives ordinary field edits. Adding, removing, and reordering items work
  the same way from a toolbar the package shows next to the item being edited. Fields that display resolved tokens switch
  to their stored text while they are edited.
- The preview package owns the on-page controls and draws them in a shadow root: a link-destination
  popover and a "Replace image" control. It intercepts every link click in the capture phase, so
  neither the browser nor the website's router navigates while editing.
- Link destinations are limited to root-relative paths, anchors, and HTTPS addresses. The package
  rejects anything else before it reaches the concept. "Open" asks the CMS parent to open the
  destination in a new tab.
- Images stay URL strings in the existing image fields. The CMS asset picker lists and uploads to a
  public Supabase Storage bucket with the editor's own session and stores the public object URL.
  The iframe never receives storage or session credentials.
- Undo and redo live in the editor as a history of the content blocks. Shortcuts pressed on the page
  are forwarded to it, and the editor tells the page to drop an edit in progress before it applies
  a history step. Dropped image files cross the bridge as `File` objects and are validated and
  uploaded by the editor, never by the website.
- The protocol version is 2. It adds field kinds, `request-image`, and `open-link`.

## Consequences

- Every inspector field updates the real page as the editor types, including lists and structure.
- The website must annotate blocks, text fields, links, and images, and must be able to render its
  block components in the browser.
- The block-shaping rules now exist in the CMS GraphQL resolvers and in the website preview. They
  must change together until a shared helper is published.
- Uploaded images are public as soon as they are stored, before the page is published. Object names
  are unguessable but not secret.
- Media is still a URL, not a managed media reference. Deleting an object breaks pages that use it.

## Revisit when

- The media library specification introduces managed assets, folders, and usage tracking.
- A published SDK can own the block-shaping rules for both delivery and preview.
- Draft images must stay private until publication.
