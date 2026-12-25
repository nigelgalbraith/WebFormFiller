// IMPORTS
import { isValidString, isEmptyValue } from "./helpers.js";
import { getFormConfig, getWorkflowSettings } from "./configmanager.js";

// STATE
const PLACEHOLDER_PATTERN = /\{([^{}]+)\}/g;
const SINGLE_FIELD_PATTERN = /^\{([^{}]+)\}$/;

// VALUES
/** Retrieves a field value using its configuration ID */
function getValue(fieldId, values) {
  if (!Object.prototype.hasOwnProperty.call(values, fieldId)) {
    throw new Error(`Unknown field reference: ${fieldId}`);
  }
  return values[fieldId] ?? "";
}


/** Resolves configured placeholders while preserving single field data types */
export function resolveValue(template, values) {
  if (typeof template !== "string") {
    throw new Error("Mapping value must be a string.");
  }
  const singleField = template.match(SINGLE_FIELD_PATTERN);
  if (singleField) {
    return getValue(singleField[1], values);
  }
  const result = template.replace(PLACEHOLDER_PATTERN, function (match, fieldId) {
    return String(getValue(fieldId, values));
  });
  return result.trim();
}


// VALIDATION
/** Validates an individual field mapping definition */
function validateMapping(mapping) {
  if (!mapping || typeof mapping !== "object") {
    throw new Error("Invalid field mapping.");
  }
  if (!isValidString(mapping.value)) {
    throw new Error("Mapping value is missing.");
  }
  if (!Array.isArray(mapping.targets) || !mapping.targets.length) {
    throw new Error(`Missing targets for mapping: ${mapping.value}`);
  }
  for (const target of mapping.targets) {
    if (!isValidString(target)) {
      throw new Error(`Invalid target for mapping: ${mapping.value}`);
    }
  }
}


// BUILD
/** Converts a mapping into individual destination instructions */
function createMappingInstructions(mapping, values, overwriteExisting) {
  validateMapping(mapping);
  const value = resolveValue(mapping.value, values);
  if (isEmptyValue(value)) return [];
  return mapping.targets.map(function (target) {
    return {
      selector: target.trim(),
      value,
      overwrite_existing: overwriteExisting
    };
  });
}


/** Builds destination instructions and rejects conflicting mappings */
export function buildMappings(mappings, values, overwriteExisting = false) {
  if (!Array.isArray(mappings)) {
    throw new Error("Invalid field mappings configuration.");
  }
  const instructions = new Map();
  for (const mapping of mappings) {
    const mappingInstructions = createMappingInstructions(
      mapping,
      values,
      overwriteExisting
    );
    for (const instruction of mappingInstructions) {
      const existing = instructions.get(instruction.selector);
      if (existing && existing.value !== instruction.value) {
        throw new Error(`Conflicting mappings for selector: ${instruction.selector}`);
      }
      instructions.set(instruction.selector, instruction);
    }
  }
  return Array.from(instructions.values());
}


/** Builds website population instructions from the selected form configuration */
export function mapForm(websiteId, formId, values) {
  const formConfig = getFormConfig(websiteId, formId);
  const workflowSettings = getWorkflowSettings(websiteId, formId);
  return buildMappings(
    formConfig.mappings,
    values,
    workflowSettings.overwrite_existing === true
  );
}