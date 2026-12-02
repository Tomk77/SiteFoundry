import type { ContentBlock } from "@/lib/page-editor";

export const heroInlineFieldKeys = [
  "eyebrow",
  "headline",
  "subheadline",
  "primaryLabel",
  "primaryUrl",
  "secondaryLabel",
  "secondaryUrl",
  "highlights",
] as const;

export type HeroInlineFieldKey = (typeof heroInlineFieldKeys)[number];

const heroInlineFieldKeySet = new Set<string>(heroInlineFieldKeys);

export function isHeroInlineFieldKey(value: string): value is HeroInlineFieldKey {
  return heroInlineFieldKeySet.has(value);
}

const esc = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

interface PreviewDocumentOptions {
  editable?: boolean;
}

interface HeroFieldOptions {
  className?: string;
  multiline?: boolean;
  placeholder: string;
  tag: "div" | "h1" | "p" | "span";
}

function heroField(
  data: Record<string, string>,
  key: HeroInlineFieldKey,
  label: string,
  options: HeroFieldOptions,
  editable: boolean,
) {
  const { className = "", multiline = false, placeholder, tag } = options;
  const editorAttributes = editable
    ? ` data-inline-edit="${multiline ? "multiline" : "single"}" contenteditable="plaintext-only" role="textbox" tabindex="0" aria-label="Edit Hero ${esc(label)}" aria-multiline="${String(multiline)}" spellcheck="true"`
    : "";

  return `<${tag} class="${className}" data-field-key="${key}" data-field-label="${esc(label)}" data-placeholder="${esc(placeholder)}"${editorAttributes}>${esc(data[key] || "")}</${tag}>`;
}

function heroPreview(data: Record<string, string>, editable: boolean) {
  const eyebrow = heroField(
    data,
    "eyebrow",
    "Eyebrow",
    { className: "eyebrow", placeholder: "Add an eyebrow", tag: "p" },
    editable,
  );
  const headline = heroField(
    data,
    "headline",
    "Headline",
    { placeholder: "Add a headline", tag: "h1" },
    editable,
  );
  const subheadline = heroField(
    data,
    "subheadline",
    "Subheadline",
    {
      className: "sub",
      multiline: true,
      placeholder: "Add supporting copy",
      tag: "p",
    },
    editable,
  );
  const primaryLabel = heroField(
    data,
    "primaryLabel",
    "Primary button label",
    { className: "btn", placeholder: "Add primary action", tag: "span" },
    editable,
  );
  const primaryUrl = heroField(
    data,
    "primaryUrl",
    "Primary button link",
    { className: "action-url", placeholder: "Add primary link", tag: "span" },
    editable,
  );
  const secondaryLabel = heroField(
    data,
    "secondaryLabel",
    "Secondary button label",
    { className: "btn secondary", placeholder: "Add secondary action", tag: "span" },
    editable,
  );
  const secondaryUrl = heroField(
    data,
    "secondaryUrl",
    "Secondary button link",
    { className: "action-url", placeholder: "Add secondary link", tag: "span" },
    editable,
  );
  const highlights = heroField(
    data,
    "highlights",
    "Highlights",
    {
      className: "hero-highlights",
      multiline: true,
      placeholder: "Add highlights, one per line",
      tag: "div",
    },
    editable,
  );
  const imageLabel = esc(data.imageLabel || "HERO IMAGE 16:9");

  return `${eyebrow}${headline}${subheadline}<div class="hero-actions"><span class="action">${primaryLabel}${primaryUrl}</span><span class="action">${secondaryLabel}${secondaryUrl}</span></div>${highlights}<div class="ph">${imageLabel}</div>`;
}

