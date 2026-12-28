// IMPORTS
import "./constants.js";
import { el } from "./helpers.js";

// CONSTANTS
const { APPLICATION, BROWSER_SETTINGS, HELP_SETTINGS } = globalThis.WebFormFillerConstants;
const GUIDES = new Map([
  [HELP_SETTINGS.USER_FILE, HELP_SETTINGS.USER_PAGE],
  [HELP_SETTINGS.CONFIG_FILE, HELP_SETTINGS.CONFIG_PAGE]
]);
const INLINE = /`([^`\n]+)`|\*\*([^*\n]+)\*\*|\[([^\]\n]+)\]\(([^\s)]+)\)/g;
const BULLET = /^[-*]\s+/;
const NUMBERED = /^\d+\.\s+/;


// LINKS
/** Resolves local sections, bundled guides and external HTTPS links */
function createLink(label, target) {
  const link = el("a", "", label);
  if (target.startsWith("#")) {
    link.href = target;
    return link;
  }
  const [file, section] = target.split("#", 2);
  if (GUIDES.has(file)) {
    const url = new URL(browser.runtime.getURL(BROWSER_SETTINGS.APPLICATION_PAGE));
    url.searchParams.set(APPLICATION.PAGE_PARAM, GUIDES.get(file));
    if (section) url.hash = section;
    link.href = url.href;
    return link;
  }
  if (!/^https:\/\//i.test(target)) return label;
  try {
    const url = new URL(target);
    if (url.username || url.password) return label;
    link.href = url.href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    return link;
  } catch {
    return label;
  }
}


// TEXT
/** Renders inline formatting and leaves raw HTML as plain text */
function inline(node, text) {
  let start = 0;
  for (const match of text.matchAll(INLINE)) {
    const [token, code, bold, label, target] = match;
    node.append(text.slice(start, match.index));
    if (code) node.append(el("code", "", code));
    else if (bold) node.append(el("strong", "", bold));
    else node.append(createLink(label, target));
    start = match.index + token.length;
  }
  node.append(text.slice(start));
  return node;
}


/** Generates unique heading IDs for contents and section links */
function heading(match, ids) {
  const node = inline(el("h" + match[1].length), match[2]);
  const base = node.textContent.toLowerCase().trim()
    .replace(/[^\p{L}\p{N}\s_-]/gu, "")
    .replace(/\s+/g, "-") || "section";
  let id = base;
  let suffix = 1;
  while (ids.has(id)) id = base + "-" + suffix++;
  ids.add(id);
  node.id = id;
  return node;
}


// TABLES
/** Builds a scrollable table with accessible column headings */
function createTable(lines) {
  const wrapper = el("div", "markdown-table");
  const table = el("table");
  const head = el("thead");
  const body = el("tbody");
  for (const [index, line] of lines.entries()) {
    if (index === 1) continue;
    const row = el("tr");
    for (const value of line.slice(1, -1).split("|")) {
      const cell = inline(el(index ? "td" : "th"), value.trim());
      if (!index) cell.scope = "col";
      row.append(cell);
    }
    (index ? body : head).append(row);
  }
  table.append(head, body);
  wrapper.append(table);
  return wrapper;
}


// BLOCKS
/** Renders one blank-line-separated block from the bundled guides */
function renderBlock(lines, ids) {
  const first = lines[0];
  const title = first.match(/^(#{1,6})\s+(.+)$/);
  if (title && lines.length === 1) return heading(title, ids);
  if (first.startsWith("|") && /^\|[ :|-]+\|$/.test(lines[1] || "")) {
    return createTable(lines);
  }
  if (BULLET.test(first) || NUMBERED.test(first)) {
    const ordered = NUMBERED.test(first);
    const marker = ordered ? NUMBERED : BULLET;
    const list = el(ordered ? "ol" : "ul");
    if (ordered) list.start = Number.parseInt(first, 10);
    for (const line of lines) {
      if (marker.test(line)) list.append(inline(el("li"), line.replace(marker, "")));
      else inline(list.lastElementChild, " " + line);
    }
    return list;
  }
  if (first.startsWith(">")) {
    const text = lines.map(line => line.replace(/^>\s?/, "")).join(" ");
    return inline(el("blockquote"), text);
  }
  return inline(el("p"), lines.join(" "));
}


// RENDER
/** Converts guide Markdown into a document fragment without executing HTML */
export function renderMarkdown(markdown) {
  const fragment = document.createDocumentFragment();
  const ids = new Set();
  const lines = markdown.replace(/^\uFEFF/, "").split(/\r\n?|\n/);
  let index = 0;
  while (index < lines.length) {
    const line = lines[index++].trim();
    if (!line) continue;
    if (line.startsWith("```")) {
      const pre = el("pre");
      const content = [];
      while (index < lines.length) {
        const next = lines[index++];
        if (next.trim() === "```") break;
        content.push(next);
      }
      pre.append(el("code", "", content.join("\n")));
      fragment.append(pre);
      continue;
    }
    const block = [line];
    while (index < lines.length && lines[index].trim() && !lines[index].trim().startsWith("```")) {
      block.push(lines[index++].trim());
    }
    fragment.append(renderBlock(block, ids));
  }
  return fragment;
}