// IMPORTS
import "./constants.js";
import { el, clearHost } from "./helpers.js";
import { getLookupFile, readLookupFile } from "./configManager.js";

// CONSTANTS
const {
  CSS_CLASSES,
  ERROR_MESSAGES,
  LOOKUPS,
  LOOKUP_KEYS,
  PARSING
} = globalThis.WebFormFillerConstants;

// STATE
const lookupCache = new Map();
let activeLookup = null;


// CSV PARSING
/** Parses CSV content including quoted values and embedded commas */
function parseCsv(content) {
  const rows = [];
  let row = [];
  let value = "";
  let quoted = false;
  content = content.replace(PARSING.BYTE_ORDER_MARK, "");
  for (let index = 0; index < content.length; index++) {
    const character = content[index];
    const nextCharacter = content[index + 1];
    if (character === '"') {
      if (quoted && nextCharacter === '"') {
        value += '"';
        index++;
      } else {
        quoted = !quoted;
      }
    } else if (character === "," && !quoted) {
      row.push(value.trim());
      value = "";
    } else if ((character === "\n" || character === "\r") && !quoted) {
      row.push(value.trim());
      if (row.some((item) => item !== "")) rows.push(row);
      row = [];
      value = "";
      if (character === "\r" && nextCharacter === "\n") index++;
    } else {
      value += character;
    }
  }
  if (quoted) throw new Error(ERROR_MESSAGES.UNCLOSED_QUOTATION_MARK_IN_CSV_FILE);
  row.push(value.trim());
  if (row.some((item) => item !== "")) rows.push(row);
  if (rows.length === 0) throw new Error(ERROR_MESSAGES.CSV_FILE_IS_EMPTY);
  const headers = rows.shift();
  if (headers.some((header) => header === "")) {
    throw new Error(ERROR_MESSAGES.CSV_CONTAINS_AN_EMPTY_COLUMN_HEADING);
  }
  if (new Set(headers).size !== headers.length) {
    throw new Error(ERROR_MESSAGES.CSV_CONTAINS_DUPLICATE_COLUMN_HEADINGS);
  }
  const records = [];
  for (let index = 0; index < rows.length; index++) {
    const values = rows[index];
    if (values.length !== headers.length) {
      throw new Error(ERROR_MESSAGES.INVALID_CSV_COLUMN_COUNT_IN_RECORD(index + 1));
    }
    const record = Object.create(null);
    for (let column = 0; column < headers.length; column++) {
      record[headers[column]] = values[column];
    }
    records.push(record);
  }
  return records;
}


// LOAD
/** Loads and caches a locally registered CSV dataset */
async function loadCsvFile(filePath) {
  const file = getLookupFile(filePath);
  if (lookupCache.has(file)) {
    return lookupCache.get(file);
  }
  const request = readLookupFile(filePath).then(parseCsv);
  lookupCache.set(file, request);
  try {
    return await request;
  } catch (error) {
    lookupCache.delete(file);
    throw new Error(ERROR_MESSAGES.FAILED_TO_LOAD(filePath, error.message));
  }
}


// VALIDATION
/** Validates lookup settings and referenced CSV columns */
function validateSettings(settings, records) {
  if (!Array.isArray(settings.search_fields) || !settings.search_fields.length) {
    throw new Error(ERROR_MESSAGES.MISSING_SEARCH_FIELDS_FOR(settings.id));
  }
  if (!settings.display) {
    throw new Error(ERROR_MESSAGES.MISSING_DISPLAY_FORMAT_FOR(settings.id));
  }
  if (!settings.populate || typeof settings.populate !== "object") {
    throw new Error(ERROR_MESSAGES.MISSING_POPULATION_MAPPINGS_FOR(settings.id));
  }
  if (!Number.isInteger(settings.minimum_characters) || settings.minimum_characters < 1) {
    throw new Error(ERROR_MESSAGES.INVALID_MINIMUM_CHARACTERS_FOR(settings.id));
  }
  if (!Number.isInteger(settings.maximum_results) || settings.maximum_results < 1) {
    throw new Error(ERROR_MESSAGES.INVALID_MAXIMUM_RESULTS_FOR(settings.id));
  }
  if (!records.length) {
    throw new Error(ERROR_MESSAGES.NO_LOOKUP_RECORDS_FOUND_IN(settings.source));
  }
  const columns = Object.keys(records[0]);
  const requiredColumns = new Set([
    ...settings.search_fields,
    ...Object.keys(settings.populate)
  ]);
  const references = settings.display.matchAll(PARSING.PLACEHOLDER);
  for (const reference of references) {
    requiredColumns.add(reference[1]);
  }
  for (const column of requiredColumns) {
    if (!columns.includes(column)) {
      throw new Error(ERROR_MESSAGES.CSV_COLUMN_NOT_FOUND(column, settings.source));
    }
  }
}


