//==================================================
// WEB FORM FILLER - FIELD DETECTOR
//==================================================
(() => {
  "use strict";
  // CONSTANTS
  const { BUILDER_LABELS, FIELD_TYPES } = globalThis.WebFormFillerConstants;
  const { isSupportedField, isVisible } = globalThis.WebFormFillerWebsiteFields;


  // LABELS
  /** Reads label text without including nested form controls */
  function labelText(label) {
    if (!label) return "";
    const walker = document.createTreeWalker(label, NodeFilter.SHOW_TEXT);
    const parts = [];
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (node.parentElement?.closest("input, textarea, select, button, script, style")) continue;
      parts.push(node.textContent);
    }
    return parts.join(" ").replace(/\s+/g, " ").trim();
  }


  /** Suggests a readable field label from the website markup */
  function getLabel(element, index) {
    const references = element.getAttribute("aria-labelledby") || "";
    const referenced = references.split(/\s+/)
      .filter(Boolean)
      .map(id => labelText(document.getElementById(id)))
      .filter(Boolean)
      .join(" ");
    const labels = Array.from(element.labels || [], labelText).filter(Boolean);
    return referenced ||
      element.getAttribute("aria-label")?.trim() ||
      labels.join(" ") ||
      element.getAttribute("placeholder")?.trim() ||
      element.name ||
      element.id ||
      BUILDER_LABELS.UNNAMED_FIELD(index);
  }


  // SELECTORS
  /** Checks that a selector identifies only the intended control */
  function matchesOnly(selector, element) {
    const matches = document.querySelectorAll(selector);
    return matches.length === 1 && matches[0] === element;
  }


  /** Builds a positional selector when stable attributes are unavailable */
  function getPath(element) {
    const parts = [];
    for (let node = element; node; node = node.parentElement) {
      if (node.id) {
        const id = "#" + CSS.escape(node.id);
        if (matchesOnly(id, node)) {
          parts.unshift(id);
          break;
        }
      }
      let position = 1;
      for (let sibling = node.previousElementSibling; sibling; sibling = sibling.previousElementSibling) {
        if (sibling.localName === node.localName) position++;
      }
      parts.unshift(CSS.escape(node.localName) + ":nth-of-type(" + position + ")");
    }
    return parts.join(" > ");
  }


  /** Prefers unique IDs, names and descriptive attributes */
  function getSelector(element) {
    if (element.id) {
      const selector = "#" + CSS.escape(element.id);
      if (matchesOnly(selector, element)) return { selector, positional: false };
    }
    for (const attribute of ["name", "data-testid", "aria-label", "placeholder"]) {
      const text = element.getAttribute(attribute);
      if (!text) continue;
      const selector = element.localName + "[" + attribute + '="' + CSS.escape(text) + '"]';
      if (matchesOnly(selector, element)) return { selector, positional: false };
    }
    const selector = getPath(element);
    if (!matchesOnly(selector, element)) return null;
    return { selector, positional: true };
  }


  // FIELD TYPES
  /** Suggests an existing WebFormFiller control for each website field */
  function getFieldType(element) {
    if (element instanceof HTMLSelectElement) return FIELD_TYPES.DROPDOWN;
    if (element instanceof HTMLTextAreaElement) return FIELD_TYPES.TEXTAREA;
    if (element.type === FIELD_TYPES.SEARCH) return FIELD_TYPES.TEXT;
    if (element.type === FIELD_TYPES.RADIO) return null;
    return element.type;
  }


  // DETECTION
  /** Returns field metadata for the builder without changing the website */
  function detectFields() {
    const fields = [];
    const forms = Array.from(document.forms);
    for (const element of document.querySelectorAll("input, textarea, select")) {
      if (!isSupportedField(element) || !isVisible(element)) continue;
      if (element.matches(":disabled") || element.readOnly) continue;
      const target = getSelector(element);
      if (!target) continue;
      const form = element.form;
      const type = getFieldType(element);
      const combobox = element.getAttribute("role") === "combobox";
      fields.push({
        label: getLabel(element, fields.length + 1),
        type,
        websiteType: element.type,
        selector: target.selector,
        positional: target.positional,
        required: element.required || element.getAttribute("aria-required") === "true",
        formIndex: form ? forms.indexOf(form) : -1,
        formName: form ? form.getAttribute("name") || form.getAttribute("id") || "" : "",
        needsReview: target.positional || type === null || combobox
      });
    }
    return fields;
  }


  // RESULT
  return detectFields();
})();
