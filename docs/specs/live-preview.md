# Live preview

- Status: Working specification (website-iframe visual editing implemented as a Hack Friday experiment)
- Owner: Unassigned
- Created: 2026-08-28
- Last updated: 2026-11-27
- Related specifications: Page editor, revisions, authentication, permissions, REST API, GraphQL API

## 1. Summary

The page editor can render the consuming website inside its preview iframe while keeping the current
concept in the administration application. A small website package provides a versioned, secure
bridge for block selection and inline field editing. Public website requests remain published-only.

The first vertical slice connected one company's website and supported direct editing of the Hero
headline. The Hack Friday Claude candidate extends it: the website renders the whole concept with its
own components, and editors change text, images, and links on the page
([ADR 0009](../decisions/0009-visual-editing-in-website-preview.md)). The generated administration
preview remains the fallback when no preview website is configured.

## 2. Goals

- Render the real consuming website and its own components and styles inside the page editor.
- Show unsaved editor state in the embedded preview without changing the public website.
- Preserve explicit Save concept and Publish semantics.
- Provide a separately installable, framework-neutral website bridge package.
- Keep the protocol site-scoped, versioned, and usable by future framework adapters.

## 3. Non-goals

- Reading concepts through REST or GraphQL.
- Shareable or standalone confidential preview sessions.
- A managed media library. Image fields remain URL strings.
- Rich text formatting.
- Inferring field identity from arbitrary website markup without website integration.
- Supporting more than one website for a company in the initial product scope.

## 4. Users and permissions

One company has one website and multiple account memberships. The website preview configuration is
site-owned, not user-owned. An account must already be authorized to load and edit the page in the
administration application before its in-memory concept can be sent to the configured website origin.

Existing page-save and publication authorization remains authoritative. The bridge grants no database,
REST, GraphQL, Supabase, or administration capability to the consuming website.

## 5. Terminology

- **Host:** the authenticated Scaffold CMS editor containing the iframe.
- **Preview client:** the consuming website running the Scaffold preview package in the iframe.
- **Concept snapshot:** the current in-memory page state, including unsaved edits.
- **Published website:** the consuming website opened normally without preview mode.
- **Channel:** a per-editor iframe identifier used to reject stale or unrelated messages.

## 6. User journeys

### Journey: Edit a website headline in place

1. An authorized editor opens a page whose site has a preview URL.
2. Scaffold CMS loads the page path from that real website in an iframe.
3. The installed preview package identifies the site and completes an origin-checked handshake.
4. Scaffold CMS sends the in-memory concept snapshot.
5. The editor selects and types into the Hero headline on the website.
6. The sidebar mirrors the value without taking focus.
7. Escape restores the value from the start of the edit; blur or Enter commits it locally.
8. Save concept persists a shared draft revision; Publish changes public delivery.

## 7. Functional requirements

- **REQ-001:** Normal website requests must continue to read published delivery data only.
- **REQ-002:** Preview mode must activate only when the package sees an iframe preview marker and a
  channel identifier.
- **REQ-003:** The host and client must validate message source, exact origin, site key, channel, and
  protocol version.
- **REQ-004:** The initial host snapshot must replace the rendered Hero headline without a database
  write.
- **REQ-005:** Sidebar headline changes must update the website iframe.
- **REQ-006:** Inline headline input must update the same in-memory editor field used by the sidebar.
- **REQ-007:** The active inline field must not be replaced while typing, preserving caret and
  selection.
- **REQ-008:** Published-version preview must be read-only.
- **REQ-009:** The generated preview must remain available when no website preview URL is configured.
- **REQ-010:** Selecting a block or field in either surface must synchronize the other surface.
- **REQ-011:** In preview, the website must render the editor's current blocks with its public
  components, so any sidebar change, including lists and added or reordered blocks, shows at once.
