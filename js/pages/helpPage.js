// IMPORTS
import "../core/constants.js";
import { el } from "../core/helpers.js";
import { renderMarkdown } from "../core/markdownRenderer.js";
import { createPageRuntime } from "../core/pageRuntime.js";

// CONSTANTS
const {
  CSS_CLASSES,
  HELP_LABELS,
  HELP_MESSAGES,
  HELP_SETTINGS
} = globalThis.WebFormFillerConstants;


// GUIDES
/** Resolves a page name to one of the two bundled guides */
function getGuide(page) {
  switch (page) {
    case HELP_SETTINGS.USER_PAGE:
      return {
        title: HELP_LABELS.USER_GUIDE,
        file: HELP_SETTINGS.USER_FILE
      };
    case HELP_SETTINGS.CONFIG_PAGE:
      return {
        title: HELP_LABELS.CONFIG_GUIDE,
        file: HELP_SETTINGS.CONFIG_FILE
      };
    default:
      throw new Error(HELP_MESSAGES.UNKNOWN_GUIDE);
  }
}


/** Reads a Markdown file from the installed extension */
async function loadGuide(file, signal) {
  const url = browser.runtime.getURL(file);
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(HELP_MESSAGES.LOAD_FAILED(file));
  const markdown = await response.text();
  if (!markdown.trim()) throw new Error(HELP_MESSAGES.EMPTY_FILE(file));
  return markdown;
}


// DISPLAY
/** Uses the existing page title and preserves the guide's back-to-top links */
function displayGuide(shell, article, markdown) {
  const content = renderMarkdown(markdown);
  const title = content.querySelector("h1");
  if (title) {
    shell.header.id = title.id;
    title.remove();
  }
  article.replaceChildren(content);
  const section = window.location.hash.slice(1);
  if (section) document.getElementById(section)?.scrollIntoView();
}


// PAGE
/** Displays the requested guide using the shared layout and theme */
export async function initHelpPage(page) {
  const guide = getGuide(page);
  const runtime = createPageRuntime({ pageTitle: guide.title });
  const { shell, lifecycle } = runtime;
  const controller = new AbortController();
  const article = el("article", CSS_CLASSES.PANE);
  const status = el("p", CSS_CLASSES.FIELD_DESCRIPTION, HELP_MESSAGES.LOADING);
  article.classList.add("help-content");
  article.setAttribute("aria-label", guide.title);
  status.setAttribute("role", "status");
  article.append(status);
  shell.main.append(article);
  lifecycle.add(() => controller.abort());
  try {
    const markdown = await loadGuide(guide.file, controller.signal);
    if (!lifecycle.isDestroyed()) displayGuide(shell, article, markdown);
  } catch (error) {
    if (!lifecycle.isDestroyed()) {
      status.textContent = error.message || HELP_MESSAGES.LOAD_FAILED(guide.file);
      article.replaceChildren(status);
    }
  }
  return runtime;
}