// SEARCH
/** Normalises text according to the configured case sensitivity */
function normaliseText(value, caseSensitive) {
  const text = String(value ?? "").trim();
  return caseSensitive ? text : text.toLowerCase();
}


/** Separates an optional leading number from the search text */
function prepareSearch(value, settings) {
  let searchText = value.trimStart();
  let leadingNumber = "";
  if (settings.ignore_leading_number) {
    const match = searchText.match(LOOKUPS.LEADING_NUMBER_PATTERN);
    if (match) {
      leadingNumber = match[1];
      searchText = searchText.slice(match[0].length);
    }
  }
  return {
    searchText: normaliseText(searchText, settings.case_sensitive),
    leadingNumber
  };
}


/** Searches configured columns and prioritises prefix matches */
function searchRecords(records, searchText, settings) {
  const prefixMatches = [];
  const partialMatches = [];
  if (searchText.length < settings.minimum_characters) return [];
  for (const record of records) {
    let prefixMatch = false;
    let partialMatch = false;
    for (const column of settings.search_fields) {
      const value = normaliseText(record[column], settings.case_sensitive);
      if (value.startsWith(searchText)) {
        prefixMatch = true;
        break;
      }
      if (value.includes(searchText)) partialMatch = true;
    }
    if (prefixMatch) {
      prefixMatches.push(record);
    } else if (partialMatch && partialMatches.length < settings.maximum_results) {
      partialMatches.push(record);
    }
    if (prefixMatches.length >= settings.maximum_results) break;
  }
  return [...prefixMatches, ...partialMatches].slice(0, settings.maximum_results);
}


/** Replaces display placeholders with CSV column values */
function formatDisplay(record, template) {
  return template.replace(PARSING.PLACEHOLDER, function (match, column) {
    return record[column] ?? "";
  });
}


// SUGGESTIONS
/** Closes the currently displayed lookup suggestions */
export function closeSuggestions() {
  if (!activeLookup) return;
  clearHost(activeLookup.suggestions);
  activeLookup.suggestions.hidden = true;
  activeLookup.input.setAttribute("aria-expanded", "false");
  activeLookup.input.removeAttribute("aria-activedescendant");
  activeLookup = null;
}


/** Highlights a suggestion during keyboard navigation */
function highlightSuggestion(index) {
  if (!activeLookup) return;
  const options = activeLookup.suggestions.children;
  if (!options.length) return;
  if (index < 0) {
    index = options.length - 1;
  } else if (index >= options.length) {
    index = 0;
  }
  activeLookup.selectedIndex = index;
  for (let position = 0; position < options.length; position++) {
    const selected = position === index;
    options[position].classList.toggle(CSS_CLASSES.ACTIVE_LOOKUP, selected);
    options[position].setAttribute("aria-selected", String(selected));
  }
  const selectedOption = options[index];
  activeLookup.input.setAttribute("aria-activedescendant", selectedOption.id);
  selectedOption.scrollIntoView({ block: "nearest" });
}


/** Populates configured fields using the selected CSV record */
function selectSuggestion(index) {
  if (!activeLookup) return;
  const lookup = activeLookup;
  const record = lookup.results[index];
  if (!record) return;
  closeSuggestions();
  for (const [column, fieldId] of Object.entries(lookup.settings.populate)) {
    let value = record[column] ?? "";
    if (
      fieldId === lookup.settings.id &&
      lookup.settings.preserve_leading_number &&
      lookup.leadingNumber
    ) {
      value = `${lookup.leadingNumber} ${value}`;
    }
    lookup.setFieldValue(fieldId, value);
  }
  lookup.input.setCustomValidity("");
  lookup.input.focus();
}