- **REQ-012:** A click in annotated text must place the caret at the clicked position, on the first
  click too. Typing, selection replacement, backspace, and plain-text paste must behave as in a text
  field. Enter commits a single-line field, Escape restores the value from the start of the edit.
- **REQ-013:** Clicking an image must select its field and offer a way to choose an existing asset or
  upload one. A choice must update the concept at once. Cancel must restore the previous image and alt
  text. An unsupported file or failed upload must explain itself and keep the current image.
- **REQ-014:** The first click on an editable link must select it for editing and must never navigate.
  The editor must be able to change its label and destination on the page and open the destination in
  a new tab. Destinations are root-relative paths, anchors, or HTTPS addresses.
- **REQ-015:** No link in a preview, editable or read-only, may navigate the iframe.
- **REQ-016:** Every visible field of a homepage block must be editable on the page, including single
  items and `|` columns of list fields, paragraphs of multi-paragraph fields, and multi-line code.
  Fields that display a resolved `{token}` must show their stored text while being edited.
- **REQ-018:** While an item of a list field is being edited, the page must offer move up, move
  down, add below, and remove, by toolbar and by keyboard (Alt+Up, Alt+Down, Enter in one-column
  lists). The caret follows a moved item and lands in a new one.
- **REQ-019:** Save (Cmd/Ctrl+S), undo, and redo must work whether keyboard focus is in the editor
  or on the page. Undo and redo cover every content change, including images and list structure,
  and end an edit in progress on the page without applying it. Typing in a field keeps the
  browser's own text undo until that field is left.
- **REQ-020:** Dropping an image file on an image on the page uploads it and replaces the image,
  with the same validation and messages as the asset picker. A file dropped elsewhere does nothing.
- **REQ-021:** The editor can highlight on the page every field that differs from the published
  version.
- **REQ-022:** The link destination field suggests anchors and internal paths found on the page.
- **REQ-023:** The field being edited on the page is tagged with its block and field name.
- **REQ-024:** The selected block shows a toolbar on the page to move it up or down, duplicate it,
  or remove it. The page scrolls to the block after the action. Undo covers each action.
- **REQ-025:** With "show changes" on, the editor lists every unpublished field change; choosing
  one reveals that field on the page and in the sidebar.
- **REQ-026:** An image on the clipboard pasted while an image is selected replaces that image.
- **REQ-017:** Emptying a list item and leaving it removes the item. Quick edits to neighbouring
  items of one field must not overwrite each other.

## 8. States and lifecycle

The embedded preview has generated-fallback, connecting, and connected states. Its concept snapshot
is ephemeral and lives only in the editor and iframe page. It does not create a revision. Save
concept and Publish retain the lifecycle defined by the revisions specification.

## 9. Data and relationships

The initial product relationship is Company -> one Website -> many account memberships. The bridge
still carries a stable site key so a future company-to-many-websites model does not require a protocol
redesign. Blocks and fields use their existing stable identifiers.

The current `sites.preview_url` is the base URL for the consuming website. The CMS combines it with the
page path, a non-secret preview query marker, and a channel identifier stored in the URL fragment.

## 10. Validation and errors

Invalid preview URLs fall back to the generated preview. Connection failures keep the sidebar editor
usable and can be retried with the existing refresh control; an automatic disconnected fallback is
deferred. Messages with a mismatched origin, window, site, channel, version, block, or field are
ignored. The public website remains usable when the package is absent or the CMS is unavailable.

## 11. API requirements

The initial iframe proof of concept adds no concept REST or GraphQL reads. The public delivery APIs
remain published-only. A future confidential preview API must use a separate credential type and must
not weaken publishable-token behavior.

The package protocol is JSON-serializable and framework-neutral. Version 2 supports ready, snapshot,
selection with a field kind, inline-edit lifecycle, image requests and dropped image files, opening
a link destination, editor shortcuts, releasing an edit, changed-field marks, scroll, and
scroll-restoration messages. Both sides ignore messages from another version.

