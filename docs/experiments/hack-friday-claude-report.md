# Hack Friday visual editor: Claude candidate report

- Date: 2026-11-27
- Brief: [Hack Friday visual editor handover](hack-friday-visual-editor.md)
- Decision record: [ADR 0009](../decisions/0009-visual-editing-in-website-preview.md)

## Where to look

| What | Location |
| --- | --- |
| CMS editor | <http://localhost:4200/editor?page=2e811e4b-e0cf-41ff-bf19-778030506f88> |
| Website | <http://localhost:4201> |
| Supabase API | `127.0.0.1:55221`, project `hack-friday-claude` |
| Worktrees | `Codex/Hack Friday Visual Editor/claude/{SiteFoundry,Scaffold_CMS_Website,Scaffold_CMS_Preview}` |
| Sign-in | `environments/claude/owner.local` in the lab directory |

Ports 4200 and 4201 were free of conflicts; the assigned pair is the actual pair.

## Revisions

All work is on the local branch `codex/hack-friday-claude` in each project. Nothing was pushed.

| Project | Start | Final |
| --- | --- | --- |
| CMS (SiteFoundry) | `42b87ee` | the commit that adds this report |
| Website | `4d39385` | `3784669` |
| Preview package | `55d6c91` | `af883a4` |

## What was built

- **Real homepage preview.** The iframe loads the real website. Once connected, the website renders
  the editor's blocks with its own marketing components, so the preview equals the standalone page
  for the same content and width, and every inspector field updates the page while typing.
- **Text.** Click anywhere in annotated text and type. The caret lands where you click, on the first
  click too. Selection replacement, backspace, and plain-text paste work as in a text field. Enter or
  blur commits, Escape restores. The inspector mirrors the value and shows "Editing on page".
- **Images.** Click an image to select it, then "Replace image" (or double-click, or Enter). The
  picker lists the media bucket and uploads PNG, JPEG, WebP, and GIF up to 10 MB. A choice applies at
  once. Cancel or Escape restores the previous image and alt text. Unsupported files and failed
  uploads show a message and keep the current image. The inspector's image path field has the same
  picker.
- **Links.** The first click on a CTA selects it, puts the caret in its label, and opens a destination
  popover. Tab moves from label to destination. Destinations must be a path, an anchor, or an HTTPS
  address; anything else is rejected with a message and never reaches the concept. "Open" opens the
  destination in a new tab. No link in the preview navigates the iframe.
- **Draft and publish.** Unchanged semantics. Published view is read-only on the page and in the
  inspector.

Optional polish added: selecting a field on the page scrolls to and highlights its inspector field
without stealing focus, focusing an inspector field scrolls the page to it, Tab and Shift+Tab move
between a link's label and destination, and the image control is reachable by keyboard.

## Demo steps and browser results

Checked in the in-app browser at 1440 x 900 against the shared fixture.

| Step | Action | Result |
| --- | --- | --- |
| 1 | Compare preview (988 px wide) with the standalone site at 988 px | Same line breaks, typography, and Hero image. The standalone page has no editable attributes, overlay, or preview styles. |
| 2a | Click between "CMS" and "that" in the Hero headline, type `great ` | Text inserted at the click on the first click. Inspector headline updated on each key. |
| 2b | Click inside the wrapped Hero paragraph on a fresh load, type, double-click a word and replace it, backspace, Escape | All applied at the caret. Escape restored the paragraph and the "All changes saved" label. |
| 2c | Type a new Eyebrow in the inspector | The pill on the page updated while typing. |
| 3a | Click the Hero image, "Replace image", pick `page-tree-light.png`, Cancel | Image and path changed at once, Cancel restored `/screenshots/page-tree-dark.png`. |
| 3b | Upload an SVG | "not a supported image" message, image kept. |
| 3c | Upload a second PNG fixture | Asset created, selected, and shown on the page at once. |
| 4 | Click "Explore the CMS", type in the label, set the destination to `javascript:alert(1)`, then `#features` | Label updated live. The bad destination was rejected with a message. `#features` applied. The editor never navigated. |
| 5a | Save concept, reload the editor | Headline, label, destination, and uploaded image were still there. |
| 5b | Fetch the standalone site after saving | Still the previously published headline, link, and image. |
| 5c | Switch to Published, click and type on the page | Published values shown. Typing did nothing, no controls appeared. |
| 5d | Publish, fetch the standalone site | New headline, `href="#features"`, and the uploaded image, with no editing attributes. |

## Checks

| Project | Lint | Types | Tests | Build |
| --- | --- | --- | --- | --- |
| CMS | pass | pass | 374 passed | pass |
| Website | pass | pass | 10 passed | pass |
| Preview package | formatting pass (no linter configured) | pass | 8 passed | pass |

`tests/lib/supabase.test.ts` failed on the shared baseline because the client was created with an
explicit `undefined` third argument. That call is fixed here.

## Known gaps

- The dev servers could not be restarted from the agent session. The CMS Vite config now serves the
  linked preview package unbundled so rebuilt package code loads without a restart, and the apps'
  installed package copies were refreshed by copying the build output. A clean
  `pnpm install` plus restart of both apps is the tidy way to do the same.
- Images are public storage URLs, not managed media. Uploads are public before publishing.
- The bucket name defaults to the lab's `hack-friday-media` (`VITE_SUPABASE_MEDIA_BUCKET` overrides).
- List fields (highlights, steps, FAQ items) and token fields (`{pageCount}`) are not editable on the
  page. They update live from the inspector.
- Only the homepage route mounts the live renderer. Other website pages still use the basic bridge.
- Emptying a field that is not being edited on the page removes its element, as on the public site.
  Refill it from the inspector.
- The block-shaping rules are duplicated between the CMS GraphQL resolvers and the website preview.
- The first unsaved edit shows the concept bar above the preview, which moves the page down a little.
  That behaviour predates this work.
- The file-upload dialog itself was exercised by setting the file input from script, because the
  in-app browser cannot drive the native file chooser.

## Restart and restore

From the lab directory `Codex/Hack Friday Visual Editor`:

```sh
./launch.sh claude cms
./launch.sh claude website
```

After changing the preview package:

```sh
cd claude/Scaffold_CMS_Preview && pnpm build
```

Then run `pnpm install` in `claude/SiteFoundry` and `claude/Scaffold_CMS_Website` and restart both.

To put the homepage back on the shared fixture, publish it, and remove uploaded test assets:

```sh
node restore-claude-fixture.mjs
```

The script signs in as the lab owner, refuses any non-local API, and reads the fixture from
`environments/claude/homepage-fixture.json`. Before publishing, "Discard concept" in the editor does
the same for unsaved and saved-but-unpublished changes.
