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
| CMS (SiteFoundry) | `42b87ee` | the latest commit on the branch |
| Website | `4d39385` | the latest commit on the branch |
| Preview package | `55d6c91` | the latest commit on the branch |

## What was built

- **Real homepage preview.** The iframe loads the real website. Once connected, the website renders
  the editor's blocks with its own marketing components, so the preview equals the standalone page
  for the same content and width, and every inspector field updates the page while typing.
- **Text.** Click anywhere in annotated text and type. The caret lands where you click, on the first
  click too. Selection replacement, backspace, and plain-text paste work as in a text field. Enter or
  blur commits, Escape restores. The inspector mirrors the value and shows "Editing on page".
- **Every visible homepage field.** Besides headings and paragraphs, the page edits single list
  items (Hero highlights, feature benefits), single `|` columns (metric values and labels, step
  titles and bodies, redirect source, destination and status, record labels and values, FAQ questions
  and answers), separate introduction paragraphs, and the multi-line code sample. Fields that show a
  resolved token, such as `{pageCount}`, switch to the stored text while edited. Emptying an item and
  leaving it removes it.
- **List structure.** With the caret in a list item, a toolbar next to it moves the item up or
  down, adds an item below, or removes it. Alt+Up and Alt+Down move it from the keyboard, and Enter
  in a one-column list starts the next item. The caret follows the item.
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

Extras added for the competition:

- **Undo and redo** for every content change, with toolbar buttons and Cmd+Z / Shift+Cmd+Z. They
  work while the page has keyboard focus too. Typing undoes in phrases.
- **Cmd+S saves the concept** from anywhere, including while typing on the page.
- **Drop an image file on an image** on the page to upload and replace it.
- **Show changes**: a toolbar toggle outlines on the page every field that differs from the
  published version, with a count.
- **Link suggestions**: the destination field offers the page's anchors and internal paths.
- **Field name tag**: the field being edited is labelled on the page, for example
  "Hero · Headline".
- **Block toolbar on the page**: the selected block shows its name with move up, move down,
  duplicate, and remove. The page follows the block, and Cmd+Z brings a removed block back.
- **Changes list**: with Show changes on, a panel lists each unpublished field change; clicking one
  jumps to it on the page and in the inspector.
- **Paste an image**: with an image selected, pasting an image from the clipboard replaces it.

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
| 6 | Edit a Hero highlight, a metric value with `{pageCount}`, a metric label, an introduction paragraph, a step title and body, a benefit, three redirect cells in quick succession, the record title, status, label and value, the code label, a new code line, the page-list body with `{siteName}`, a FAQ question and its answer, and the final call to action | Each edit changed only its own item or column in the inspector field. Token fields showed the stored text while focused and the resolved text after. Typing spaces in a FAQ question did not fold it. An emptied highlight was removed on leaving it. |
| 7 | Move a Hero highlight up with the toolbar, add one, type it, press Enter and type another, Alt+Down, remove one; add a step, type its title, Alt+Up, Alt+Down; press Alt+Up three times quickly on the last FAQ question | The inspector field showed each new order and item. The caret followed moved items and landed in new ones. The added step was a copy with its title selected. The FAQ item ended first. |
| 8 | Type in the headline, press Cmd+Z with focus on the page, click Redo, press Cmd+S on the page, turn on Show changes | Undo and redo restored and reapplied the headline. "Concept saved" appeared. The changed headline, button label, and image were outlined and the toggle counted them. |
| 9 | Send the editor a dropped PDF, then a dropped PNG, then Undo | The PDF was refused with a message and the image kept. The PNG was uploaded, shown on the page, and Undo put the old image back. |
| 10 | Click in the Hero, then use the block toolbar: move down, duplicate, remove | The inspector order changed each time, the page scrolled to the moved and the copied block with its toolbar, and removal showed "Cmd+Z brings it back". The field tag read "Hero · Headline". |
| 11 | Edit the Hero paragraph, turn on Show changes, click the entry in the list | The list showed "Hero · Subheadline" with the new text. Clicking it scrolled the page to the outlined paragraph. |
| 5a | Save concept, reload the editor | Headline, label, destination, and uploaded image were still there. |
| 5b | Fetch the standalone site after saving | Still the previously published headline, link, and image. |
| 5c | Switch to Published, click and type on the page | Published values shown. Typing did nothing, no controls appeared. |
| 5d | Publish, fetch the standalone site | New headline, `href="#features"`, and the uploaded image, with no editing attributes. |

