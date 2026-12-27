// IMPORTS
import "../core/constants.js";
import { NOOP_PANE, el } from "../core/helpers.js";

// CONSTANTS
const { CSS_CLASSES, FOOTER } = globalThis.WebFormFillerConstants;


// BUILD
/** Builds one footer icon link */
function buildFooterLink(item) {
  const link = document.createElement("a");
  link.href = item.href;
  link.setAttribute("aria-label", item.label);
  if (item.external) {
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  }
  const image = document.createElement("img");
  image.src = item.icon;
  image.alt = item.label;
  link.appendChild(image);
  return link;
}


/** Builds the footer pane */
export function buildFooterPane() {
  const footer = document.createElement("footer");
  footer.className = CSS_CLASSES.FOOTER;
  const icons = el("div", CSS_CLASSES.FOOTER_ICONS);
  FOOTER.LINKS.forEach(function (item) {
    icons.appendChild(buildFooterLink(item));
  });
  footer.appendChild(icons);
  footer.appendChild(el("p", "", FOOTER.COPYRIGHT(new Date().getFullYear())));
  return { node: footer, destroy: NOOP_PANE.destroy };
}
