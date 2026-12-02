# Project handoff

- Last updated: 2026-11-27
- Project stage: Functional proof of concept

## What this project is

Scaffold CMS is an open-source, headless CMS focused on real website workflows. It aims to replace the disconnected collection-first mental model of many headless CMS products with a canonical page tree that ordinary website editors can understand.

The CMS will serve content through REST and GraphQL. Consuming websites remain responsible for rendering.

## Current state

- The product name is **Scaffold CMS**. Administration copy, package metadata, documentation,
  preview/theme namespaces, delivery problem URIs, demo content, and newly issued publishable token
  prefixes use the Scaffold name.
- A TanStack Start administration application is implemented and builds successfully.
- Supabase authentication and database persistence support the proof of concept.
- Page tree, page editor, media flow, redirects, navigation, structured content, and personal settings have working UI flows.
- The Page Editor block catalog now includes hero, rich text, quote, image, CTA, metrics, steps,
  feature, published-page list, and FAQ blocks. Marketing blocks keep scalar persisted values for
  simple editing while GraphQL exposes strongly typed repeated-item lists. The standalone Next.js
  marketing website renders its published homepage in block order with no authorable marketing copy
  left hard-coded in the website.
- The Page Editor persists every explicit concept save as an immutable page revision, rejects stale
  concurrent saves, keeps the selected published snapshot live until explicit publication, and can
  switch to or restore the read-only live version. Autosave and arbitrary revision-history browsing
  remain deferred.
- The Page Editor generated preview has a Hero-only inline-editing proof of concept. Editors can type
  directly into every non-image Hero field while the sidebar mirrors values without taking focus;
  explicit concept saving is unchanged, published previews remain read-only, and Escape restores the
  field value and prior save-status label. Image fields and non-Hero blocks still use sidebar editing.
- The Page Editor can now embed the configured consuming website through the separate
  `@scaffold-cms/preview` Git package. The first exact-origin website-backed slice renders the real
  Scaffold marketing homepage and supports direct Hero headline editing while the sidebar mirrors
  values without taking focus. The editor sends only its ephemeral in-memory concept; normal website
  requests remain published-only, Save concept persists a draft, and Publish changes public delivery.
  The generated preview remains the fallback and retains its broader Hero proof of concept.
- The Hack Friday Claude candidate (2026-11-27, ADR 0009) turns that slice into visual editing. The
  website renders the editor's whole concept with its real components inside the preview. Editors
  type into text where they click, replace images through an asset picker that lists and uploads to
  a public storage bucket, and edit link labels and destinations on the page without navigating.
  Protocol version 2 adds field kinds, `request-image`, and `open-link`. The media bucket name comes
  from `VITE_SUPABASE_MEDIA_BUCKET` and defaults to the lab's `hack-friday-media`. Set it to the
  installation's public image bucket and provision its Storage policies before enabling uploads. The
  CMS and marketing website install the same packed bridge from `vendor/`. Results and restart steps
  are in `docs/experiments/hack-friday-claude-report.md`.
- Page templates are implemented as language-scoped database definitions with production editing, draft/published lifecycle, revision history, validation, fallback selection, usage reporting, and copy-on-create page creation.
- Site Settings has a Supabase-backed Tailwind implementation covering General, People & access, Languages, Domains & preview, and Advanced. It includes URL-restorable navigation, real accounts and memberships, role presets, scoped access, responsive layouts, persisted invitations, guarded ownership transfer and deletion, domain verification requests, and queued exports. RLS limits settings mutations to owners and administrators and limits other roles to a conservative view of their own access. Invitation delivery/acceptance, DNS verification, export generation, and the final formal permission contract remain unresolved.
- Administration source is feature-first. Every TanStack route is a thin typed adapter importing a feature through its public `index.ts`; the Page Editor is split into focused coordinator, model, preview, toolbar, panel, tab, and overlay modules, while navigation separates tree operations, cards, and previews. Remaining oversized proof-of-concept coordinators have explicit no-growth baselines.
- Tailwind CSS 4 is the administration styling system across the complete UI: authentication, loading states, app shell, Page Tree, Page Editor, Media, Redirects, Header Navigation, Footer, Structured Content, Page Templates, Personal Settings, Site Settings, shared dialogs, controls, and toasts. Route-owned stylesheets have been removed; `src/styles.css` now contains only the runtime theme, global element foundations, Tailwind theme registration, and shared keyframes imported from `src/animations.css`.
- The product vision and initial architecture are documented.
- Page-tree product discovery is complete enough for a working specification.
- Versioned REST and strongly typed GraphQL delivery APIs are implemented as token-gated TanStack
  server routes. They share a framework-neutral delivery model and expose published page/content
  snapshots, public site/language data, navigation, and redirects. Media remains empty because its UI
  has no persisted domain model yet.
