# Hack Friday visual editor handover

Build a visual editing experience for the Scaffold CMS marketing homepage. Use the actual website
in the left preview and keep the field inspector on the right. Editors should be able to work on
the page in context, with the same directness as editing text, images, and links in a document.

Each implementation gets the same brief, input code, fixtures, and demo tasks. Work independently
and make your own interaction and implementation choices. Spend time on the three editing flows
below before adding optional polish.

## What exists today

The TanStack CMS and the Next.js marketing website are separate projects. The CMS owns the
editor's in-memory concept, including stable block IDs and field keys. The preview and right-hand
inspector are two surfaces for that same concept. A click in the preview identifies a block and
field for the inspector. Typing in either surface should update the other while keyboard focus
stays with the active surface. **Save concept** stores a draft revision. **Publish** updates the
published snapshot read by the standalone website.

The generated CMS preview uses its own markup and styles. It can show content and edit supported
fields, but it does not reproduce the marketing homepage. The local website-backed proof of concept
embeds the real homepage in an iframe and annotates the Hero headline for editing through the
separate `@scaffold-cms/preview` package. When the embed connects, the CMS parent sends the current
concept to the frame using a versioned, exact-origin `postMessage` handshake. The user observed that
clicking within preview text can still put the caret at the end. Treat click placement as something
to verify in the browser, including on the very first click.

The CMS Media screen is a prototype. Its file-selection button is a placeholder, and existing
homepage image fields use URL strings. Budget for a small working asset picker and upload flow
backed by your isolated environment. Reuse the current image fields where practical and preserve
alt text.

## Shared starting point

