# Live preview

- Status: Working specification (initial website-iframe proof of concept implemented)
- Owner: Unassigned
- Created: 2026-08-28
- Last updated: 2026-08-28
- Related specifications: Page editor, revisions, authentication, permissions, REST API, GraphQL API

## 1. Summary

The page editor can render the consuming website inside its preview iframe while keeping the current
concept in the administration application. A small website package provides a versioned, secure
bridge for block selection and inline field editing. Public website requests remain published-only.

The initial vertical slice connects one company's website, renders its real homepage in the editor,
and supports direct editing of the Hero headline. The existing generated administration preview
remains a fallback while other fields and block types are migrated.

## 2. Goals

- Render the real consuming website and its own components and styles inside the page editor.
- Show unsaved editor state in the embedded preview without changing the public website.
- Preserve explicit Save concept and Publish semantics.
- Provide a separately installable, framework-neutral website bridge package.
- Keep the protocol site-scoped, versioned, and usable by future framework adapters.

## 3. Non-goals

- Reading concepts through REST or GraphQL.
- Shareable or standalone confidential preview sessions.
- Inline editing of images or non-Hero blocks in the initial slice.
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

The package protocol is JSON-serializable and framework-neutral. Version 1 supports ready, snapshot,
selection, inline-edit lifecycle, scroll, and scroll-restoration messages.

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