/** Builds and displays the matching lookup suggestions */
function showSuggestions(lookup) {
  closeSuggestions();
  if (!lookup.results.length) return;
  activeLookup = lookup;
  activeLookup.selectedIndex = -1;
  const fragment = document.createDocumentFragment();
  lookup.results.forEach(function (record, index) {
    const option = el("li", CSS_CLASSES.LOOKUP_OPTION, formatDisplay(record, lookup.settings.display));
    option.id = `${lookup.input.id}-option-${index}`;
    option.setAttribute("role", "option");
    option.setAttribute("aria-selected", "false");
    option.addEventListener("mousedown", function (event) {
      event.preventDefault();
    });
    option.addEventListener("click", function () {
      selectSuggestion(index);
    });
    fragment.appendChild(option);
  });
  lookup.suggestions.replaceChildren(fragment);
  lookup.suggestions.hidden = false;
  lookup.input.setAttribute("aria-expanded", "true");
  if (lookup.settings.auto_select && lookup.results.length === 1) {
    highlightSuggestion(0);
  }
}


// KEYBOARD
/** Handles keyboard navigation and suggestion selection */
function handleKeyDown(event, input) {
  if (!activeLookup || activeLookup.input !== input) return;
  switch (event.key) {
    case LOOKUP_KEYS.NEXT:
      event.preventDefault();
      highlightSuggestion(activeLookup.selectedIndex + 1);
      break;
    case LOOKUP_KEYS.PREVIOUS:
      event.preventDefault();
      highlightSuggestion(activeLookup.selectedIndex - 1);
      break;
    case LOOKUP_KEYS.SELECT:
      event.preventDefault();
      if (activeLookup.selectedIndex >= 0) {
        selectSuggestion(activeLookup.selectedIndex);
      } else {
        closeSuggestions();
      }
      break;
    case LOOKUP_KEYS.CLOSE:
      event.preventDefault();
      closeSuggestions();
      break;
    case LOOKUP_KEYS.LEAVE:
      closeSuggestions();
      break;
  }
}


// BUILD
/** Attaches autocomplete functionality to a configured input field */
export async function attachLookup(input, settings, setFieldValue) {
  if (!settings.source) {
    throw new Error(ERROR_MESSAGES.MISSING_LOOKUP_SOURCE_FOR(settings.id));
  }
  const records = await loadCsvFile(settings.source);
  validateSettings(settings, records);
  const suggestions = el("ul", CSS_CLASSES.LOOKUP_SUGGESTIONS);
  suggestions.id = `${input.id}-suggestions`;
  suggestions.setAttribute("role", "listbox");
  suggestions.hidden = true;
  input.setAttribute("role", "combobox");
  input.setAttribute("aria-autocomplete", "list");
  input.setAttribute("aria-expanded", "false");
  input.setAttribute("aria-controls", suggestions.id);
  input.autocomplete = "off";
  input.parentElement.appendChild(suggestions);
  const onInput = function () {
    const search = prepareSearch(input.value, settings);
    const results = searchRecords(records, search.searchText, settings);
    if (settings.allow_free_text === false && input.value.trim()) {
      input.setCustomValidity(ERROR_MESSAGES.PLEASE_SELECT_A_VALUE_FROM_THE_SUGGESTIONS);
    } else {
      input.setCustomValidity("");
    }
    showSuggestions({
      input,
      suggestions,
      results,
      settings,
      leadingNumber: search.leadingNumber,
      setFieldValue
    });
  };
  const onKeyDown = function (event) {
    handleKeyDown(event, input);
  };
  const onBlur = function () {
    if (activeLookup && activeLookup.input === input) closeSuggestions();
  };
  input.addEventListener("input", onInput);
  input.addEventListener("keydown", onKeyDown);
  input.addEventListener("blur", onBlur);
  return function cleanup() {
    if (activeLookup && activeLookup.input === input) closeSuggestions();
    input.removeEventListener("input", onInput);
    input.removeEventListener("keydown", onKeyDown);
    input.removeEventListener("blur", onBlur);
    suggestions.remove();
  };
}


// CACHE
/** Clears all cached lookup datasets */
export function clearLookupCache() {
  closeSuggestions();
  lookupCache.clear();
}