function blockPreview(block: ContentBlock, editable: boolean) {
  const data = block.data;
  let inner = "";

  if (block.type === "hero") inner = heroPreview(data, editable);
  if (block.type === "richtext") {
    inner =
      (data.body || "")
        .split(/\n\n+/)
        .filter(Boolean)
        .map((paragraph) => `<p class="body">${esc(paragraph).replaceAll("\n", "<br>")}</p>`)
        .join("") || '<p class="body empty-text">Empty text block</p>';
    inner = `<div data-field-key="body">${inner}</div>`;
  }

  if (block.type === "quote")
    inner = `<blockquote><span data-field-key="text">“${esc(data.text || "Quote")}”</span><cite data-field-key="cite">${esc(data.cite || "")}</cite></blockquote>`;
  if (block.type === "image")
    inner = `<div class="ph" data-field-key="alt">${esc(data.alt || "IMAGE")}</div>${data.caption ? `<p class="cap" data-field-key="caption">${esc(data.caption)}</p>` : ""}`;
  if (block.type === "cta")
    inner = `<div class="cta"><h3 data-field-key="heading">${esc(data.heading || "Ready?")}</h3><p data-field-key="body">${esc(data.body || "")}</p><span class="btn" data-field-key="primaryLabel">${esc(data.primaryLabel || data.button || "Get started")}</span></div>`;
  if (block.type === "metrics")
    inner = `<div data-field-key="items">${esc(data.items || "No metrics yet").replaceAll("\n", "<br>")}</div>`;
  if (block.type === "steps")
    inner = `<p class="eyebrow" data-field-key="eyebrow">${esc(data.eyebrow || "Steps")}</p><h2 data-field-key="heading">${esc(data.heading || "Process")}</h2><p class="body" data-field-key="introduction">${esc(data.introduction || "")}</p><div data-field-key="items">${esc(data.items || "No steps yet").replaceAll("\n", "<br>")}</div>`;
  if (block.type === "feature")
    inner = `<p class="eyebrow" data-field-key="eyebrow">${esc(data.eyebrow || "Feature")}</p><h2 data-field-key="title">${esc(data.title || "Feature title")}</h2><p class="body" data-field-key="body">${esc(data.body || "")}</p><div data-field-key="points">${esc(data.points || "").replaceAll("\n", "<br>")}</div>`;
  if (block.type === "pageList")
    inner = `<p class="eyebrow" data-field-key="eyebrow">${esc(data.eyebrow || "Published pages")}</p><h2 data-field-key="heading">${esc(data.heading || "Page list")}</h2><p class="body" data-field-key="body">${esc(data.body || "")}</p><div class="ph">DYNAMIC PAGE CARDS</div>`;
  if (block.type === "faq")
    inner = `<p class="eyebrow" data-field-key="eyebrow">${esc(data.eyebrow || "FAQ")}</p><h2 data-field-key="heading">${esc(data.heading || "Questions")}</h2><div data-field-key="items">${esc(data.items || "No questions yet").replaceAll("\n", "<br>")}</div>`;

  return `<section class="blk" data-id="${esc(block.id)}">${inner}</section>`;
}

