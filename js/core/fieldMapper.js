// IMPORTS
import "./constants.js";
import { isValidString, isEmptyValue } from "./helpers.js";
import { getFormConfig, getWorkflowSettings } from "./configManager.js";

// CONSTANTS
const { ERROR_MESSAGES, PARSING } = globalThis.WebFormFillerConstants;


// VALUES
/** Retrieves a field value using its configuration ID */
function getValue(fieldId, values) {
  if (!Object.prototype.hasOwnProperty.call(values, fieldId)) {
    throw new Error(ERROR_MESSAGES.UNKNOWN_FIELD_REFERENCE(fieldId));
  }
  return values[fieldId] ?? "";
}


/** Resolves configured placeholders while preserving single field data types */
export function resolveValue(template, values) {
  if (typeof template !== "string") {
    throw new Error(ERROR_MESSAGES.MAPPING_VALUE_MUST_BE_A_STRING);
  }
  const singleField = template.match(PARSING.SINGLE_FIELD);
  if (singleField) {
    return getValue(singleField[1], values);
  }
  const result = template.replace(PARSING.PLACEHOLDER, function (match, fieldId) {
    return String(getValue(fieldId, values));
  });
  return result.trim();
}


// VALIDATION
/** Validates an individual field mapping definition */
function validateMapping(mapping) {
  if (!mapping || typeof mapping !== "object") {
    throw new Error(ERROR_MESSAGES.INVALID_FIELD_MAPPING);
  }
  if (!isValidString(mapping.value)) {
    throw new Error(ERROR_MESSAGES.MAPPING_VALUE_IS_MISSING);
  }
  if (!Array.isArray(mapping.targets) || !mapping.targets.length) {
    throw new Error(ERROR_MESSAGES.MISSING_TARGETS_FOR_MAPPING(mapping.value));
  }
  for (const target of mapping.targets) {
    if (!isValidString(target)) {
      throw new Error(ERROR_MESSAGES.INVALID_TARGET_FOR_MAPPING(mapping.value));
    }
  }
}


// BUILD
/** Converts a mapping into individual destination instructions */
function createMappingInstructions(mapping, values, overwriteExisting, skipEmptyValues) {
  validateMapping(mapping);
  const value = resolveValue(mapping.value, values);
  if (isEmptyValue(value) && (skipEmptyValues || !overwriteExisting)) return [];
  return mapping.targets.map(function (target) {
    return {
      selector: target.trim(),
      value,
      overwrite_existing: overwriteExisting
    };
  });
}


/** Builds destination instructions and rejects conflicting mappings */
export function buildMappings(mappings, values, overwriteExisting = false, skipEmptyValues = true) {
  if (!Array.isArray(mappings)) {
    throw new Error(ERROR_MESSAGES.INVALID_FIELD_MAPPINGS_CONFIGURATION);
  }
  const instructions = new Map();
  for (const mapping of mappings) {
    const mappingInstructions = createMappingInstructions(
      mapping,
      values,
      overwriteExisting,
      skipEmptyValues !== false
    );
    for (const instruction of mappingInstructions) {
      const existing = instructions.get(instruction.selector);
      if (existing && existing.value !== instruction.value) {
        throw new Error(ERROR_MESSAGES.CONFLICTING_MAPPINGS_FOR_SELECTOR(instruction.selector));
      }
      instructions.set(instruction.selector, instruction);
    }
  }
  return Array.from(instructions.values());
}


/** Builds website population instructions for all mappings or a selected group */
export function mapForm(formId, values, group = undefined) {
  const formConfig = getFormConfig(formId);
  const workflowSettings = getWorkflowSettings(formId);
  if (group !== undefined && !isValidString(group)) {
    throw new Error(ERROR_MESSAGES.INVALID_MAPPING_GROUP);
  }
  const mappings = group === undefined
    ? formConfig.mappings
    : formConfig.mappings.filter(
        (mapping) => mapping.group === group
      );
  if (group !== undefined && mappings.length === 0) {
    throw new Error(ERROR_MESSAGES.NO_MAPPINGS_FOUND_FOR_GROUP(group));
  }
  return buildMappings(
    mappings,
    values,
    workflowSettings.overwrite_existing === true,
    workflowSettings.skip_empty_values !== false
  );
}
