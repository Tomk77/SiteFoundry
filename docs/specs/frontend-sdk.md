# Frontend SDK and preview bridge package

- Status: Working specification (initial preview bridge package implemented)
- Owner: Unassigned
- Created: 2026-08-28
- Last updated: 2026-11-27
- Related specifications: Live preview, REST API, GraphQL API, page editor

## Summary

`@scaffold-cms/preview` is a separately versioned Git package installed by consuming websites. Its
framework-neutral core owns the versioned preview protocol, secure iframe handshake, stable block and
field attributes, selection, and inline-edit lifecycle. The initial React adapter exposes a hook that
activates the runtime only inside a Scaffold CMS preview iframe.

The package does not fetch concepts, persist content, or grant administration access. Normal website
rendering remains owned by the consuming website and reads published data through its existing REST or
GraphQL integration.

The CMS and Scaffold marketing website each install the same `vendor/scaffold-cms-preview-0.1.0.tgz`
archive. It was built with `pnpm pack` from preview-package commit `aa7d5b5`. Update the archive and
lockfile in both applications together when changing the preview protocol.

## Initial contract

- Package name: `@scaffold-cms/preview`.
- Core exports: protocol version, URL construction, message guards, DOM runtime, and block/field
  attribute helpers.
- React export: `@scaffold-cms/preview/react` with `useScaffoldPreview`.
- Website configuration: stable site key and exact CMS origin.
- Activation: `?sc-preview=1` plus a channel identifier in the URL fragment.
- Markup integration: websites explicitly annotate stable block and field identifiers.
- Version 1 proof of concept: the Scaffold marketing website annotates the homepage Hero headline.

## Visual editing contract (protocol version 2)

- `scaffoldBlockProps(blockId)` marks a block. `scaffoldEditableFieldProps(fieldKey, mode)` marks
  plain text. `scaffoldLinkFieldProps(urlKey)` marks a link whose visible label is an editable text
  field. `scaffoldImageFieldProps(srcKey, altKey)` marks an image.
  `scaffoldItemFieldProps(fieldKey, index, part, parts, separator)` marks one item, or one `|`
  column of an item, of a list field; `readItemPart` and `writeItemPart` are the matching rules.
- `createScaffoldPreviewBridge` exposes `getState()` and `subscribe()` with the current blocks, the
  editable flag, and the field being typed in. The React adapter returns the same state from
  `useScaffoldPreview` and offers `ScaffoldText`, which never re-renders the text an editor is typing.
- The package draws its link popover and image control in a shadow root and removes them, with its
  styles, outside preview.
- `linkDestinationProblem(value)` is the shared rule for acceptable link destinations.

## Security requirements

- No Supabase, administration, service-role, confidential preview, or persistence credential enters
  the iframe URL, website HTML, package storage, or preview messages.
- Both sides validate window source, exact origin, site key, channel, and protocol version.
- Normal visits remain inert even though the package is installed.
- Preview content remains in browser memory until the existing CMS save action persists it.

## Compatibility direction

The protocol remains framework-neutral. React and Next.js are the first consuming integration, not a
requirement for other websites. Future adapters may wrap the same core for Vue, Svelte, or vanilla DOM
applications. Protocol changes require explicit version negotiation before backward compatibility is
promised.

## Deferred work

- Published REST/GraphQL fetching helpers.
- Full-page render-state adapters for structural block changes.
- Framework adapters beyond React.
- Confidential standalone preview sessions.
- Typed content-query generation.
- Package publication and long-term compatibility policy.

## Acceptance criteria

1. The package builds, typechecks, and tests independently from both applications.
2. A website without preview URL markers behaves normally.
3. A correctly identified CMS parent can synchronize an annotated field.
4. Wrong-origin messages cannot read or change the annotated field.
5. The consuming website and CMS depend on the same versioned protocol implementation.
