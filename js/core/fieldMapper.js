// IMPORTS
import { isValidString, isEmptyValue } from "./helpers.js";
import { getFormConfig, getWorkflowSettings } from "./configManager.js";

// CONSTANTS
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
    throw new Error("Invalid field mappings configuration.");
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
        throw new Error(`Conflicting mappings for selector: ${instruction.selector}`);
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
    throw new Error("Invalid mapping group.");
  }
  const mappings = group === undefined
    ? formConfig.mappings
    : formConfig.mappings.filter(
        (mapping) => mapping.group === group
      );
  if (group !== undefined && mappings.length === 0) {
    throw new Error(`No mappings found for group: ${group}`);
  }
  return buildMappings(
    mappings,
    values,
    workflowSettings.overwrite_existing === true,
    workflowSettings.skip_empty_values !== false
  );
}