## Checks

| Project | Lint | Types | Tests | Build |
| --- | --- | --- | --- | --- |
| CMS | pass | pass | 377 passed | pass |
| Website | pass | pass | 10 passed | pass |
| Preview package | formatting pass (no linter configured) | pass | 23 passed | pass |

The editor route test that simulates the website handshake was flaky on the shared baseline: it
announced the website once, sometimes before the editor was listening. It now repeats the
announcement until the editor connects, and passed 6 of 6 runs while a build ran alongside.

`tests/lib/supabase.test.ts` failed on the shared baseline because the client was created with an
explicit `undefined` third argument. That call is fixed here.

## Known gaps

- Both dev servers were restarted cleanly on 4200 and 4201 after the final changes, and the earlier
  Vite workaround was removed. `pnpm install` does not re-copy the `file:` preview package when its
  version is unchanged, so after rebuilding the package copy `dist` into each app's installed copy
  (see below) or bump the package version.
- Images are public storage URLs, not managed media. Uploads are public before publishing.
- The bucket name defaults to the lab's `hack-friday-media` (`VITE_SUPABASE_MEDIA_BUCKET` overrides).
- Adding to a list with `|` columns copies the current item instead of starting empty.
- Text typed in the split second while the caret travels to a moved or new item is dropped. Queued
  Alt+arrow presses are kept.
- The item toolbar can cover content just above the item.
- Clicking a field that displays a resolved token places the caret approximately, because the text
  changes to the stored value on click.
- Not editable on the page because they are not visible text: image alt text (in the image picker),
  the metrics accessible label, feature icon and visual type, step icons, and the page-list maximum.
  Page-list cards, header, and footer come from other published content, not from homepage fields.
- Only the homepage route mounts the live renderer. Other website pages still use the basic bridge.
- Emptying a field that is not being edited on the page removes its element, as on the public site.
  Refill it from the inspector.
- The block-shaping rules are duplicated between the CMS GraphQL resolvers and the website preview.
- The first unsaved edit shows the concept bar above the preview, which moves the page down a little.
  That behaviour predates this work.
- A real file drag from the desktop could not be driven in the in-app browser. The page half of
  image drop is covered by a unit test, and the editor half was run in the browser with a real file
  and a real upload by sending the editor the same message the page sends.
- The link suggestion list is a native browser dropdown and did not show in screenshots; the field
  did show its suggestion arrow.
- Pasting an image from the clipboard is covered by a unit test only; it uses the same upload path
  as image drop.
- Adding a new block of a chosen type still happens in the inspector; the page toolbar duplicates.
- Undo history covers content blocks only, not page title, slug, or SEO fields, and is lost on
  reload.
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

Then refresh each app's installed copy and restart both apps:

```sh
for app in SiteFoundry Scaffold_CMS_Website; do
  target=$(readlink -f "claude/$app/node_modules/@scaffold-cms/preview")
  rm -rf "$target/dist" && cp -R claude/Scaffold_CMS_Preview/dist "$target/dist"
done
rm -rf claude/SiteFoundry/node_modules/.vite
```

To put the homepage back on the shared fixture, publish it, and remove uploaded test assets:

```sh
node restore-claude-fixture.mjs
```

The script signs in as the lab owner, refuses any non-local API, and reads the fixture from
`environments/claude/homepage-fixture.json`. Before publishing, "Discard concept" in the editor does
the same for unsaved and saved-but-unpublished changes.