const previewStyles = `
*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;font-family:Geist,system-ui,sans-serif;color:#1a1a1a;background:#fff;-webkit-font-smoothing:antialiased}
article{max-width:680px;margin:0 auto;padding:56px 28px 96px}.meta{display:flex;align-items:center;gap:12px;font-size:13px;color:#8a8a8a;margin-bottom:28px;flex-wrap:wrap}.cat{color:#2f5fe0;font-weight:600;text-transform:uppercase;letter-spacing:.06em;font-size:11px}
.blk{position:relative;outline:2px solid transparent;outline-offset:6px;border-radius:2px;cursor:pointer}.blk.sel{outline-color:#8a95a1}.blk+.blk{margin-top:30px}
.eyebrow{font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:.08em;color:#2f5fe0;margin:0 0 12px}h1{font-family:Newsreader,Georgia,serif;font-weight:600;font-size:42px;line-height:1.12;letter-spacing:-.01em;margin:0 0 16px}.sub{font-size:19px;line-height:1.5;color:#525252;margin:0 0 24px}
.hero-actions{display:flex;align-items:flex-start;gap:12px;margin:0 0 18px;flex-wrap:wrap}.action{display:flex;min-width:132px;flex-direction:column;align-items:flex-start;gap:5px}.btn{display:inline-block;background:#2f5fe0;padding:12px 22px;border-radius:8px;font-size:14px;font-weight:600;color:#fff}.btn.secondary{background:#edf1fb;color:#284eaf}.action-url{max-width:220px;color:#8a8a8a;font:11px ui-monospace,SFMono-Regular,Menlo,monospace}.hero-highlights{min-height:24px;margin:0 0 24px;color:#525252;font-size:13px;line-height:1.7;white-space:pre-line}
.ph{border-radius:10px;background:repeating-linear-gradient(135deg,#f1f2f4,#f1f2f4 11px,#e9ebee 11px,#e9ebee 22px);aspect-ratio:16/9;display:flex;align-items:center;justify-content:center;color:#9aa0aa;font-size:12px;font-weight:600;letter-spacing:.03em}
.body{font-family:Newsreader,Georgia,serif;font-size:18px;line-height:1.7;color:#2a2a2a;margin:0 0 18px}.empty-text{color:#b8b8b8}blockquote{margin:0;padding:6px 0 6px 22px;border-left:3px solid #2f5fe0;font-family:Newsreader,Georgia,serif;font-size:24px;line-height:1.4;font-weight:500}blockquote cite{display:block;margin-top:12px;font-family:Geist,sans-serif;font-size:13px;font-style:normal;font-weight:600;color:#8a8a8a}.cap{font-size:13px;color:#8a8a8a;margin:10px 2px 0}.cta{background:#0f1115;border-radius:14px;padding:32px;text-align:center;color:#fff}.cta h3{font-family:Newsreader,serif;font-size:26px;margin:0 0 16px}.empty{color:#b0b0b0;text-align:center;padding:80px 0;font-size:14px}
[data-inline-edit]{cursor:text;border-radius:4px;outline:1px solid transparent;outline-offset:3px;transition:background-color .12s ease,outline-color .12s ease}[data-inline-edit]:empty:before{content:attr(data-placeholder);color:#a8adb5;font-style:italic}[data-inline-edit]:hover,[data-inline-edit].field-selected{background:rgba(118,63,186,.07);outline-color:rgba(118,63,186,.38)}[data-inline-edit].field-editing{background:rgba(118,63,186,.09);outline:2px solid #763fba;outline-offset:4px}[data-inline-edit]:focus{outline:2px solid #763fba;outline-offset:4px}[data-inline-edit].field-editing:after{content:attr(data-field-label);position:absolute;z-index:2;margin-top:-24px;margin-left:-4px;border-radius:999px;background:#763fba;padding:3px 7px;color:#fff;font:10px Geist,system-ui,sans-serif;letter-spacing:.02em;white-space:nowrap}
@media (max-width:520px){article{padding:36px 20px 72px}h1{font-size:35px}.hero-actions{align-items:stretch;flex-direction:column}.action{width:100%}}
`;

