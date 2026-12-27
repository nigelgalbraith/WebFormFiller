// IMPORTS
import "../core/constants.js";

// CONSTANTS
const { BROWSER_SETTINGS } = globalThis.WebFormFillerConstants;


// NAVIGATION
/** Opens the configuration help guide in a new browser tab */
export function openConfigHelpPage() {
  window.open(
    BROWSER_SETTINGS.CONFIG_HELP_URL,
    "_blank",
    "noopener,noreferrer"
  );
}