| Project | Source | Starting reference |
| --- | --- | --- |
| CMS | [SiteFoundry](https://github.com/Tomk77/SiteFoundry) | Merged `main` at `7dee09664a85a8b5475b1bbbf3c02e13b5d81029`. The current preview prototype is an uncommitted layer in the original CMS checkout. |
| Website | [Scaffold CMS Website](https://github.com/Tomk77/Scaffold_CMS_Website) | Local design branch at `f37d9b5613bf4d7a412596f3c83218bce741a42f`, plus its uncommitted preview integration. GitHub `main` is `5bffd6b`. |
| Preview package | [Local package source](</Users/tomklein/Documents/Scaffold_CMS_Preview>) | Local package with no commits or Git remote at handover time. Both apps use a sibling `file:../Scaffold_CMS_Preview` dependency in the prototype. |

The existing demo runs at [CMS](http://localhost:4000) and [website](http://localhost:4001).
Use ports 4000 and 4001 as a reference pair. The CMS server on port 4000 runs merged `main`;
the richer prototype lives in the original local checkouts.

Use the prepared candidate worktrees under
[`/Users/tomklein/Documents/Codex/Hack Friday Visual Editor`](</Users/tomklein/Documents/Codex/Hack Friday Visual Editor>).
The CMS baseline is the local `codex/hack-friday-baseline` branch that contains this handover.
Its companion website commit is `4d39385d9f1cabf32a60683e1274db57c5aa6fef`, and the preview
package starts at `55d6c91`. The table above records where the prototype came from.
Use the preconfigured backend and versions for your assigned candidate.

Useful CMS entry points are `src/features/page-editor/page-editor-screen.tsx`,
`components/preview-pane.tsx` and `use-preview-bridge.ts` in that feature, plus
`src/features/page-editor/preview-document.ts` for the generated fallback. In the website, start
with `src/features/marketing/marketing-blocks.tsx` and
`src/features/scaffold-preview/scaffold-preview-bridge.tsx`. The package runtime is in
`src/preview.ts`. Read each project's `AGENTS.md` before editing, alongside the CMS
[specification index](../../SPEC_INDEX.md), [project handoff](../../PROJECT_HANDOFF.md),
[editor spec](../specs/page-editor.md), [live preview spec](../specs/live-preview.md),
[revision spec](../specs/revisions.md), [bridge spec](../specs/frontend-sdk.md), and
[preview decision](../decisions/0004-parent-driven-live-preview.md).

## What to build

### Real homepage preview

Render the normal marketing homepage layout in the editor using the website's real components,
styles, fonts, and images. Compare the preview against the standalone homepage for the same
content and viewport width. Keep editing outlines and controls out of the normal website.

### Text editing

Click between two words in the Hero headline and type. Input starts at the clicked position
and the right-hand field updates immediately. Support the same interaction in a visible paragraph
that can wrap across lines. Selection replacement, backspace, and plain-text paste should feel
natural. Updating the concept or inspector must preserve the active caret and selection. Keep the
current Enter, blur, and Escape behavior appropriate to each field. Changing the field in the
inspector should update the preview as you type there too.

### Images

Show the real homepage image. Clicking it should select the corresponding field and give the
editor a clear way to choose an existing asset or upload a new one. Both actions must replace the
image in the concept immediately. An upload should create a usable asset that survives saving
and reloading the concept. Cancelling leaves the previous image in place. Handle an unsupported
file or failed upload with a clear message. Use an existing homepage image slot, such as the Hero.

### Links

Click a homepage CTA or another editable link and edit its label and destination in context.
The first click selects the link in edit mode. Show the label change immediately and provide a
clear way to inspect the new destination without accidentally navigating away. Support ordinary
relative paths, anchors, and HTTPS destinations. Preserve normal link behavior on the published
website.

### Draft and publishing behavior

Keep the page editable in Concept and read-only in Published. Verify from a separate website tab
that unsaved edits and **Save concept** leave the public homepage on its published values, then
publish in the isolated demo and show the update. Keep draft data within the authorized preview
session. If using the existing bridge, validate the exact origin, iframe window, site key,
channel, and protocol version. Keep public REST and GraphQL on published snapshots and keep CMS
credentials out of iframe URLs and messages.

Optional polish is welcome. A contextual link toolbar, a clearer selected-field indicator, or
good keyboard navigation can make the demo feel more natural. Report what you added and why.

## Side-by-side setup

| Candidate | CMS | Website |
| --- | --- | --- |
| Codex | [4100](http://localhost:4100) | [4101](http://localhost:4101) |
| Claude | [4200](http://localhost:4200) | [4201](http://localhost:4201) |
| Gemini | [4300](http://localhost:4300) | [4301](http://localhost:4301) |
| Astra, if run separately | [4400](http://localhost:4400) | [4401](http://localhost:4401) |

1. Use your candidate directory with sibling CMS, website, and preview-package worktrees.
   Verify that both apps resolve their preview dependency inside that directory after
   reinstalling dependencies.
2. Use your candidate's local Supabase stack and the `hack-friday-media` bucket. All candidates
   start with the seeded marketing homepage, a local owner account, and the same three screenshot
   assets. See the lab's `START-HERE.md` for the assigned folders, credentials file, and restart
   commands. Keep all candidate writes and demo publishes local. Use the lab fixture routine
   for new stacks, since the CMS's default reset script targets the standard development stack.
3. Configure the CMS to use the candidate's backend and set its Preview website URL to that
   candidate's website origin. In the website set `CMS_GRAPHQL_URL` to the paired CMS's
   delivery endpoint, `CMS_PUBLISHABLE_TOKEN` to a token minted on that local backend,
   `NEXT_PUBLIC_SCAFFOLD_CMS_ORIGIN` to the paired CMS origin, and `NEXT_PUBLIC_SITE_URL`
   to the website origin. Keep the same hostname spelling across configuration and browser URLs.
   Each candidate has its own `VITE_SUPABASE_COOKIE_NAME` so its sign-in stays separate even when
   multiple candidates share the `localhost` hostname.
4. Build the candidate's preview package before installing the apps' local file dependencies.
   Start the CMS with its local mode and the website with Next.js on the assigned ports. Use
   explicit port overrides when invoking Vite or Next.js. If any port is occupied, pick a free
   pair, update all affected origins and URLs, and report the actual pair.
5. Launch both apps and exercise the real homepage in a browser. Keep the servers running
   for the demo and provide restart commands. Leave the existing demo pair and other
   candidates' checkouts and processes available.

## Shared demo and vote

Use the same viewport and test actions for each candidate. Start from the shared homepage fixture
and record the state needed to repeat the demo.

1. Compare the preview and standalone homepage at the same width. Check layout, typography, and
   the Hero image.
2. Insert the same word between two words in the Hero headline. Check the caret and inspector.
   Repeat in a wrapped paragraph and edit one field from the inspector.
3. Replace the Hero image with the same fixture from the asset picker, then upload the same
   second fixture. Cancel one selection to check it keeps the original.
4. Change the same CTA label and destination in context without leaving the editor.
5. Save the concept, reopen it, and verify that the standalone website still serves the prior
   published content. Switch to Published in the editor and confirm it is read-only. Then
   publish locally and verify the public result.

Have voters score **visual fidelity**, **how natural text editing feels**, **ease of image and link
editing**, and **reliability of the save and publish flow**. Let them choose an overall favorite
after trying the same actions. Optional features can be a tie-breaker.

Return the actual CMS editor and website URLs, starting and final revisions, the demo steps,
browser results for each task, and the lint, type, test, and build results for the changed
projects. Include any known gaps and how to restart your candidate or restore its demo fixture.
