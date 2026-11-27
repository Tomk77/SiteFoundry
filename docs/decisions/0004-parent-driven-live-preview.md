# ADR 0004: Use a parent-driven website preview bridge

- Status: Accepted
- Date: 2026-08-28

## Context

The administration editor initially generated its own iframe document. That proof of concept supports
inline Hero editing but cannot represent the consuming website's real components or styles. Public
delivery APIs intentionally expose immutable published snapshots only, while the editor must preview
unsaved in-memory values.

## Decision

Embed the configured consuming website and let the authenticated administration parent send the
current page snapshot after a versioned, exact-origin `postMessage` handshake.

- Keep normal website delivery published-only.
- Do not issue a draft credential for the embedded proof of concept.
- Put the website runtime and framework adapters in the separate `@scaffold-cms/preview` package.
- Identify sites, blocks, fields, channels, and protocol versions explicitly.
- Require both sides to validate window source, exact origin, site key, channel, and protocol version.
- Allow the active inline field to own its DOM until commit or cancel so state synchronization does
  not destroy the caret.
- Keep the generated administration preview as a fallback during incremental website integration.

## Consequences

- Editors see the real website while public visitors continue to see published content.
- Unsaved page content is shared only with the administrator-configured preview origin in browser
  memory.
- Websites must install the package and annotate stable block and field identities; arbitrary markup
  cannot be inferred safely.
- Standalone or shareable preview still requires a separate confidential-token design.
- Framework-specific adapters remain outside the CMS domain model.

## Revisit when

- Preview sessions must work without an open authenticated editor parent.
- Multiple websites per company are introduced.
- Large documents require patch-based rather than snapshot-based synchronization.
- The bridge protocol is stable enough to guarantee long-term backward compatibility.