const previewBridge = String.raw`<script>
(function(){
  var activeField=null;
  var parentOrigin=new URL(document.referrer).origin;
  function post(type,payload){parent.postMessage(Object.assign({source:'sc-preview',type:type},payload||{}),parentOrigin)}
  function clearFieldSelection(){document.querySelectorAll('.field-selected').forEach(function(el){el.classList.remove('field-selected')})}
  function selectBlock(id,scroll){document.querySelectorAll('[data-id]').forEach(function(el){el.classList.toggle('sel',el.dataset.id===id)});var target=document.querySelector('[data-id="'+CSS.escape(id)+'"]');if(target&&scroll)target.scrollIntoView({behavior:'smooth',block:'center',inline:'nearest'})}
  function selectField(id,key,scroll){clearFieldSelection();selectBlock(id,false);var block=document.querySelector('[data-id="'+CSS.escape(id)+'"]');var field=block&&block.querySelector('[data-field-key="'+CSS.escape(key)+'"]');if(field){field.classList.add('field-selected');if(scroll)field.scrollIntoView({behavior:'smooth',block:'center',inline:'nearest'})}}
  function fieldValue(field){var value=field.dataset.inlineEdit==='multiline'&&typeof field.innerText==='string'?field.innerText:field.textContent||'';return value.replace(/\r\n?/g,'\n')}
  function insertPlainText(field,text){var selection=window.getSelection();if(!selection||!selection.rangeCount)return;var value=field.dataset.inlineEdit==='single'?text.replace(/\s*\n+\s*/g,' '):text;var range=selection.getRangeAt(0);range.deleteContents();var node=document.createTextNode(value);range.insertNode(node);range.setStartAfter(node);range.collapse(true);selection.removeAllRanges();selection.addRange(range);post('edit-input',{id:field.closest('[data-id]').dataset.id,fieldKey:field.dataset.fieldKey,value:fieldValue(field)})}
  document.addEventListener('click',function(event){var block=event.target.closest('[data-id]');if(!block)return;var field=event.target.closest('[data-field-key]');if(field)selectField(block.dataset.id,field.dataset.fieldKey,false);else{clearFieldSelection();selectBlock(block.dataset.id,false)}post(field?'select-field':'select',{id:block.dataset.id,fieldKey:field?field.dataset.fieldKey:null,inline:Boolean(field&&field.dataset.inlineEdit)})});
  document.addEventListener('focusin',function(event){var field=event.target.closest('[data-inline-edit]');if(!field)return;var block=field.closest('[data-id]');activeField=field;field.dataset.initialValue=fieldValue(field);field.classList.add('field-editing');selectField(block.dataset.id,field.dataset.fieldKey,false);post('edit-start',{id:block.dataset.id,fieldKey:field.dataset.fieldKey})});
  document.addEventListener('input',function(event){var field=event.target.closest('[data-inline-edit]');if(!field)return;post('edit-input',{id:field.closest('[data-id]').dataset.id,fieldKey:field.dataset.fieldKey,value:fieldValue(field)})});
  document.addEventListener('paste',function(event){var field=event.target.closest('[data-inline-edit]');if(!field)return;event.preventDefault();insertPlainText(field,event.clipboardData.getData('text/plain'))});
  document.addEventListener('keydown',function(event){var field=event.target.closest('[data-inline-edit]');if(!field||event.isComposing)return;if(event.key==='Escape'){event.preventDefault();field.textContent=field.dataset.initialValue||'';field.dataset.cancelled='true';post('edit-cancel',{id:field.closest('[data-id]').dataset.id,fieldKey:field.dataset.fieldKey});field.blur();return}if(event.key==='Enter'&&field.dataset.inlineEdit==='single'){event.preventDefault();field.blur()}if(event.key==='Enter'&&(event.metaKey||event.ctrlKey)){event.preventDefault();field.blur()}});
  document.addEventListener('focusout',function(event){var field=event.target.closest('[data-inline-edit]');if(!field)return;field.classList.remove('field-editing');if(field.dataset.cancelled==='true'){delete field.dataset.cancelled}else{post('edit-commit',{id:field.closest('[data-id]').dataset.id,fieldKey:field.dataset.fieldKey,value:fieldValue(field)})}if(activeField===field)activeField=null});
  window.addEventListener('message',function(event){if(event.source!==parent||event.origin!==parentOrigin||!event.data||event.data.source!=='sc-editor')return;if(event.data.type==='select'){clearFieldSelection();selectBlock(event.data.id,event.data.scroll)}if(event.data.type==='select-field')selectField(event.data.id,event.data.fieldKey,event.data.scroll);if(event.data.type==='restore-scroll')window.scrollTo({top:event.data.top,left:0,behavior:'instant'})});
  post('ready');
})();
</script>`;

export function previewDocument(blocks: ContentBlock[], options: PreviewDocumentOptions = {}) {
  const editable = options.editable ?? true;
  const content =
    blocks.map((block) => blockPreview(block, editable)).join("") ||
    '<div class="empty">No content blocks yet · add one from the panel.</div>';

  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link href="https://fonts.googleapis.com/css2?family=Newsreader:opsz,wght@6..72,400;6..72,500;6..72,600&family=Geist:wght@400;500;600&display=swap" rel="stylesheet"><style>${previewStyles}</style></head><body><article><div class="meta"><span class="cat">Product</span><span>July 12, 2026</span><span>By Mara Jensen</span></div>${content}</article>${previewBridge}</body></html>`;
}
