// IMPORTS
import { el } from "./helpers.js";

// CONSTANTS
const APP_CLASS = "app";
const HEADER_CLASS = "header-centered";
const MAIN_CLASS = "split";
const MAIN_ID = "root";
const PAGE_TITLE_ID = "pageTitle";

// BUILD
/** Builds the application shell and mounts it into the app root */
export function buildAppShell({ pageTitle }) {
  const appRoot = el("div", APP_CLASS);
  const header = el("header", HEADER_CLASS);
  const heading = el("h1", "", pageTitle || document.title);
  heading.id = PAGE_TITLE_ID;
  document.title = heading.textContent;
  header.appendChild(heading);
  const main = el("main", MAIN_CLASS);
  main.id = MAIN_ID;
  appRoot.appendChild(header);
  appRoot.appendChild(main);
  const root = document.getElementById("app");
  if (!root) throw new Error("Missing #app root");
  root.replaceChildren(appRoot);
  return { appRoot, header, main, contentHost: main };
}