//==================================================
// WEB FORM FILLER - FIELD DETECTOR
//==================================================
(() => {
  "use strict";
  // CONSTANTS
  const {
    BUILDER_ERRORS,
    BUILDER_LABELS,
    BUILDER_MESSAGES,
    DETECTION_SETTINGS,
    FIELD_TYPES,
    TIMEOUTS
  } = globalThis.WebFormFillerConstants;
  const { isSupportedField, isVisible } = globalThis.WebFormFillerWebsiteFields;


  // LABELS
  /** Reads label text without including nested form controls */
  function labelText(label) {
    if (!label) return "";
    const walker = document.createTreeWalker(label, NodeFilter.SHOW_TEXT);
    const parts = [];
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (node.parentElement?.closest(DETECTION_SETTINGS.LABEL_EXCLUSIONS)) continue;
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
      if (matchesOnly(selector, element)) {
        return { selector, positional: false };
      }
    }
    for (const attribute of DETECTION_SETTINGS.FIELD_ATTRIBUTES) {
      const text = element.getAttribute(attribute);
      if (!text) continue;
      const selector = element.localName + "[" + attribute + '="' + CSS.escape(text) + '"]';
      if (matchesOnly(selector, element)) {
        return { selector, positional: false };
      }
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


  // PASS 1 - GROUPS
  /** Reads names from linked labels, including tab buttons */
  function groupName(node) {
    const ids = node.getAttribute("aria-labelledby") || "";
    const referenced = ids.split(/\s+/)
      .filter(Boolean)
      .map(id => document.getElementById(id)?.textContent?.trim())
      .filter(Boolean)
      .join(" ");
    return referenced || node.getAttribute("aria-label")?.trim() || "";
  }


  /** Links tab controls to existing panels without activating them */
  function detectGroups() {
    const groups = new Map();
    const tabs = DETECTION_SETTINGS.TAB_SELECTOR;
    for (const tab of document.querySelectorAll(tabs)) {
      const target = tab.getAttribute("data-bs-target") ||
        tab.getAttribute("data-target") ||
        tab.getAttribute("href") || "";
      const id = tab.getAttribute("aria-controls")?.trim() ||
        (target.startsWith("#") ? target.slice(1) : "");
      const panel = id && document.getElementById(id);
      const name = groupName(tab) || tab.textContent.trim() || tab.title;
      if (panel && name) groups.set(panel, { name, panel: true });
    }
    const containers = DETECTION_SETTINGS.GROUP_SELECTOR;
    for (const node of document.querySelectorAll(containers)) {
      if (groups.has(node)) continue;
      const panel = node.matches(DETECTION_SETTINGS.PANEL_SELECTOR);
      const heading = node.querySelector(DETECTION_SETTINGS.HEADING_SELECTOR);
      const name = groupName(node) || labelText(heading) || (panel ? node.id : "");
      if (name || panel) groups.set(node, { name, panel });
    }
    return groups;
  }


  /** Prefers the closest tab panel over fieldsets nested within it */
  function findGroup(element, groups) {
    let nearest = null;
    for (let node = element.parentElement; node; node = node.parentElement) {
      const group = groups.get(node);
      if (!group) continue;
      if (group.panel) return group;
      nearest ??= group;
    }
    return nearest;
  }


  /** Allows inactive panels but excludes independently hidden controls */
  function inHiddenPanel(element, groups) {
    for (let node = element; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      const hidden = node.hidden ||
        style.display === "none" ||
        style.opacity === "0" ||
        node.getAttribute("aria-hidden") === "true" ||
        (style.visibility !== "visible" && node.parentElement &&
          getComputedStyle(node.parentElement).visibility === "visible");
      if (hidden) return groups.get(node)?.panel === true;
    }
    return false;
  }


  // PASS 2 - FIELDS
  /** Returns the complete tab hierarchy containing a website field */
  function getTabPath(element, groups) {
    const path = [];
    for (let node = element.parentElement; node; node = node.parentElement) {
      const group = groups.get(node);
      if (!group?.panel && !node.matches(DETECTION_SETTINGS.PANEL_SELECTOR)) continue;
      const id = node.id || getPath(node);
      const name = group?.name || node.id ||
        BUILDER_LABELS.UNNAMED_TAB(path.length + 1);
      path.unshift({
        id,
        name: name.replace(/\s+/g, " ").trim()
      });
    }
    return path;
  }


  /** Extracts available dropdown values and displayed labels */
  function getOptions(element) {
    if (!(element instanceof HTMLSelectElement)) return [];
    return Array.from(element.options)
      .filter(option => !option.matches(":disabled") && option.value.trim() !== "")
      .map(option => ({
        value: option.value,
        label: option.label.trim() || option.value
      }));
  }


  /** Detects website fields, forms, standalone controls and tab hierarchy */
  function detectFields(root = document) {
    const groups = detectGroups();
    const fields = [];
    const forms = Array.from(document.forms);
    for (const element of root.querySelectorAll(DETECTION_SETTINGS.FIELD_SELECTOR)) {
      if (!isSupportedField(element) || element.matches(":disabled") || element.readOnly) continue;
      const group = findGroup(element, groups);
      const inactive = !isVisible(element);
      if (inactive && (!group?.panel || !inHiddenPanel(element, groups))) continue;
      const target = getSelector(element);
      if (!target) continue;
      const form = element.form;
      const formIndex = form ? forms.indexOf(form) : -1;
      const tabPath = getTabPath(element, groups);
      const tab = tabPath.at(-1);
      const type = getFieldType(element);
      const options = getOptions(element);
      const reviewOptions = type === FIELD_TYPES.DROPDOWN &&
        (!options.length || new Set(options.map(option => option.value)).size !== options.length);
      fields.push({
        websiteId: element.id || "",
        tabPath,
        tabId: tab?.id || "",
        tabName: tab?.name || "",
        standalone: !form,
        formIndex,
        formId: form?.getAttribute("id") || "",
        formName: form ? groupName(form) ||
          form.getAttribute("name") ||
          form.getAttribute("id") ||
          BUILDER_LABELS.UNNAMED_FORM(formIndex + 1) : "",
        group: tab?.name || group?.name.replace(/\s+/g, " ").trim() || "",
        label: getLabel(element, fields.length + 1),
        type,
        websiteType: element.type,
        options,
        selector: target.selector,
        positional: target.positional,
        required: element.required ||
          element.getAttribute("aria-required") === "true",
        needsReview: inactive ||
          target.positional ||
          type === null ||
          reviewOptions ||
          element.getAttribute("role") === "combobox"
      });
    }
    return fields;
  }


  // ACTIVE TAB DETECTION
  /** Activates a tab and waits for its panel to finish rendering */
  async function scanTab(tab, collect) {
    const id = tab.getAttribute("aria-controls");
    const end = Date.now() + TIMEOUTS.TAB_DETECTION_TIMEOUT;
    let lastChange = Date.now();
    let panel;
    const observer = new MutationObserver(() => {
      lastChange = Date.now();
    });
    try {
      if (tab.getAttribute("aria-selected") !== "true") tab.click();
      while (Date.now() < end) {
        const current = document.getElementById(id);
        if (current && current !== panel) {
          observer.disconnect();
          panel = current;
          lastChange = Date.now();
          observer.observe(panel, {
            childList: true,
            subtree: true,
            attributes: true
          });
        }
        if (current &&
            tab.getAttribute("aria-selected") === "true" &&
            isVisible(current)) {
          if (!collect) return [];
          if (current.getAttribute("aria-busy") !== "true" &&
              current.querySelector(DETECTION_SETTINGS.FIELD_SELECTOR) &&
              Date.now() - lastChange >= TIMEOUTS.TAB_DETECTION_SETTLE) {
            return detectFields(current);
          }
        }
        await new Promise(resolve =>
          setTimeout(resolve, TIMEOUTS.TAB_DETECTION_POLL)
        );
      }
      if (tab.getAttribute("aria-selected") !== "true") {
        throw new Error(BUILDER_ERRORS.TAB_SELECTION_FAILED(tab.textContent.trim()));
      }
      return collect && panel?.isConnected && isVisible(panel) ?
        detectFields(panel) : [];
    } finally {
      observer.disconnect();
    }
  }


  /** Scans available tabs and restores the original selection */
  async function detectAllFields() {
    const fields = detectFields();
    const selected = document.querySelector(DETECTION_SETTINGS.ACTIVE_TAB_SELECTOR);
    const list = selected?.parentElement;
    if (!list || !isVisible(selected)) return fields;
    const tabs = Array.from(list.children).filter(tab => {
      if (!tab.matches(DETECTION_SETTINGS.SCANNABLE_TAB_SELECTOR) ||
          tab.getAttribute("aria-disabled") === "true" ||
          !isVisible(tab)) return false;
      const panel = document.getElementById(tab.getAttribute("aria-controls"));
      return panel?.getAttribute("role") === "tabpanel" &&
        panel.getAttribute("aria-labelledby") === tab.id;
    });
    if (!tabs.includes(selected) || tabs.length < 2) return fields;
    if (!window.confirm(BUILDER_MESSAGES.CONFIRM_TAB_SCAN)) return fields;
    const key = field => JSON.stringify([
      field.tabPath.map(tab => tab.id),
      field.selector
    ]);
    const seen = new Map(fields.map((field, index) => [key(field), index]));
    try {
      for (const tab of tabs) {
        if (tab === selected) continue;
        if (!tab.isConnected) {
          throw new Error(BUILDER_ERRORS.TAB_LIST_CHANGED);
        }
        for (const field of await scanTab(tab, true)) {
          const id = key(field);
          if (!seen.has(id)) seen.set(id, fields.length);
          fields[seen.get(id)] = field;
        }
      }
    } finally {
      await scanTab(selected, false);
    }
    return fields;
  }


  // RESULT
  return detectAllFields();
})();