- Site Settings includes an API access destination for site-owned publishable read tokens with one-time
  secret display, hashed storage, optional expiry and browser origins, last-used tracking, rate limits,
  and revocation. It also includes a site-scoped Apollo Sandbox embed with schema introspection,
  autocomplete, query building, response inspection, and a preconfigured hosted-Sandbox link;
  playground tokens remain in page memory and are never placed in external URLs. Confidential preview
  tokens and draft reads remain deferred.
- Access control (review WP1) is enforced in the database by migration
  `20261127120000_access_control.sql`: role presets including Publisher, access scopes, product
  sections and a separate publish capability; ownership tied to one owner membership; memberships and
  sites no longer insertable from the browser; API tokens generated, hashed and revoked by database
  functions; function-managed page and record columns locked; no page-tree cycles; URL-safe slugs; the
  legacy three-argument `move_page` removed. See [Permissions](docs/specs/permissions.md). **This
  migration is committed but not applied to the hosted project.**
- Database behaviour is tested: `tests/database/` replays every migration into in-process PGlite and
  runs RLS, grants, functions and triggers as different users (ADR 0005).
- No production deployment target has been selected.

## Start here on a new machine

For a disposable local database (Docker), see [docs/SETUP.md](docs/SETUP.md): `pnpm db:start`,
`pnpm db:reset`, `pnpm dev:local`.

```bash
git pull
pnpm install
pnpm generate-routes
pnpm typecheck
pnpm test
pnpm build
pnpm dev
```

Then read, in order:

1. [Specification index](SPEC_INDEX.md)
2. [Page tree specification](PAGE_TREE_SPEC.md)
3. [Product vision](docs/product/vision.md)
4. [Architecture overview](docs/architecture/overview.md)
5. [Architecture decisions](docs/decisions/README.md)

Also inspect `git status` before editing. Uncommitted work may belong to another session or machine.

## Confirmed product decisions

- The CMS is open source and headless.
- It provides REST and GraphQL APIs.
- It supports multiple sites.
- Every site language has an independent canonical page tree.
- Pages in different languages may be linked as translations without requiring matching structures.
- The canonical page tree controls URL structure, not visible header or footer navigation.
- Every language tree has one protected homepage.
- Pages are universal objects; News, Blog, and Landing are templates rather than rigid page types.
- Templates copy initial content into a page and have no continuing control over it.
- Any page may appear beneath any other page if the URL structure remains valid.
- Structural changes show every affected URL and create redirects for changed published URLs.
- A parent with children cannot be deleted until its children are moved.
- Previously published pages may be deleted without a redirect after an explicit choice.
- Every explicit save creates a permanent revision row.
- Autosave uses a separate temporary working copy.
- Editing published content leaves its current published revision live until the concept is published.
- Permissions must support site, language, subtree, and action scopes.
- Templates are edited by authorized users in production and stored in Supabase with immutable revision snapshots.
- Delivery requests require a site-owned publishable token and explicitly identify the site by stable key.
- REST and GraphQL use one universal Page type; templates do not create frontend API types.
- The shared schema and field registry is still code-defined and must be hardened before it becomes production-editable.

## Technical direction

- TanStack Start powers the initial administration application and early server layer.
- CMS domain logic must remain independent of React and TanStack.
- PostgreSQL is the intended first database.
- S3-compatible storage is the intended media-storage abstraction.
- Consuming websites must not be required to use React or TanStack.
- Administration styling uses Tailwind CSS 4 with CSS-first semantic tokens and local Base UI primitives. Tailwind remains outside the CMS domain and does not constrain consuming websites.