Uploads go from the authenticated editor to a public Supabase Storage bucket under the bucket's own
policies. The concept stores the public object URL.

## 12. UI behaviour

The real website is the default preview when configured. Existing desktop, tablet, mobile, refresh,
selection, sidebar highlighting, and save-status behaviors remain. Preview-only outlines reveal
connected blocks and fields. The public site receives no outlines or editing behavior.

## 13. Performance and scale

The initial page snapshot is small enough to send as one structured-clone message. Field input updates
stay local to the host and active iframe field. Larger block collections may later use patches rather
than repeated snapshots.

## 14. Security and privacy

- Never place a service-role key, Supabase session, administration token, or confidential draft token
  in the iframe URL, website HTML, or client storage.
- Use exact `postMessage` target origins; wildcard target origins are not allowed.
- Validate `event.source` as well as origin and message identity.
- Preview URLs may use HTTP only for localhost development; production preview origins require HTTPS.
- The iframe receives only the page state already visible to the authorized editor.
- The CMS applies an edit only when the block exists and the field key belongs to that block type.
- The CMS opens a link destination only when it is HTTPS or on the preview website's own origin.
- The asset picker and uploads run in the CMS with the editor's session. The website gets URLs only.

## 15. Local development and production

Local development uses CMS `http://localhost:4000` and website `http://localhost:4001`. Production
websites configure their CMS origin when installing the package and configure their preview base URL
in Site Settings. The package is developed in a separate Git repository and consumed as a local file
dependency during the proof of concept.

## 16. Accessibility

Inline fields expose textbox semantics, keyboard focus, Enter commit, Escape cancel, plain-text paste,
and visible focus outlines. Selection must not rely on color alone. Published and non-preview website
rendering preserves the website's original semantics.

## 17. Observability and operations

The editor exposes connection state. Client error reporting, persistent connection metrics, and audit
events are deferred; future reporting must not include page content or credentials.

## 18. Acceptance criteria

1. The Home editor displays the real local website in its iframe.
2. The embedded headline reflects unsaved concept data while a normal website tab stays published.
3. Headline edits in the iframe mirror to the sidebar without losing the caret.
4. Escape restores the original headline and save-status label.
5. Save concept persists a draft without changing public delivery; Publish changes public delivery.
6. Wrong-origin, wrong-window, wrong-site, wrong-channel, and wrong-version messages are ignored.
7. The website behaves normally when preview mode is absent.
8. CMS, website, and package checks pass.

## 19. Edge cases

- A changed or unpublished path may require a dedicated website preview route in a later milestone.
- Refreshing the iframe replays the current snapshot and selected field after the new handshake.
- A disconnected website leaves sidebar editing available; automatic generated-preview fallback is
  deferred.
- Concurrent saved concepts continue to use the existing stale-revision guard.

## 20. Deferred work

- Remaining non-image Hero fields and all other blocks.
- Preview-only controls for fields that are not visibly rendered, such as link destinations.
- Full-page client render adapters for structural block additions, removal, and reordering.
- Confidential saved-concept delivery for standalone or shareable preview tabs.
- Published-data fetching helpers and typed REST/GraphQL clients.
- Package adapters beyond the initial React hook.
- Multiple websites per company.

## 21. Open questions

- Whether the eventual published-delivery SDK and preview bridge remain one package or use coordinated
  packages with shared protocol exports.
- Whether production iframe policy belongs in generated integration code or website deployment
  documentation.

## 22. Decision log

| Date | Decision | Reason |
| --- | --- | --- |
| 2026-08-28 | Use a parent-driven in-memory concept snapshot for embedded preview. | It preserves unsaved editing without exposing a draft credential or changing public delivery. |
| 2026-08-28 | Start with one company, one website, and multiple account memberships. | This matches the current product scope while stable site keys preserve future expansion. |
| 2026-08-28 | Implement the bridge as a separate framework-neutral package with an initial React adapter. | Consuming websites should opt in without depending on the CMS framework. |
