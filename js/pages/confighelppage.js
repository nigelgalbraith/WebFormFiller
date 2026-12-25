// CONSTANTS
const CONFIG_HELP_URL = "https://github.com/nigelgalbraith/WebFormFiller/blob/main/CONFIGURATION.md";
const LINK_TARGET = "_blank";
const LINK_FEATURES = "noopener,noreferrer";

// NAVIGATION
/** Opens the configuration help guide in a new browser tab */
export function openConfigHelpPage() {
  window.open(
    CONFIG_HELP_URL,
    LINK_TARGET,
    LINK_FEATURES
  );
}