These are current directions, not permission to choose unrecorded libraries for authentication, database access, GraphQL, rich text, or migrations.

## How future Codex sessions should work

When asked to brainstorm or specify a feature:

1. Read the relevant existing specifications.
2. Identify contradictions and missing decisions.
3. Ask focused questions one at a time when the user prefers a conversational flow.
4. Reflect each answer back as concrete requirements.
5. Write or update the feature specification after the foundational questions are resolved.
6. Update [SPEC_INDEX.md](SPEC_INDEX.md) and this handoff when the project state changes materially.

When asked to implement a feature:

1. Confirm its specification is ready for implementation.
2. Surface unresolved decisions that materially affect the implementation.
3. Keep framework code outside the domain model.
4. Add tests proportionate to the behaviour and risk.
5. Run route generation, type checking, tests, and a production build.
6. Update the relevant specification and handoff with what actually changed.

## Known toolchain notes

- The project uses pnpm's `use-node-version` setting to ensure commands run under Node 22.19.
- Chokidar is constrained to version 4 because the generated Router CLI CommonJS watcher was incompatible with Chokidar 5 at project creation time.
- TanStack package versions are deliberately pinned while the framework remains close to its 1.0 transition.
- Styling architecture is recorded in ADR 0002. Do not add new feature-to-feature stylesheet imports or duplicate light/dark token sets; use the semantic utilities in `src/styles.css`.
- Tailwind class ordering is enforced by `prettier-plugin-tailwindcss`; the styling contract test prevents route-owned CSS from being reintroduced.
- ESLint keeps imports at the top of TypeScript modules, requires one declaration per statement, and enforces semantic padding around block statements and returns. Architecture size limits count non-empty lines so readability spacing is not penalized.
- Vitest files live under the top-level `tests/` directory, mirroring `src/`; source imports in tests use the `@/` alias, and the test-layout contract prevents test files from being colocated under `src/`.
- The feature-first route migration documented in `docs/architecture/frontend-structure.md` is complete. Shared UI remains feature-neutral; new routes are limited to 150 lines and new React modules to 350 lines; existing feature-screen exceptions may shrink but cannot grow.
- Database types are generated (`pnpm db:types`, CI job `database-types`). Do not edit
  `src/lib/database.generated.ts` by hand; widen nullable RPC arguments in `database.types.ts`.
- Database tests use PGlite pinned to `0.3.16` (PostgreSQL 17.5). Keep its major version close to the
  hosted project. PGlite ignores `statement_timeout`, so an unguarded infinite recursive query hangs
  the test run rather than failing.
- GitHub Actions runs formatting, linting, type checking, tests, route generation, and the production build for pushes to `main` and pull requests.
- The linked hosted Supabase project contains migration-history versions that do not match several local migration filenames. Site Settings migration `20260721213000` was applied directly through the linked Management API on 2026-07-21. Delivery migration `20260722200000_delivery_api.sql` was applied through the project-scoped Supabase MCP on 2026-07-22 and recorded remotely as version `20260722132018`, name `delivery_api`. Before using a future blanket `supabase db push`, reconcile the history through schema comparison; do not blindly replay or repair those entries.
- Marketing homepage migration `20260728152000` was applied through the same isolated CLI migration
  view on 2026-07-28. It created new concept and published homepage revisions containing the complete
  ordered marketing block set.

## Hosted Supabase migration audit (2026-11-27)

The SiteFoundry project was resumed. The hosted database matched a fresh replay of the repository
migrations for tables, columns, constraints, indexes, RLS policies, and triggers. Two function
definitions differed. The legacy three-argument page move had equivalent SQL with different
formatting. The signup fallback still used the old product name and was updated to match the repo.
The missing rebrand migration `20260725120000` was applied and recorded with its SQL. The live
concept and delivery functions were verified, and GraphQL returned all ten published homepage blocks.

