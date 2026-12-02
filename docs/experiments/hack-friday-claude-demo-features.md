# Hack Friday demo: features to show (Claude candidate)

Open the editor at <http://localhost:4200/editor?page=2e811e4b-e0cf-41ff-bf19-778030506f88> and the
public website at <http://localhost:4201> in a second tab. Sign in with the lab owner account from
`environments/claude/owner.local`. Full test results are in
[the candidate report](hack-friday-claude-report.md).

To reset between runs, from the lab directory: `node restore-claude-fixture.mjs`, then reload the
editor tab.

## The five required flows

| # | Feature | How to show it |
| --- | --- | --- |
| 1 | Real homepage in the preview | Put the editor next to the public site at the same width. Layout, type, and Hero image match. The public site has no outlines or controls. |
| 2 | Text editing where you click | Click between two words in the Hero headline and type. The caret lands where you clicked, on the first click too. Do the same in the wrapped paragraph. Double-click a word and type to replace it. |
| 3 | Inspector and page stay in sync | While typing on the page, the inspector field updates and shows "Editing on page". Type in any inspector field and the page updates as you type. |
| 4 | Replace an image | Click the Hero image, then "Replace image". Pick an asset: the page updates at once. Press Cancel: the old image and alt text come back. Upload a new file with "Upload image". |
| 5 | Clear upload errors | Upload an SVG or PDF. A message explains the file is not supported and the current image stays. |
| 6 | Edit a link in place | Click "Explore the CMS". The caret lands in the label and a destination popover opens. The editor never navigates. Press Tab to move from label to destination. |
| 7 | Safe link destinations | Type `javascript:alert(1)` as a destination: it is refused with a message. `/pricing`, `#features`, and `https://...` are accepted. "Open" opens the destination in a new tab. |
| 8 | Save and publish | Save concept, reload: your edits are still there. The public tab still shows the old content. Switch to Published: the page and inspector are read-only. Publish: the public tab shows the new content after a reload. |

## Every field is editable on the page

| # | Feature | How to show it |
| --- | --- | --- |
| 9 | List items | Click one of the Hero highlights ("Website-native") and type. Only that item changes in the inspector. |
| 10 | Columns inside a list | Edit a step title or body, a metric label, a FAQ question, or a redirect source, destination, or status. Each piece edits on its own. |
| 11 | Fields with tokens | Click the "34" metric. It switches to `{pageCount}` while you edit and back to the number when you leave. Same for "Connected to ..." under the page list (`{siteName}`). |
| 12 | Paragraphs and code | Each introduction paragraph under "How it works" edits separately. In the GraphQL code sample, Enter adds a new line. |
| 13 | FAQ | Type in a question, including spaces: it does not fold. Click "+" to open the answer and edit it. |

## Lists and blocks on the page

| # | Feature | How to show it |
| --- | --- | --- |
| 14 | Item toolbar | Put the caret in a Hero highlight. A small toolbar offers move up, move down, add below, and remove. |
| 15 | Keyboard for lists | In a highlight, press Enter to start the next item. Alt+Up and Alt+Down move the item, and the caret follows it. |
| 16 | Add to multi-column lists | In a step, press "add": a copy appears with its title selected, ready to overtype. |
| 17 | Empty items clean up | Delete all text of a highlight and click elsewhere: the item is removed. |
| 18 | Block toolbar | Click anywhere in a block. The dark toolbar at its top right shows the block name with move up, move down, duplicate, and remove. The page follows the block. |

## Editor comfort

| # | Feature | How to show it |
| --- | --- | --- |
| 19 | Field name tag | While editing, the field is labelled on the page, for example "Hero · Headline". |
| 20 | Undo and redo | Use the two arrows in the preview toolbar, or Cmd+Z and Shift+Cmd+Z. They work while the cursor is on the page and cover text, images, links, list moves, and block actions. Remove a block, then press Cmd+Z. |
| 21 | Save from anywhere | Press Cmd+S while typing on the page. "Concept saved" appears. |
| 22 | Show changes | Edit a few fields, then click the compare icon in the preview toolbar. Changed fields are outlined on the page and listed in a panel. Click an entry to jump to it. |
| 23 | Link suggestions | In the destination popover, start typing `#` or `/`. The field suggests the page's anchors and internal paths. |
| 24 | Drop an image | Drag an image file from the desktop onto the Hero image. It uploads and replaces the image. A file dropped elsewhere does nothing. |
| 25 | Paste an image | Click the Hero image, then paste an image from the clipboard. |
| 26 | Two-way selection | Click a field on the page: the inspector scrolls to it and highlights it. Focus an inspector field: the matching text is highlighted on the page. |
| 27 | Device widths | The desktop, tablet, and mobile buttons show the real site at each width. Editing at tablet and mobile widths was not part of my test pass. |

## Safety points worth saying out loud

- Unsaved content only exists in the editor's browser. The public site and its APIs serve published
  content only.
- The editor and the website check each other's exact origin, window, site key, channel, and
  protocol version on every message.
- The website never receives a session, storage credential, or service key. Uploads are done by the
  editor.
- Visitors do not download the live preview renderer; it loads only inside the editor.

## Try once yourself before the demo

These could not be driven with a real file or clipboard in the test browser. The editor side was
run with a real upload, and the page side is covered by unit tests.

- Drag a real image file onto the Hero image (24).
- Paste an image from the clipboard (25).
- Open the native file chooser with "Upload image" (4).

## Known limits to avoid on stage

- Adding a new block of a chosen type happens in the inspector. The page toolbar duplicates.
- Text typed in the split second after moving a list item can be dropped.
- Undo covers content blocks, not the page title, slug, or SEO fields, and is lost on reload.
- The first unsaved edit shows the concept bar above the preview, which nudges the page down.
