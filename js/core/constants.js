// SHARED CONSTANTS
// Loaded by ES modules, Firefox background scripts and injected content scripts.
// Use no static imports or exports. Only the application calls the lazy page loaders.
(() => {
  "use strict";
  if (Object.prototype.hasOwnProperty.call(globalThis, "WebFormFillerConstants")) return;


  // APPLICATION
  const APPLICATION = Object.freeze({
    ROOT_ID: "app",
    PAGE_PARAM: "page",
    TITLE: "Web Form Filler"
  });


  // LOOKUPS
  const LOOKUPS = Object.freeze({
    LEADING_NUMBER_PATTERN: /^\s*(\d+[a-z]?(?:[/-]\d+[a-z]?)*)\s+/i,
    DEFAULTS: Object.freeze({
      minimum_characters: 3,
      maximum_results: 10,
      case_sensitive: false
    })
  });


  // WORKFLOW ACTIONS
  const WORKFLOW_ACTIONS = Object.freeze({
    CLICK: "click",
    WAIT_FOR: "wait_for",
    WAIT_UNTIL_GONE: "wait_until_gone",
    SELECT: "select",
    READ: "read",
    NAVIGATE: "navigate",
    FOCUS_TAB: "focus_tab",
    OPEN_TAB: "open_tab",
    VALIDATE: "validate",
    POPULATE: "populate",
    CLEAR: "clear",
    CONFIRM: "confirm"
  });


  // TIMEOUTS
  const TIMEOUTS = Object.freeze({
    PAGE_LOAD: 30000,
    POPULATION_SETTLE_TIME: 0,
    POLL_INTERVAL: 150,
    RECOVERY_URL_REVOKE: 60000,
    DEFAULT_WORKFLOW: 10000,
    TAB_DETECTION_TIMEOUT: 4000,
    TAB_DETECTION_SETTLE: 300,
    TAB_DETECTION_POLL: 100
  });


  // FIELD DETECTION
  const DETECTION_SETTINGS = Object.freeze({
    FIELD_SELECTOR: "input, textarea, select",
    LABEL_EXCLUSIONS: "input, textarea, select, button, script, style",
    FIELD_ATTRIBUTES: Object.freeze([
      "name",
      "data-testid",
      "aria-label",
      "placeholder"
    ]),
    TAB_SELECTOR: '[role="tab"], [data-bs-toggle="tab"], [data-toggle="tab"], [data-bs-toggle="pill"], [data-toggle="pill"], [role="tablist"] a[href^="#"]',
    GROUP_SELECTOR: '[role="tabpanel"], .tab-pane, fieldset, section, [role="group"], [role="region"]',
    PANEL_SELECTOR: '[role="tabpanel"], .tab-pane',
    HEADING_SELECTOR: ":scope > :is(legend, h1, h2, h3, h4, h5, h6, [role=heading])",
    ACTIVE_TAB_SELECTOR: 'li.tabsheet[role="tab"][aria-selected="true"][aria-controls]',
    SCANNABLE_TAB_SELECTOR: 'li.tabsheet[role="tab"][aria-controls]'
  });


  // WORKFLOWS
  const WORKFLOWS = Object.freeze({
    BROWSER_ACTIONS: Object.freeze([
      WORKFLOW_ACTIONS.CLICK,
      WORKFLOW_ACTIONS.WAIT_FOR,
      WORKFLOW_ACTIONS.WAIT_UNTIL_GONE,
      WORKFLOW_ACTIONS.SELECT,
      WORKFLOW_ACTIONS.READ,
      WORKFLOW_ACTIONS.NAVIGATE,
      WORKFLOW_ACTIONS.FOCUS_TAB,
      WORKFLOW_ACTIONS.OPEN_TAB
    ]),
    SELECTOR_ACTIONS: Object.freeze([
      WORKFLOW_ACTIONS.CLICK,
      WORKFLOW_ACTIONS.WAIT_FOR,
      WORKFLOW_ACTIONS.WAIT_UNTIL_GONE,
      WORKFLOW_ACTIONS.SELECT,
      WORKFLOW_ACTIONS.READ
    ]),
    LOCAL_ACTIONS: Object.freeze([
      WORKFLOW_ACTIONS.VALIDATE,
      WORKFLOW_ACTIONS.POPULATE,
      WORKFLOW_ACTIONS.CLEAR,
      WORKFLOW_ACTIONS.CONFIRM
    ]),
    CONNECTION_FREE_ACTIONS: Object.freeze([
      WORKFLOW_ACTIONS.CLEAR,
      WORKFLOW_ACTIONS.VALIDATE,
      WORKFLOW_ACTIONS.CONFIRM
    ]),
    CONTENT_ACTIONS: Object.freeze([
      WORKFLOW_ACTIONS.POPULATE,
      WORKFLOW_ACTIONS.CLICK,
      WORKFLOW_ACTIONS.WAIT_FOR,
      WORKFLOW_ACTIONS.WAIT_UNTIL_GONE,
      WORKFLOW_ACTIONS.SELECT,
      WORKFLOW_ACTIONS.READ
    ]),
    DEFAULTS: Object.freeze({
      default_timeout: TIMEOUTS.DEFAULT_WORKFLOW,
      stop_on_error: true,
      overwrite_existing: true,
      skip_empty_values: true
    })
  });


  // CONFIG DEFAULTS
  const CONFIG_DEFAULTS = Object.freeze({
    application: Object.freeze({ title: APPLICATION.TITLE }),
    lookup: LOOKUPS.DEFAULTS,
    workflow: WORKFLOWS.DEFAULTS
  });


  // STATE KEYS
  const STATE_KEYS = Object.freeze({
    FORM_ID: "formId",
    TARGET_TAB: "targetTab",
    TAB_ID: "tabId",
    WORKFLOW_RUNNING: "workflowRunning"
  });


  // FORM STATE
  const FORM_STATE = Object.freeze({
    INITIAL: Object.freeze([
      Object.freeze([STATE_KEYS.FORM_ID, null]),
      Object.freeze([STATE_KEYS.TARGET_TAB, null]),
      Object.freeze([STATE_KEYS.TAB_ID, null]),
      Object.freeze([STATE_KEYS.WORKFLOW_RUNNING, false])
    ])
  });


  // STORAGE
  // Preserve the identifiers used by existing encrypted records.
  const HEADER = "webformfiller:v1:header";
  const STORAGE = Object.freeze({
    HEADER,
    HEADER_VERSION: 2,
    SESSION_KEY: "webformfiller:v1:key",
    WEBSITE_KEY_PREFIX: "remembered_website:",
    PASSWORD_LABEL: HEADER + ":password",
    RECOVERY_LABEL: HEADER + ":recovery",
    THEME_KEY: "theme",
    SOURCE_SESSION_KEY_PREFIX: "webform_source_",
    TARGET_SESSION_KEY_PREFIX: "application_session_"
  });


  // ENCRYPTION
  const ENCRYPTION = Object.freeze({
    KEY_BYTES: 32,
    KEY_BITS: 256,
    IV_BYTES: 12,
    PASSWORD_SALT_BYTES: 16,
    ITERATIONS: 600000,
    ALGORITHM: "AES-GCM",
    KEY_DERIVATION_ALGORITHM: "PBKDF2",
    KEY_DERIVATION_HASH: "SHA-256",
    KEY_USAGES: Object.freeze(["encrypt", "decrypt"]),
    DERIVATION_KEY_USAGES: Object.freeze(["deriveBits"])
  });


  // PASSWORD
  const PASSWORD = Object.freeze({
    MIN_LENGTH: 12,
    RESET_CONFIRMATION: "RESET"
  });


  // RECOVERY
  const RECOVERY = Object.freeze({
    FILENAME: "WebFormFiller-Recovery-Key.txt",
    MIME_TYPE: "text/plain;charset=utf-8"
  });


  // PASSWORD MESSAGES
  const PASSWORD_MESSAGES = Object.freeze({
    DIALOGS: Object.freeze({
      create: Object.freeze([
        "Create master password",
        `Use at least ${PASSWORD.MIN_LENGTH} characters. You will receive a recovery key.`,
        "Create password"
      ]),
      unlock: Object.freeze([
        "Unlock remembered settings",
        "Enter your master password for this Firefox session.",
        "Unlock"
      ]),
      change: Object.freeze([
        "Change master password",
        `Use at least ${PASSWORD.MIN_LENGTH} characters. Your saved settings and recovery key will remain valid.`,
        "Change password"
      ]),
      recover: Object.freeze([
        "Recover settings",
        `Enter your recovery key and a new password of at least ${PASSWORD.MIN_LENGTH} characters. Your old recovery key will be replaced.`,
        "Recover"
      ]),
      replace: Object.freeze([
        "Replace recovery key",
        "Your previous recovery key will stop working immediately.",
        "Replace key"
      ]),
      reset: Object.freeze([
        "Delete remembered settings",
        "This permanently deletes all saved configurations, CSV copies and password settings for every website. Original files are untouched. Type RESET to confirm.",
        "Delete all saved settings"
      ])
    }),
    FORGOT_TITLE: "Forgot master password?",
    FORGOT_HELP: "Use your recovery key to keep saved data. Without it, you can delete all remembered settings and start again.",
    WORKING: "Working…"
  });


  // FIELD TYPES
  const FIELD_TYPES = Object.freeze({
    TEXT: "text",
    EMAIL: "email",
    TEL: "tel",
    NUMBER: "number",
    DATE: "date",
    TIME: "time",
    URL: "url",
    SEARCH: "search",
    CHECKBOX: "checkbox",
    RADIO: "radio",
    TEXTAREA: "textarea",
    DROPDOWN: "dropdown",
    CONSTANT: "constant",
    LOOKUP: "lookup",
    PASSWORD: "password",
    HIDDEN: "hidden",
    FILE: "file"
  });


  // FIELD SETTINGS
  const FIELD_SETTINGS = Object.freeze({
    FORM_INPUT_TYPES: Object.freeze([
      FIELD_TYPES.TEXT,
      FIELD_TYPES.EMAIL,
      FIELD_TYPES.TEL,
      FIELD_TYPES.NUMBER,
      FIELD_TYPES.DATE,
      FIELD_TYPES.TIME,
      FIELD_TYPES.URL
    ]),
    CONTENT_INPUT_TYPES: Object.freeze([
      FIELD_TYPES.TEXT,
      FIELD_TYPES.EMAIL,
      FIELD_TYPES.TEL,
      FIELD_TYPES.NUMBER,
      FIELD_TYPES.DATE,
      FIELD_TYPES.TIME,
      FIELD_TYPES.URL,
      FIELD_TYPES.SEARCH,
      FIELD_TYPES.CHECKBOX,
      FIELD_TYPES.RADIO
    ]),
    CHECKABLE_INPUT_TYPES: Object.freeze([FIELD_TYPES.CHECKBOX, FIELD_TYPES.RADIO]),
    SEARCHABLE_INPUT_TYPES: Object.freeze([FIELD_TYPES.TEXT, FIELD_TYPES.SEARCH]),
    UNREADABLE_INPUT_TYPES: Object.freeze([FIELD_TYPES.PASSWORD, FIELD_TYPES.HIDDEN, FIELD_TYPES.FILE]),
    TRUE_FIELD_VALUES: Object.freeze(["true", "yes", "1", "on"]),
    FALSE_FIELD_VALUES: Object.freeze(["false", "no", "0", "off"]),
    DEFAULT_TEXTAREA_ROWS: 4
  });


  // BROWSER SETTINGS
  const BROWSER_SETTINGS = Object.freeze({
    CONTENT_SCRIPT_KEY: "__webFormFillerContentLoaded",
    SUPPORTED_WEBSITE_PROTOCOLS: Object.freeze(["http:", "https:"]),
    CONTENT_SCRIPT_FILES: Object.freeze([
      "js/core/constants.js",
      "extension/websiteFields.js",
      "extension/content.js"
    ]),
    APPLICATION_PAGE: "index.html",
    BLANK_PAGE_URL: "about:blank",
    HOST_PERMISSION_SUFFIX: "/*",
    CONFIG_FILE_ACCEPT: ".json,application/json"
  });


  // EVENTS
  const EVENTS = Object.freeze({
    VIEW_CONFIG: "navigation:view-config",
    CONFIG_OVERVIEW: "navigation:config-overview",
    CONFIGURATION_CHANGED: "configuration:changed",
    LOOKUP_CHANGED: "lookup:changed",
    FORM_CHANGED: "form:changed",
    FIELD_CHANGED: "field:changed",
    STATUS_CHANGED: "status:changed",
    STATUS_CLEAR: "status:clear",
    STATE_CHANGED: "state:changed",
    STATE_CHANGED_PREFIX: "state:changed:",
    STATE_CLEARED: "state:cleared"
  });


  // STATE EVENTS
  const STATE_EVENTS = Object.freeze({
    WORKFLOW_RUNNING_CHANGED: EVENTS.STATE_CHANGED_PREFIX + STATE_KEYS.WORKFLOW_RUNNING,
    TAB_ID_CHANGED: EVENTS.STATE_CHANGED_PREFIX + STATE_KEYS.TAB_ID,
    TARGET_TAB_CHANGED: EVENTS.STATE_CHANGED_PREFIX + STATE_KEYS.TARGET_TAB
  });


  // BROWSER MESSAGES
  const BROWSER_MESSAGES = Object.freeze({
    SOURCE_GET: "source:get",
    TARGET_GET: "target:get",
    TARGET_CONNECT: "target:connect",
    TARGET_DISCONNECT: "target:disconnect",
    WORKFLOW_EXECUTE: "workflow:execute",
    CONTENT_EXECUTE: "content:execute"
  });


  // BROWSER MESSAGE SETTINGS
  const BROWSER_MESSAGE_SETTINGS = Object.freeze({
    APPLICATION_TYPES: Object.freeze([
      BROWSER_MESSAGES.SOURCE_GET,
      BROWSER_MESSAGES.TARGET_GET,
      BROWSER_MESSAGES.TARGET_CONNECT,
      BROWSER_MESSAGES.TARGET_DISCONNECT,
      BROWSER_MESSAGES.WORKFLOW_EXECUTE
    ])
  });


  // STATUS TYPES
  const STATUS_TYPES = Object.freeze({
    INFO: "info",
    SUCCESS: "success",
    WARNING: "warning",
    ERROR: "error"
  });


  // STATUS SETTINGS
  const STATUS_SETTINGS = Object.freeze({
    ALLOWED: Object.freeze([STATUS_TYPES.INFO, STATUS_TYPES.SUCCESS, STATUS_TYPES.WARNING, STATUS_TYPES.ERROR]),
    DEFAULT: STATUS_TYPES.INFO
  });


  // LOOKUP KEYS
  const LOOKUP_KEYS = Object.freeze({
    NEXT: "ArrowDown",
    PREVIOUS: "ArrowUp",
    SELECT: "Enter",
    CLOSE: "Escape",
    LEAVE: "Tab"
  });


  // CSS CLASSES
  const CSS_CLASSES = Object.freeze({
    APP: "app",
    PANE: "pane",
    APP_HEADER: "header-centered",
    APP_MAIN: "split",
    CONFIG_DIALOG: "configuration-dialog",
    CONFIG_DIALOG_HEADER: "configuration-dialog-header",
    CONFIG_DIALOG_CONTENT: "configuration-dialog-content",
    NAVIGATION_BUTTON: "navigation-button",
    CONFIG_JSON: "configuration-json",
    BUTTON_ACTION_PANE: "pane pane-host--button-action",
    OVERVIEW_TABLE: "overview-table",
    OVERVIEW_FORM_TITLE: "overview-form-title",
    OVERVIEW_FIELD_TITLE: "overview-field-title",
    FIELD_MAPPING_PANE: "pane pane-host--field-mapping",
    FOOTER: "footer",
    FOOTER_ICONS: "footer-icons",
    FORM_SECTION_PANE: "pane pane-host--form-section",
    FORM_GRID: "form-grid",
    FORM_ROW: "form-row",
    FORM_LABEL: "form-label",
    FIELD_CONTAINER: "field-container",
    FORM_INPUT: "form-input",
    FORM_SELECT: "form-select",
    FORM_TEXTAREA: "form-textarea",
    FIELD_ERROR: "field-error",
    FIELD_DESCRIPTION: "field-description",
    LOOKUP_CONTAINER: "lookup-container",
    LOOKUP_OVERVIEW_PANE: "pane pane-host--lookup-overview",
    NAVIGATION_PANE: "navigation-pane",
    THEME_ICON: "theme-toggle-icon",
    THEME_TEXT: "theme-toggle-text",
    STATUS_PANE: "pane pane-host--status",
    STATUS_MESSAGE: "status-message",
    WORKFLOW_PANE: "pane pane-host--workflow",
    WORKFLOW_ACTIONS: "workflow-actions",
    WORKFLOW_BUTTON: "workflow-button",
    PANE_TITLE: "pane-title",
    FORM_BUTTON: "form-button",
    FILE_SELECTION: "file-selection",
    CONNECTION_STATUS: "connection-status",
    WEBSITE_SELECTION_PANE: "pane pane-host--website-selection",
    CHECKBOX_GROUP: "checkbox-group",
    REQUIRED_FIELD: "required",
    ACTIVE_LOOKUP: "active",
    LOOKUP_OPTION: "lookup-option",
    LOOKUP_SUGGESTIONS: "lookup-suggestions",
    PASSWORD_DIALOG: "password-dialog",
    PASSWORD_HELP: "password-help",
    PASSWORD_STATUS: "password-status",
    PASSWORD_ACTIONS: "password-actions",
    CONNECTED: "connected",
    DISCONNECTED: "disconnected",
    PRIMARY_BUTTON: "primary",
    SECONDARY_BUTTON: "secondary"
  });


  // COMBINED CLASSES
  const COMBINED_CLASSES = Object.freeze({
    THEME_BUTTON: "navigation-button theme-toggle",
    STARTUP_ERROR: CSS_CLASSES.STATUS_MESSAGE + " " + STATUS_TYPES.ERROR,
    STARTUP_LOADING: CSS_CLASSES.STATUS_MESSAGE + " " + STATUS_TYPES.INFO
  });


  // DOM IDS
  const DOM_IDS = Object.freeze({
    APP_MAIN: "root",
    PAGE_TITLE: "pageTitle",
    CONFIG_OVERVIEW_TITLE: "config-overview-title",
    CONFIG_VIEWER_TITLE: "config-viewer-title",
    CONFIG_INPUT: "config-input",
    LOOKUP_INPUT: "lookup-input",
    FORM_SELECT: "form-select",
    REMEMBER_CONFIG: "remember-config",
    CONNECTION_STATUS: "connection-status",
    PASSWORD_TITLE: "password-title",
    PASSWORD_HELP: "password-help",
    PASSWORD_STATUS: "password-status",
    FIELD_ID_PREFIX: "field-",
    FIELD_ROW_ID_PREFIX: "row-",
    FIELD_ERROR_ID_PREFIX: "error-",
    FIELD_DESCRIPTION_ID_PREFIX: "description-"
  });


  // DIALOG SETTINGS
  const DIALOG_SETTINGS = Object.freeze({
    JSON_INDENT: 4,
    PASSWORD_DESCRIPTION_IDS: DOM_IDS.PASSWORD_HELP + " " + DOM_IDS.PASSWORD_STATUS,
    PASSWORD_CURRENT_MODES: Object.freeze(["unlock", "change", "replace"]),
    PASSWORD_NEW_MODES: Object.freeze(["create", "change", "recover"])
  });


  // NAVIGATION TEXT
  const NAVIGATION_TEXT = Object.freeze({
    CONFIG_OVERVIEW_TITLE: "Config Overview",
    CONFIG_VIEWER_TITLE: "View Configuration",
    VIEW_CONFIG: "View Config",
    CONFIG_OVERVIEW: "Config Overview",
    HELP: "Help",
    APPLICATION_NAVIGATION: "Application navigation"
  });


  // BUTTON LABELS
  const BUTTON_LABELS = Object.freeze({
    CLOSE: "Close",
    LOAD_CONFIGURATION: "Load Configuration",
    SELECT_LOOKUP_FOLDER: "Select Lookup Folder",
    MANAGE_PASSWORD: "Manage Password",
    LOCK: "Lock",
    UNLOCK: "Unlock",
    CONNECT: "Connect",
    COPY_KEY: "Copy key",
    SAVE_KEY: "Save as TXT",
    KEY_SAVED: "I have saved my key",
    BACK: "Back",
    USE_RECOVERY_KEY: "Use recovery key",
    RESET_WITHOUT_KEY: "Reset without key",
    CANCEL: "Cancel",
    FORGOT_PASSWORD: "Forgot password?",
    REPLACE_RECOVERY_KEY: "Replace recovery key"
  });


  // OVERVIEW TEXT
  const OVERVIEW_TEXT = Object.freeze({
    BUTTON_ACTION_PANE_TITLE: "Button Actions",
    BUTTON_ACTION_COLUMN_HEADINGS: Object.freeze([
      "Step",
      "Action",
      "Settings"
    ]),
    EMPTY_BUTTON_ACTION_MESSAGE: "No workflow buttons configured.",
    EMPTY_SETTINGS: "—",
    FIELD_MAPPING_PANE_TITLE: "Field Mappings",
    GROUP_HEADING: "Group",
    DEFAULT_GROUP: "Ungrouped",
    FIELD_MAPPING_COLUMN_HEADINGS: Object.freeze([
      "Source Value",
      "Destination Selector"
    ]),
    EMPTY_FIELD_MAPPING_MESSAGE: "No field mappings configured.",
    LOOKUP_OVERVIEW_PANE_TITLE: "CSV Lookups",
    EMPTY_LOOKUP_MESSAGE: "No CSV lookups configured.",
    YES: "Yes",
    NO: "No"
  });


  // FOOTER
  const FOOTER = Object.freeze({
    LINKS: Object.freeze([
      Object.freeze({
        href: "mailto:nigel.galbraith@proton.me",
        label: "Email",
        icon: "images/icons/optimized/email.png"
      }),
      Object.freeze({
        href: "https://github.com/nigelgalbraith/",
        label: "GitHub",
        icon: "images/icons/optimized/github.png",
        external: true
      }),
      Object.freeze({
        href: "https://www.linkedin.com/in/nigel-galbraith/",
        label: "LinkedIn",
        icon: "images/icons/optimized/linkedin.png",
        external: true
      })
    ]),
    COPYRIGHT: (year) => `© ${year} Nigel Galbraith`
  });


  // STATUS MESSAGES
  const STATUS_MESSAGES = Object.freeze({
    READY: "Ready",
    APPLICATION_LOADING: "Loading application...",
    LOAD_CONFIGURATION: "Load a configuration file.",
    SELECT_FORM: "Select a form.",
    FORM_DISCONNECTED: "Form loaded. Website not connected.",
    FORM_LOADING: "Loading form...",
    CONFIGURATION_LOADED: "Configuration loaded.",
    TARGET_TAB_CLOSED: "The target website tab has been closed.",
    LOOKUP_LOADING: "Loading lookup data...",
    CONFIGURATION_LOCKED: "Configuration locked",
    NO_CONFIGURATION: "No configuration loaded",
    CONFIGURATION_NOT_REMEMBERED: "Configuration not remembered",
    CONFIGURATION_RESTORED: "Restored from encrypted storage",
    CONFIG_SAVED: "Saved to encrypted storage",
    LOOKUP_UPDATE_REQUIRED: "Select a lookup folder to update the saved configuration.",
    NOT_CONNECTED: "Not connected",
    WEBSITE_ACCESS_REQUIRED: "Website access required. Click Connect.",
    OPEN_CONFIGURED_PAGE: "Click Connect to open the configured page.",
    PASSWORD_UPDATED: "Password settings updated.",
    SESSION_CLEANUP_ERROR: "Session cleanup failed:",
    APPLICATION_FAILURE: (reason) => `Application initialisation failed: ${reason}`,
    FORM_SELECTED: (name) => `${name} selected`,
    CSV_FILE_COUNT: (count) => `${count} CSV file(s)`,
    CONNECTED_TO: (hostname) => `Connected to ${hostname}`,
    RESELECT_LOOKUP: (reason) => `${reason} Select the lookup folder again.`
  });


  // CONFIRMATION MESSAGES
  const CONFIRMATION_MESSAGES = Object.freeze({
    CONFIRMATION_REQUIRED: "Confirmation required.",
    DEFAULT_CONFIRM: "Continue with this action?",
    LOCK_CONFIRM: "Lock all Web Form Filler tabs? Unsaved form entries will be cleared.",
    CONFIRM: (label) => `Continue with ${label}?`
  });


  // WORKFLOW MESSAGES
  const WORKFLOW_MESSAGES = Object.freeze({
    CANCELLED: "Workflow cancelled.",
    CONNECT_FIRST: "Connect to the configured website first.",
    PROGRESS: (step, count) => `Step ${step} of ${count}`,
    COMPLETED: (label) => `${label} completed successfully.`
  });


  // FORM LABELS
  const FORM_LABELS = Object.freeze({
    DEFAULT_OPTION: "Select an option",
    NOT_SELECTED: "Not selected",
    CONFIGURATION_PANE_TITLE: "Configuration",
    WEBSITE_CONFIG: "Website Config",
    LOOKUP_FOLDER: "Lookup Folder",
    FORM: "Form",
    CONFIGURATION_LOCK: "Configuration Lock",
    MASTER_PASSWORD: "Master Password",
    CONNECTION: "Connection",
    REMEMBER_CONFIG: "Remember Config",
    SELECT_FORM: "Select a form",
    RECOVERY_KEY: "Recovery key",
    CURRENT_PASSWORD: "Current master password",
    NEW_PASSWORD: "New master password",
    CONFIRM_PASSWORD: "Confirm password",
    RESET_CONFIRMATION: "Type RESET"
  });


  // RECOVERY MESSAGES
  const RECOVERY_MESSAGES = Object.freeze({
    SAVE_TITLE: "Save your recovery key",
    SAVE_HELP: "This key is shown only once. Anyone with it can access your remembered data. Save it privately outside the extension folder. The TXT file is unencrypted.",
    VERIFY_COPIED_KEY: "Check the pasted key in a private location, then clear the clipboard.",
    KEY_COPIED: "Copied. Save the key privately, then clear the clipboard.",
    COPY_KEY_HELP: "Press Ctrl+C to copy the full key or use Save as TXT.",
    VERIFY_SAVED_KEY: "Check that the TXT file was saved before confirming.",
    KEY_DOWNLOAD_FAILED: "Could not start the download. Try Copy key."
  });


  // LOOKUP LABELS
  const LOOKUP_LABELS = Object.freeze({
    FIELD_ID: "Field ID",
    SOURCE_FILE: "Source File",
    SEARCH_FIELDS: "Search Fields",
    DISPLAY_FORMAT: "Display Format",
    POPULATE_FIELDS: "Populate Fields",
    MINIMUM_CHARACTERS: "Minimum Characters",
    MAXIMUM_RESULTS: "Maximum Results",
    CASE_SENSITIVE: "Case Sensitive",
    ALLOW_FREE_TEXT: "Allow Free Text",
    AUTO_SELECT: "Auto Select",
    IGNORE_LEADING_NUMBER: "Ignore Leading Number",
    PRESERVE_LEADING_NUMBER: "Preserve Leading Number"
  });


  // THEME
  const THEME = Object.freeze({
    LABEL: "Theme",
    LIGHT: "light",
    DARK: "dark",
    TOGGLE_SELECTOR: ".theme-toggle",
    ICON_SELECTOR: "." + CSS_CLASSES.THEME_ICON,
    TOGGLE_LABEL: "Toggle light/dark mode",
    LIGHT_ICON: "☀",
    DARK_ICON: "☾",
    SYSTEM_LIGHT_THEME_QUERY: "(prefers-color-scheme: light)"
  });


  // PARSING
  // Global patterns remain writable because replace updates lastIndex.
  const PARSING = Object.freeze({
    PLACEHOLDER: /\{([^{}]+)\}/g,
    SINGLE_FIELD: /^\{([^{}]+)\}$/,
    JSON_FILE: /\.json$/i,
    CSV_FILE: /\.csv$/i,
    BYTE_ORDER_MARK: /^\uFEFF/,
    TRAILING_SLASH: /\/+$/
  });


  // VALIDATION MESSAGES
  const VALIDATION_MESSAGES = Object.freeze({
    FIELD_REQUIRED: (label) => `${label} is required.`
  });


  // ERROR MESSAGES
  const ERROR_MESSAGES = Object.freeze({
    ABSOLUTE_PATHS_ARE_NOT_PERMITTED: (path) => `Absolute paths are not permitted: ${path}`,
    ACTION_FAILED: (detail) => `Action failed: ${detail}`,
    ATTRIBUTE_NOT_FOUND: (detail) => `Attribute not found: ${detail}`,
    A_MASTER_PASSWORD_ALREADY_EXISTS: "A master password already exists.",
    BROWSER_EXTENSION_IS_UNAVAILABLE: "Browser extension is unavailable.",
    CANNOT_REMEMBER_AN_UNSUPPORTED_WEBSITE: "Cannot remember an unsupported website.",
    CONFLICTING_MAPPINGS_FOR_SELECTOR: (detail) => `Conflicting mappings for selector: ${detail}`,
    CSV_COLUMN_NOT_FOUND: (column, source) => `CSV column '${column}' not found in ${source}.`,
    CSV_CONTAINS_AN_EMPTY_COLUMN_HEADING: "CSV contains an empty column heading.",
    CSV_CONTAINS_DUPLICATE_COLUMN_HEADINGS: "CSV contains duplicate column headings.",
    CSV_FILE_IS_EMPTY: "CSV file is empty.",
    DECRYPT_SETTINGS_FAILED: "Cannot decrypt these settings. Check your original files.",
    DESTINATION_FIELD_CHANGED: (detail) => `Destination field changed: ${detail}`,
    DROPDOWN_OPTION_DOES_NOT_SUPPORT_CLICKING: "Dropdown option does not support clicking.",
    DROPDOWN_SELECTION_VALUE_IS_MISSING: "Dropdown selection value is missing.",
    DUPLICATE_DESTINATION_FIELD: (selector) => `Duplicate destination field: ${selector}`,
    DUPLICATE_FIELD_ID: (detail) => `Duplicate field ID: ${detail}`,
    DUPLICATE_FORM_ID: (formId) => `Duplicate form ID: ${formId}`,
    DUPLICATE_LOOKUP_FILE: (path) => `Duplicate lookup file: ${path}`,
    ELEMENT_DOES_NOT_SUPPORT_CLICKING: (detail) => `Element does not support clicking: ${detail}`,
    ELEMENT_IS_DISABLED: (detail) => `Element is disabled: ${detail}`,
    ELEMENT_IS_NOT_A_SUPPORTED_DROPDOWN: (detail) => `Element is not a supported dropdown: ${detail}`,
    ELEMENT_IS_NOT_VISIBLE: (detail) => `Element is not visible: ${detail}`,
    ELEMENT_NOT_FOUND: (selector) => `Element not found: ${selector}`,
    ENTER_YOUR_MASTER_PASSWORD: "Enter your master password.",
    EXTENSION_OPERATION_FAILED: "Extension operation failed.",
    FAILED_TO_CONNECT_TO_THE_NEW_WEBSITE_TAB: "Failed to connect to the new website tab.",
    FAILED_TO_LOAD: (detail, reason) => `Failed to load ${detail}: ${reason}`,
    FAILED_TO_READ_CONFIGURATION: (reason) => `Failed to read configuration: ${reason}`,
    FAILED_TO_READ_LOOKUP_FILE: (path, reason) => `Failed to read lookup file ${path}: ${reason}`,
    FIELD_ALREADY_CONTAINS_DATA: (selector) => `Field already contains data: ${selector}`,
    FIELD_IS_DISABLED: (selector) => `Field is disabled: ${selector}`,
    FIELD_IS_NOT_VISIBLE: (selector) => `Field is not visible: ${selector}`,
    FIELD_IS_READ_ONLY: (selector) => `Field is read-only: ${selector}`,
    FIELD_NOT_FOUND: (fieldId) => `Field not found: ${fieldId}`,
    FIELD_VALUE_CHANGED_DURING_POPULATION: (detail) => `Field value changed during population: ${detail}`,
    FORM_CONFIGURATION_NOT_FOUND: (detail) => `Form configuration not found: ${detail}`,
    INCORRECT_MASTER_PASSWORD_OR_DAMAGED_SETTINGS: "Incorrect master password or damaged settings.",
    INVALID_ACTION_IN: (detail) => `Invalid action in ${detail}.`,
    INVALID_CHECKBOX_OR_RADIO_BUTTON_VALUE: "Invalid checkbox or radio button value.",
    INVALID_CONFIG: "Invalid website configuration.",
    INVALID_CSS_SELECTOR: (detail) => `Invalid CSS selector: ${detail}`,
    INVALID_CSV_COLUMN_COUNT_IN_RECORD: (record) => `Invalid CSV column count in record ${record}.`,
    INVALID_ENCRYPTION_KEY: "Invalid encryption key.",
    INVALID_EVENT_HANDLER: "eventBus.on: handler must be a function",
    INVALID_FIELD_DEFINITION_IN: (formId) => `Invalid field definition in ${formId}.`,
    INVALID_FIELD_LIST_IN: (formId) => `Invalid field list in ${formId}.`,
    INVALID_FIELD_MAPPING: "Invalid field mapping.",
    INVALID_FIELD_MAPPINGS_CONFIGURATION: "Invalid field mappings configuration.",
    INVALID_FORM_DEFINITION: "Invalid form definition.",
    INVALID_LOCAL_FILE_PATH: (path) => `Invalid local file path: ${path}`,
    INVALID_MAPPINGS_IN: (formId) => `Invalid mappings in ${formId}.`,
    INVALID_MAPPING_GROUP: "Invalid mapping group.",
    INVALID_MAXIMUM_RESULTS_FOR: (fieldId) => `Invalid maximum results for ${fieldId}.`,
    INVALID_MINIMUM_CHARACTERS_FOR: (fieldId) => `Invalid minimum characters for ${fieldId}.`,
    INVALID_OR_EMPTY_LOOKUP_FILE: (path) => `Invalid or empty lookup file: ${path}`,
    INVALID_POPULATION_GROUP: "Invalid population group.",
    INVALID_RECOVERY_KEY_OR_DAMAGED_SETTINGS: "Invalid recovery key or damaged settings.",
    INVALID_SAVED_CONFIGURATION: "Invalid saved configuration.",
    INVALID_SAVED_LOOKUP: "Invalid saved lookup.",
    INVALID_TARGET_FOR_MAPPING: (detail) => `Invalid target for mapping: ${detail}`,
    INVALID_TARGET_SELECTOR_IN: (formId) => `Invalid target selector in ${formId}.`,
    INVALID_TIMEOUT_FOR_ACTION: (action) => `Invalid timeout for action: ${action}`,
    INVALID_WEBSITE_URL: "Invalid website URL.",
    INVALID_WORKFLOW_BUTTON: "Invalid workflow button.",
    INVALID_WORKFLOW_STEP: "Invalid workflow step.",
    INVALID_WORKFLOW_TIMEOUT: "Invalid workflow timeout.",
    LOCAL_FILE_PATH_IS_MISSING: "Local file path is missing.",
    LOOKUP_DESTINATION_NOT_FOUND: (fieldId) => `Lookup destination not found: ${fieldId}`,
    LOOKUP_FILE_NOT_FOUND: (detail) => `Lookup file not found: ${detail}`,
    MAPPING_VALUE_IS_MISSING: "Mapping value is missing.",
    MAPPING_VALUE_MUST_BE_A_STRING: "Mapping value must be a string.",
    MASTER_PASSWORD_SETUP_IS_REQUIRED: "Master password setup is required.",
    MISSING_APPLICATION_ROOT: "Missing application root.",
    MISSING_PAGE_INITIALISER: (name) => `Missing page initialiser: ${name}`,
    MISSING_APP_ROOT: "Missing #app root",
    MISSING_BUTTON_LABEL_IN: (formId) => `Missing button label in ${formId}.`,
    MISSING_CSS_SELECTOR: "Missing CSS selector.",
    MISSING_DISPLAY_FORMAT_FOR: (fieldId) => `Missing display format for ${fieldId}.`,
    MISSING_DROPDOWN_OPTIONS_FOR: (detail) => `Missing dropdown options for ${detail}.`,
    MISSING_DROPDOWN_OPTION_SELECTOR: "Missing dropdown option selector.",
    MISSING_EVENT_NAME: "eventBus: missing eventName",
    MISSING_LOOKUP_FILES: (detail) => `Missing lookup files: ${detail}`,
    MISSING_LOOKUP_SOURCE_FOR: (fieldId) => `Missing lookup source for ${fieldId}.`,
    MISSING_MAPPING_TARGETS_IN: (formId) => `Missing mapping targets in ${formId}.`,
    MISSING_MAPPING_VALUE_IN: (formId) => `Missing mapping value in ${formId}.`,
    MISSING_NAVIGATION_URL: "Missing navigation URL.",
    MISSING_POPULATION_MAPPINGS_FOR: (fieldId) => `Missing population mappings for ${fieldId}.`,
    MISSING_SEARCH_FIELDS_FOR: (fieldId) => `Missing search fields for ${fieldId}.`,
    MISSING_SELECTED_VALUE_SELECTOR: "Missing selected value selector.",
    MISSING_SELECTOR_FOR_ACTION: (action) => `Missing selector for action: ${action}`,
    MISSING_TARGETS_FOR_MAPPING: (detail) => `Missing targets for mapping: ${detail}`,
    MULTIPLE_DROPDOWN_OPTIONS_MATCH: (value) => `Multiple dropdown options match: ${value}`,
    MULTIPLE_DROPDOWN_OPTIONS_MATCH_THE_REQUESTED_VALUE: "Multiple dropdown options match the requested value.",
    MULTIPLE_ELEMENTS_FOUND: (selector) => `Multiple elements found: ${selector}`,
    MULTIPLE_SELECTED_VALUE_ELEMENTS_FOUND: "Multiple selected value elements found.",
    NAVIGATION_OUTSIDE_THE_CONFIGURED_WEBSITE_IS_NOT_PERMITTED: "Navigation outside the configured website is not permitted.",
    NAVIGATION_URL_IS_MISSING: "Navigation URL is missing.",
    NO_BUTTONS_CONFIGURED_FOR: (formId) => `No buttons configured for ${formId}.`,
    NO_CONFIGURATION_FILE_SELECTED: "No configuration file selected.",
    NO_FIELDS_AVAILABLE_TO_POPULATE: "No fields available to populate.",
    NO_FIELDS_POPULATED: (detail) => `No fields populated.\n${detail}`,
    NO_FORMS_CONFIGURED: "No forms configured.",
    NO_LOOKUP_RECORDS_FOUND_IN: (detail) => `No lookup records found in ${detail}.`,
    NO_MAPPINGS_FOUND_FOR_GROUP: (detail) => `No mappings found for group: ${detail}`,
    NO_POPULATION_INSTRUCTIONS_SUPPLIED: "No population instructions supplied.",
    NO_RECOVERY_KEY_HAS_BEEN_SET_UP: "No recovery key has been set up.",
    NO_RESPONSE_RECEIVED_FOR_ACTION: (detail) => `No response received for action: ${detail}`,
    NO_RESPONSE_RECEIVED_FROM_THE_EXTENSION: "No response received from the extension.",
    NO_RESPONSE_RECEIVED_FROM_THE_TARGET_WEBSITE: "No response received from the target website.",
    NO_SECTIONS_CONFIGURED_FOR: (formId) => `No sections configured for ${formId}.`,
    NO_STEPS_CONFIGURED_FOR: (detail) => `No steps configured for ${detail}.`,
    NO_TARGET_WEBSITE_CONNECTED: "No target website connected.",
    NO_VALID_WEBSITE_CONFIGURATION_LOADED: "No valid website configuration loaded.",
    NO_WEBSITE_CONFIGURATION_LOADED: "No website configuration loaded.",
    NO_WEBSITE_IS_CURRENTLY_CONNECTED: "No website is currently connected.",
    NO_WORKFLOW_STEPS_CONFIGURED_FOR: (detail) => `No workflow steps configured for ${detail}.`,
    PASSWORDS_DO_NOT_MATCH: "Passwords do not match.",
    PASSWORD_TOO_SHORT: () => `Use at least ${PASSWORD.MIN_LENGTH} characters for your master password.`,
    PATH_OUTSIDE_THE_SELECTED_FOLDER: (path) => `Path outside the selected folder: ${path}`,
    PLEASE_CORRECT_THE_HIGHLIGHTED_FIELDS: "Please correct the highlighted fields.",
    PLEASE_SELECT_A_JSON_CONFIGURATION_FILE: "Please select a JSON configuration file.",
    PLEASE_SELECT_A_VALUE_FROM_THE_SUGGESTIONS: "Please select a value from the suggestions.",
    POPULATION_INTERRUPTED: (count, reason) => `${count} fields confirmed before interruption. ${reason}`,
    READING_THIS_FIELD_TYPE_IS_UNSUPPORTED: "Reading this field type is unsupported.",
    REMEMBERED_SETTINGS_ARE_LOCKED: "Remembered settings are locked.",
    REQUESTED_DROPDOWN_OPTION_WAS_NOT_FOUND: "Requested dropdown option was not found.",
    REQUESTED_DROPDOWN_OPTION_WAS_NOT_FOUND_PREFIX: (value) => `Requested dropdown option was not found: ${value}`,
    SELECTION_VALUE_IS_MISSING: "Selection value is missing.",
    STORAGE_NAME_IS_MISSING_FOR_READ_ACTION: "Storage name is missing for read action.",
    THE_CONFIGURATION_BELONGS_TO_A_DIFFERENT_WEBSITE: "The configuration belongs to a different website.",
    THE_TAB_NO_LONGER_MATCHES_THE_AUTHORISED_PAGE: "The tab no longer matches the authorised page.",
    THE_TARGET_PAGE_HAS_CHANGED: "The target page has changed.",
    THE_TARGET_WEBSITE_DOES_NOT_MATCH_THE_CONFIGURATION: "The target website does not match the configuration.",
    TIMEOUT_WAITING_FOR_ELEMENT: (selector) => `Timeout waiting for element: ${selector}`,
    TYPE_RESET_TO_CONFIRM: "Type RESET to confirm.",
    UNABLE_TO_COMPLETE_OPERATION: "Unable to complete the operation.",
    UNABLE_TO_UPDATE_FIELD_PROPERTY: (detail) => `Unable to update field property: ${detail}`,
    UNABLE_TO_VERIFY_SELECTED_DROPDOWN_VALUE: (value) => `Unable to verify selected dropdown value: ${value}`,
    UNAUTHORISED_APPLICATION_PAGE: "Unauthorised application page.",
    UNCLOSED_QUOTATION_MARK_IN_CSV_FILE: "Unclosed quotation mark in CSV file.",
    UNKNOWN_FIELD_REFERENCE: (fieldId) => `Unknown field reference: ${fieldId}`,
    UNSUPPORTED_BROWSER_ACTION: "Unsupported browser action.",
    UNSUPPORTED_CONTENT_ACTION: (detail) => `Unsupported content action: ${detail}`,
    UNSUPPORTED_FIELD_TYPE: (detail) => `Unsupported field type: ${detail}`,
    UNSUPPORTED_LOOKUP_FILE_TYPE: (path) => `Unsupported lookup file type: ${path}`,
    UNSUPPORTED_WEBSITE_PROTOCOL: "Unsupported website protocol.",
    UNSUPPORTED_WORKFLOW_ACTION: (action) => `Unsupported workflow action: ${action}`,
    WEBSITE_ACCESS_PERMISSION_HAS_NOT_BEEN_GRANTED: "Website access permission has not been granted.",
    WEBSITE_DID_NOT_RETAIN_THE_POPULATED_VALUE: (detail) => `Website did not retain the populated value: ${detail}`,
    WEBSITE_REJECTED_OR_MODIFIED_THE_VALUE: (selector) => `Website rejected or modified the value: ${selector}`,
    WEBSITE_TAB_WAS_CLOSED: "Website tab was closed.",
    WEBSITE_TOOK_TOO_LONG_TO_LOAD: "Website took too long to load.",
    WEBSITE_URL_IS_MISSING: "Website URL is missing.",
    WORKFLOW_TARGET_MISMATCH: "Workflow target mismatch."
  });


  // BUILDER SETTINGS
  const BUILDER_SETTINGS = Object.freeze({
    PAGE_PARAM: APPLICATION.PAGE_PARAM,
    PAGE_NAME: "builder",
    TAB_ID: "builder-website-tab",
    TEXTAREA_ROWS: 3,
    JSON_MIME_TYPE: "application/json",
    URL_REVOKE_DELAY: 60000,
    GROUP_TYPES: Object.freeze({
      TAB: "tab",
      FORM: "form",
      STANDALONE: "standalone"
    }),
    EXPANDED: Object.freeze({
      TAB: true,
      FORM: true,
      STANDALONE: false
    }),
    FIELD_DEFAULTS: Object.freeze({
      required: false,
      constant: false,
      visible: true,
      checked: false
    }),
    DEFAULT_KEYS: Object.freeze({
      [FIELD_TYPES.CHECKBOX]: "default",
      [FIELD_TYPES.CONSTANT]: "value",
      [FIELD_TYPES.DROPDOWN]: "default",
      [FIELD_TYPES.RADIO]: "default"
    }),
    DEFAULT_KEY: "default",
    DETECTION_FILES: Object.freeze([
      "js/core/constants.js",
      "extension/websiteFields.js",
      "extension/fieldDetector.js"
    ]),
    FIELD_TYPES: Object.freeze([
      ...FIELD_SETTINGS.FORM_INPUT_TYPES,
      FIELD_TYPES.TEXTAREA,
      FIELD_TYPES.CHECKBOX,
      FIELD_TYPES.DROPDOWN,
      FIELD_TYPES.CONSTANT,
      FIELD_TYPES.LOOKUP
    ])
  });


  // BUILDER NAVIGATION AND ACTIONS
  const BUILDER_ACTIONS = Object.freeze({
    FORM_FILLER: "Form Filler",
    CONFIG_BUILDER: "Config Builder",
    REFRESH: "Refresh Tabs",
    DETECT: "Detect Fields",
    SELECT_RECOMMENDED: "Select Recommended",
    DESELECT_ALL: "Deselect All",
    EDIT: "Edit",
    NEW_FIELD: "New Form Filler field",
    EXPAND_ALL: "Expand all",
    COLLAPSE_ALL: "Collapse all",
    SAVE_MAPPING: "Save Mapping",
    PREVIEW: "Preview JSON",
    EXPORT: "Export JSON",
    CLEAR: "Clear",
    FILL: "Fill Form"
  });


  // BUILDER LABELS
  const BUILDER_LABELS = Object.freeze({
    TITLE: "Configuration Builder",
    SELECT_WEBSITE: "Select Website",
    WEBSITE_TAB: "Website Tab",
    SELECT_TAB: "Select a website tab",
    DETECTED_FIELDS: "Detected Fields",
    CONFIGURATION: "Configuration",
    NEEDS_REVIEW: "Needs review",
    TAB: "Tab",
    FORM: "Form",
    OUTSIDE_FORMS: "IDs outside forms",
    UNNAMED_TAB: (index) => "Tab " + index,
    UNNAMED_FORM: (index) => "Form " + index,
    TAB_COUNT: (count) => count + (count === 1 ? " tab" : " tabs"),
    FORM_COUNT: (count) => count + (count === 1 ? " form" : " forms"),
    ID_COUNT: (count) => count + (count === 1 ? " ID" : " IDs"),
    NO_DEFAULT: "No default",
    EDIT_OPTIONS: "Edit to add options",
    DEFAULT_FOR: (name) => "Default for " + name,
    FIELD_FOR: (name) => "Form Filler field for " + name,
    REQUIRED_FOR: (name) => "Required for " + name,
    CONSTANT_FOR: (name) => "Use a constant for " + name,
    VISIBLE_FOR: (name) => "Show " + name + " in Form Filler",
    GENERATED_MAPPING: "Generated mapping",
    READ_ONLY: "Read-only",
    GENERATED_JSON: "Generated JSON",
    DETECTION_COLUMNS: Object.freeze([
      "Include",
      "Website ID",
      "Type",
      "Form Filler field",
      "Default",
      "Required",
      "Constant",
      "Visible",
      "Edit"
    ]),
    MAPPING_COLUMNS: Object.freeze([
      "Form Filler field",
      "Website ID",
      "Website form",
      "Tab"
    ]),
    CHOOSE_TYPE: "Choose type",
    COLUMNS: Object.freeze([
      "Include",
      "Field",
      "Type",
      "Selector",
      "Mapping"
    ]),
    UNNAMED_FIELD: (index) => "Field " + index,
    INCLUDE_FIELD: (name) => "Include " + name,
    EDIT_FIELD: (name) => "Edit mapping for " + name
  });


  // MAPPING EDITOR
  const MAPPING_LABELS = Object.freeze({
    TITLE: "Edit Mapping",
    ADVANCED: "Advanced field settings",
    SHARED_FIELD: "Form Filler field",
    CONSTANT: "Constant",
    VISIBLE: "Visible in Form Filler",
    DETECTED_OPTIONS: "Detected dropdown options",
    ACCESSIBLE_TITLE: "Edit mapping",
    FORM_NAME: "Form name",
    LABEL: "Field label",
    ID: "Field ID",
    TYPE: "Field type",
    REQUIRED: "Required",
    CHECKED: "Checked by default",
    VALUE: "Fixed value",
    HIDDEN: "Hide fixed value on the form",
    OPTIONS: "Options — one value or value=label per line",
    DEFAULT: "Default value (optional)",
    SOURCE: "CSV filename",
    SEARCH: "Search columns, separated by commas",
    DISPLAY: "Display format, e.g. {Street}, {City}",
    POPULATE: "CSV mappings — one Column=field_id per line",
    GROUP: "Mapping group (optional)",
    TARGETS: "CSS selectors — one per line",
    INCLUDED: "Include in configuration"
  });


  // BUILDER MESSAGES
  const BUILDER_MESSAGES = Object.freeze({
    LOADING: "Loading tabs…",
    SELECTED_IDS: (count, total) => count + " of " + total + (total === 1 ? " ID selected" : " IDs selected"),
    MAPPING_SUMMARY: (fields, targets) =>
      fields + (fields === 1 ? " Form Filler field populates " : " Form Filler fields populate ") +
      targets + (targets === 1 ? " website field" : " website fields"),
    EMPTY_MAPPING: "Select website fields to see the generated mapping.",
    CONFIRM_TAB_SCAN: "Scan all available tabs? Switching tabs may discard unsaved edits. Cancel scans only fields already loaded.",
    NO_TABS: "Open a website, then click Refresh Tabs.",
    REFRESH: "Click Refresh Tabs.",
    DETECTING: "Detecting fields…",
    NO_FIELDS: "No supported fields found on this page.",
    DETECTED: (count) => "Fields detected: " + count,
    SELECTED: (count, total) => count + " of " + total + " fields selected.",
    REPLACE_DRAFT: "Replace your current draft and discard your edits?",
    KEPT_DRAFT: (url) => "Kept the existing draft for " + url,
    SOURCE: (url) => "Configuration for " + url + " — JSON exports are unencrypted.",
    PREVIEW: "Review the URL and any fixed values before exporting.",
    DOWNLOAD: "Download requested. Keep the unencrypted JSON file private."
  });


  // BUILDER ERRORS
  const BUILDER_ERRORS = Object.freeze({
    INCOMPATIBLE_FIELD: (name) => "The selected field type is incompatible with " + name + ".",
    CONFLICTING_DEFAULTS: (name) => "Choose one default for the shared field " + name + ".",
    INVALID_OPTION: (name) => "Choose an available option for " + name + ".",
    MISSING_CONSTANT: (name) => "Enter a fixed value for " + name + ".",
    DETECTION: "Unable to detect fields on this page.",
    TAB_SELECTION_FAILED: (name) => "Could not select tab " + name,
    TAB_LIST_CHANGED: "The tab list changed during detection.",
    INVALID_OPTIONS: "Enter unique dropdown values with non-empty labels.",
    MISSING_OPTIONS: "Enter at least one dropdown option.",
    INVALID_DEFAULT: "The default must match a dropdown value.",
    INVALID_SOURCE: "Enter a relative CSV filename such as addresses/Streets.csv.",
    INVALID_MAPPING: (line) => "Use a unique CSV column and a valid field ID in " + line,
    MISSING_LOOKUP: "Enter search columns, a display format and at least one CSV mapping.",
    EXCLUDED_FIELD: (id, label) => "Include field " + id + " or edit the lookup for " + label + ".",
    INVALID_FIELD: "Enter a form name, label, type and field ID without braces or equals signs.",
    DUPLICATE_ID: "Field ID already exists.",
    MISSING_SELECTOR: "Enter at least one CSS selector.",
    DUPLICATE_SELECTOR: (selector) => "Duplicate selector " + selector
  });


  // DOCUMENTATION SETTINGS
  const HELP_SETTINGS = Object.freeze({
    USER_PAGE: "help",
    CONFIG_PAGE: "config-help",
    USER_FILE: "USER_GUIDE.md",
    CONFIG_FILE: "CONFIGURATION.md"
  });


  // DOCUMENTATION LABELS
  const HELP_LABELS = Object.freeze({
    USER_GUIDE: "User Guide",
    CONFIG_GUIDE: "Configuration Guide",
    NAVIGATION: "Documentation navigation",
    CONTENTS: "Table of contents",
    BACK_TO_TOP: "Back to top"
  });


  // DOCUMENTATION MESSAGES
  const HELP_MESSAGES = Object.freeze({
    LOADING: "Loading documentation…",
    LOAD_FAILED: (file) => `Unable to load ${file}. Check that it is included in the extension.`,
    EMPTY_FILE: (file) => `The documentation file ${file} is empty.`,
    UNKNOWN_GUIDE: "The requested guide is unavailable."
  });


  // NAVIGATION PAGES
  const NAVIGATION_PAGES = Object.freeze({
    FORM: "",
    BUILDER: BUILDER_SETTINGS.PAGE_NAME,
    USER_GUIDE: HELP_SETTINGS.USER_PAGE,
    CONFIG_GUIDE: HELP_SETTINGS.CONFIG_PAGE
  });


  // PAGE REGISTRY
  const PAGE_REGISTRY = Object.freeze({
    [NAVIGATION_PAGES.FORM]: Object.freeze({
      load: () => import("../pages/formPage.js"),
      initialise: "initFormPage"
    }),
    [NAVIGATION_PAGES.BUILDER]: Object.freeze({
      load: () => import("../pages/configBuilderPage.js"),
      initialise: "initConfigBuilderPage"
    }),
    [NAVIGATION_PAGES.USER_GUIDE]: Object.freeze({
      load: () => import("../pages/helpPage.js"),
      initialise: "initHelpPage"
    }),
    [NAVIGATION_PAGES.CONFIG_GUIDE]: Object.freeze({
      load: () => import("../pages/helpPage.js"),
      initialise: "initHelpPage"
    })
  });


  // NAVIGATION MENU
  const NAVIGATION_MENU = Object.freeze({
    ID: "navigation-menu",
    CLASS: "navigation-menu",
    TOGGLE_CLASS: "navigation-toggle",
    LABEL: "Menu",
    OPEN_LABEL: "Open navigation menu",
    CLOSE_LABEL: "Close navigation menu",
    MOBILE_QUERY: "(max-width: 600px)"
  });


  // NAVIGATION ITEMS
  const NAVIGATION_ITEMS = Object.freeze([
    {
      label: NAVIGATION_TEXT.VIEW_CONFIG,
      pages: [NAVIGATION_PAGES.FORM],
      event: EVENTS.VIEW_CONFIG,
      requiresConfig: true
    },
    {
      label: NAVIGATION_TEXT.CONFIG_OVERVIEW,
      pages: [NAVIGATION_PAGES.FORM],
      event: EVENTS.CONFIG_OVERVIEW,
      requiresConfig: true
    },
    {
      label: BUILDER_ACTIONS.CONFIG_BUILDER,
      pages: [NAVIGATION_PAGES.FORM],
      target: NAVIGATION_PAGES.BUILDER
    },
    {
      label: BUILDER_ACTIONS.FORM_FILLER,
      pages: [NAVIGATION_PAGES.BUILDER],
      target: NAVIGATION_PAGES.FORM
    },
    {
      label: NAVIGATION_TEXT.HELP,
      pages: [NAVIGATION_PAGES.FORM, NAVIGATION_PAGES.BUILDER],
      target: NAVIGATION_PAGES.USER_GUIDE,
      newTab: true
    },
    {
      label: HELP_LABELS.USER_GUIDE,
      pages: [NAVIGATION_PAGES.USER_GUIDE, NAVIGATION_PAGES.CONFIG_GUIDE],
      target: NAVIGATION_PAGES.USER_GUIDE
    },
    {
      label: HELP_LABELS.CONFIG_GUIDE,
      pages: [NAVIGATION_PAGES.USER_GUIDE, NAVIGATION_PAGES.CONFIG_GUIDE],
      target: NAVIGATION_PAGES.CONFIG_GUIDE
    }
  ].map(item => Object.freeze({
    ...item,
    pages: Object.freeze(item.pages)
  })));

  // PUBLISH
  Object.defineProperty(globalThis, "WebFormFillerConstants", {
    value: Object.freeze({
      APPLICATION,
      LOOKUPS,
      WORKFLOW_ACTIONS,
      TIMEOUTS,
      WORKFLOWS,
      CONFIG_DEFAULTS,
      STATE_KEYS,
      FORM_STATE,
      STORAGE,
      ENCRYPTION,
      PASSWORD,
      RECOVERY,
      PASSWORD_MESSAGES,
      FIELD_TYPES,
      FIELD_SETTINGS,
      BROWSER_SETTINGS,
      EVENTS,
      STATE_EVENTS,
      BROWSER_MESSAGES,
      BROWSER_MESSAGE_SETTINGS,
      STATUS_TYPES,
      STATUS_SETTINGS,
      LOOKUP_KEYS,
      CSS_CLASSES,
      COMBINED_CLASSES,
      DOM_IDS,
      DIALOG_SETTINGS,
      NAVIGATION_TEXT,
      BUTTON_LABELS,
      OVERVIEW_TEXT,
      FOOTER,
      STATUS_MESSAGES,
      CONFIRMATION_MESSAGES,
      WORKFLOW_MESSAGES,
      FORM_LABELS,
      RECOVERY_MESSAGES,
      LOOKUP_LABELS,
      THEME,
      PARSING,
      VALIDATION_MESSAGES,
      ERROR_MESSAGES,
      DETECTION_SETTINGS,
      BUILDER_SETTINGS,
      BUILDER_ACTIONS,
      BUILDER_LABELS,
      MAPPING_LABELS,
      BUILDER_MESSAGES,
      BUILDER_ERRORS,
      HELP_SETTINGS,
      HELP_LABELS,
      HELP_MESSAGES,
      NAVIGATION_PAGES,
      PAGE_REGISTRY,
      NAVIGATION_MENU,
      NAVIGATION_ITEMS
    })
  });
})();