The database has 18 history rows for 19 repository files. The hosted versions of several early
migrations differ from their filenames. The hosted history has separate page-move permission and
redirect-index entries, and no standalone entries for the initial scaffold, template origin, or
template setup even though their schema effects are present. The delivery SQL matches the repo under
the hosted version documented above. Keep using targeted migrations until the ledger has been aligned
with the repository and a dry run confirms that only intended migrations would run.

## Applying the 2026-11-27 migrations to the hosted project

**Completed on 2026-11-27.** SiteFoundry ran PostgreSQL 17.6 and passed the hosted
preflight. No content-type schemas were waiting to be published. A fresh logical backup of
the hosted application schemas, Auth data, and migration history was restored into a separate
local PostgreSQL 17 instance. All twelve migrations and the owner and delivery smoke tests
passed on that copy.

The twelve migrations were then applied in one Management API transaction with the same
versions as their repository filenames, from `20261127120000` through `20261127210000`,
including `20261127155000` and `20261127165000`. The hosted ledger's SQL hashes match
the repository files. The older ledger differences documented above remain.

In the same window, the local CMS at `http://localhost:4000` switched to the built
`main` commit `7dee096`. The hosted owner workflow passed inside a rollback transaction.
Hosted Auth, the live REST and GraphQL routes, both marketing website GraphQL queries,
and the rendered homepage passed after cutover.

### Rollout checklist

The code review fixes (PRs #1 to #16) added twelve migrations, `20261127120000_access_control.sql`
to `20261127210000_stop_seeding_demo_people.sql`. Use a targeted rollout while the hosted
ledger differs from the repository.

1. **Rehearse on a copy first.** Restore a recent backup of the hosted database into a scratch
   Supabase project (or a local stack), apply all twelve in filename order, and run the smoke test
   below against it.
2. Check the hosted PostgreSQL major version is 15 or later (`select version();`). The migrations use
   `on delete set null (column)` and recursive `cycle` clauses.
3. Run the read-only pre-flight queries from the `do $preflight$` block at the top of
   `20261127120000_access_control.sql` (owner consistency, slug format, revision ownership). Fix any
   offending rows first; the migration raises and changes nothing if one exists.
4. Review what `20261127160000_publish_content_type_schemas.sql` will publish. It publishes every
   content type whose fields drifted from its published schema, so those field changes go live:

   ```sql
   select site.slug, language.code, type.slug, type.published_schema_version
   from public.content_types type
   join public.site_languages language on language.id = type.site_language_id
   join public.sites site on site.id = language.site_id
   where type.published_schema_version = 0
      or type.published_schema is distinct from jsonb_build_object('fields', coalesce((
        select jsonb_agg(jsonb_build_object(
          'key', field.key, 'label', field.label, 'type', field.field_type,
          'required', field.is_required, 'primary', field.is_primary, 'options', field.options
        ) order by field.position)
        from public.content_fields field where field.content_type_id = type.id), '[]'::jsonb));
   ```

5. **Cut over app and database together.** `20261127190000_delivery_token_hashing.sql` changes the
   signature of `get_delivery_bundle` (raw token instead of hash), and the token, page and menu
   screens call functions that only exist after the migrations. Deploy the build from `main` in the
   same window as the migrations; an old build fails against the new database and the reverse.
6. Apply the twelve migrations in filename order through the same isolated route used for earlier
   migrations (Management API, project-scoped MCP or an isolated CLI migration view), and record the
   remotely assigned versions here. Keep using targeted migrations while the hosted ledger differs from
   the repository (ADR 0008).
7. Smoke test: sign in as owner, edit and publish a page, unpublish it, move a page and check its
   redirect, publish a header menu, create a content type, create and revoke an API token, fetch the
   delivery REST and GraphQL endpoints with the new token, and run the marketing website's GraphQL
   queries.

## Immediate next step

Invitation acceptance is on the to-do list (direction in [Permissions](docs/specs/permissions.md)).
Review the remaining work in `docs/reviews/2026-11-27-code-review-handover.md`. Keep using
targeted migrations while older recorded versions differ from local filenames. Design the separate autosave working-copy store and
confidential preview-token delivery mode before adding draft reads to REST or GraphQL, then add
arbitrary revision-history browsing and restoration.
