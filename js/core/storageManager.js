// IMPORTS
import "./constants.js";
import {
  encode,
  decode,
  random,
  importKey,
  encrypt,
  decrypt,
  derive
} from "./encryptionManager.js";
import {
  getConfigurationName,
  getLookupFile,
  getLookupSettings,
  getWebsiteConfig
} from "./configManager.js";

// CONSTANTS
const {
  BROWSER_SETTINGS,
  ENCRYPTION,
  ERROR_MESSAGES,
  FIELD_TYPES,
  PARSING,
  PASSWORD,
  STORAGE
} = globalThis.WebFormFillerConstants;

// STATE
const { local, session } = browser.storage;


// STORAGE LOCK
/** Prevents conflicting storage operations across application tabs */
function exclusive(action) {
  return navigator.locks.request(STORAGE.HEADER, action);
}


// MASTER PASSWORD
/** Validates master password requirements */
function validatePassword(password) {
  if (
    typeof password !== "string" ||
    !password.trim() ||
    password.length < PASSWORD.MIN_LENGTH
  ) {
    throw new Error(ERROR_MESSAGES.PASSWORD_TOO_SHORT());
  }
}


/** Retrieves the encrypted storage header */
async function readHeader() {
  return (await local.get(STORAGE.HEADER))[STORAGE.HEADER];
}


/** Retrieves the encryption key from browser session memory */
async function getKey() {
  const raw = (await session.get(STORAGE.SESSION_KEY))[STORAGE.SESSION_KEY];
  if (!raw) {
    throw new Error(ERROR_MESSAGES.REMEMBERED_SETTINGS_ARE_LOCKED);
  }
  return importKey(decode(raw));
}


/** Checks whether a master password has been configured */
export async function hasMasterPassword() {
  return (await readHeader()) !== undefined;
}


/** Checks whether remembered settings are unlocked */
export async function isStorageUnlocked() {
  return Boolean((await session.get(STORAGE.SESSION_KEY))[STORAGE.SESSION_KEY]);
}


/** Verifies the master password and retrieves the data encryption key */
async function authenticate(header, password) {
  if (!header) {
    throw new Error(ERROR_MESSAGES.MASTER_PASSWORD_SETUP_IS_REQUIRED);
  }
  if (typeof password !== "string" || !password) {
    throw new Error(ERROR_MESSAGES.ENTER_YOUR_MASTER_PASSWORD);
  }
  const bytes = await derive(password, decode(header.salt));
  try {
    const key = await importKey(bytes);
    if (header.version === STORAGE.HEADER_VERSION) {
      return await decrypt(key, STORAGE.PASSWORD_LABEL, header.password);
    }
    if (
      header.version === undefined &&
      await decrypt(key, STORAGE.HEADER, header.check) === true
    ) {
      return encode(bytes);
    }
    throw new Error();
  } catch {
    throw new Error(ERROR_MESSAGES.INCORRECT_MASTER_PASSWORD_OR_DAMAGED_SETTINGS);
  } finally {
    bytes.fill(0);
  }
}


/** Protects the data encryption key using the password and recovery key */
async function writeHeader(raw, password, recovery = null) {
  validatePassword(password);
  await importKey(decode(raw));
  const salt = random(ENCRYPTION.PASSWORD_SALT_BYTES);
  const bytes = await derive(password, salt);
  let recoveryKey = null;
  try {
    const wrapped = await encrypt(
      await importKey(bytes),
      STORAGE.PASSWORD_LABEL,
      raw
    );
    if (!recovery) {
      const secret = random(ENCRYPTION.KEY_BYTES);
      recovery = await encrypt(
        await importKey(secret),
        STORAGE.RECOVERY_LABEL,
        raw
      );
      recoveryKey = encode(secret);
      secret.fill(0);
    }
    await local.set({
      [STORAGE.HEADER]: {
        version: STORAGE.HEADER_VERSION,
        salt: encode(salt),
        password: wrapped,
        recovery
      }
    });
    return recoveryKey;
  } finally {
    bytes.fill(0);
  }
}


/** Creates or verifies the master password and unlocks storage */
export function unlockStorage(password, create = false) {
  return exclusive(async () => {
    const header = await readHeader();
    if (create && header !== undefined) {
      throw new Error(ERROR_MESSAGES.A_MASTER_PASSWORD_ALREADY_EXISTS);
    }
    const raw = create
      ? encode(random(ENCRYPTION.KEY_BYTES))
      : await authenticate(header, password);
    const recoveryKey = create || header.version !== STORAGE.HEADER_VERSION
      ? await writeHeader(raw, password)
      : null;
    await session.set({
      [STORAGE.SESSION_KEY]: raw
    });
    return recoveryKey;
  });
}


/** Removes the encryption key from browser session memory */
export function lockStorage() {
  return exclusive(() => session.remove(STORAGE.SESSION_KEY));
}


/** Changes the master password while retaining remembered settings */
export function changeMasterPassword(currentPassword, newPassword) {
  return exclusive(async () => {
    await getKey();
    const header = await readHeader();
    const raw = await authenticate(header, currentPassword);
    return writeHeader(raw, newPassword, header.recovery);
  });
}


// RECOVERY
/** Generates a replacement recovery key using the current password */
export function replaceRecoveryKey(password) {
  return exclusive(async () => {
    await getKey();
    const raw = await authenticate(
      await readHeader(),
      password
    );
    return writeHeader(raw, password);
  });
}


/** Recovers encrypted settings and creates a new master password */
export function recoverStorage(recoveryKey, newPassword) {
  return exclusive(async () => {
    validatePassword(newPassword);
    const header = await readHeader();
    if (!header?.recovery) {
      throw new Error(ERROR_MESSAGES.NO_RECOVERY_KEY_HAS_BEEN_SET_UP);
    }
    let raw;
    try {
      const key = await importKey(decode(recoveryKey.trim()));
      raw = await decrypt(key, STORAGE.RECOVERY_LABEL, header.recovery);
    } catch {
      throw new Error(ERROR_MESSAGES.INVALID_RECOVERY_KEY_OR_DAMAGED_SETTINGS);
    }
    const replacement = await writeHeader(raw, newPassword);
    await session.set({
      [STORAGE.SESSION_KEY]: raw
    });
    return replacement;
  });
}


/** Removes remembered configurations and password settings after confirmation */
export function resetStorage(confirmation) {
  return exclusive(async () => {
    if (confirmation !== PASSWORD.RESET_CONFIRMATION) {
      throw new Error(ERROR_MESSAGES.TYPE_RESET_TO_CONFIRM);
    }
    const keys = Object.keys(
      await local.get(null)
    ).filter(key => key.startsWith(STORAGE.WEBSITE_KEY_PREFIX));
    await session.remove(STORAGE.SESSION_KEY);
    await local.remove([...keys, STORAGE.HEADER]);
  });
}


// STORAGE
/** Generates a separate storage key for each website origin */
function websiteKey(url) {
  const website = new URL(url);
  if (!BROWSER_SETTINGS.SUPPORTED_WEBSITE_PROTOCOLS.includes(website.protocol)) {
    throw new Error(ERROR_MESSAGES.CANNOT_REMEMBER_AN_UNSUPPORTED_WEBSITE);
  }
  return STORAGE.WEBSITE_KEY_PREFIX + website.origin;
}


/** Collects only CSV files referenced by the loaded configuration */
function getConfiguredFiles(config) {
  const files = new Set();
  for (const form of config.forms) {
    for (const section of form.sections) {
      for (const field of section.fields) {
        if (field.type !== FIELD_TYPES.LOOKUP) continue;
        files.add(getLookupFile(getLookupSettings(field).source));
      }
    }
  }
  return Array.from(files);
}


/** Encrypts and saves the current website configuration and lookups */
export function saveWebsiteSettings(url, includeLookups = false) {
  return exclusive(async () => {
    const key = websiteKey(url);
    const config = getWebsiteConfig();
    if (websiteKey(config.url) !== key) {
      throw new Error(ERROR_MESSAGES.THE_CONFIGURATION_BELONGS_TO_A_DIFFERENT_WEBSITE);
    }
    const name = getConfigurationName();
    const files = includeLookups
      ? getConfiguredFiles(config)
      : [];
    const secret = await getKey();
    const lookups = await Promise.all(files.map(async file => ({
      name: file.name,
      webkitRelativePath: file.webkitRelativePath || "",
      content: await file.text()
    })));
    const record = await encrypt(
      secret,
      key,
      {
        name,
        config,
        lookups
      }
    );
    await local.set({
      [key]: record
    });
  });
}


/** Decrypts and restores the remembered JSON and CSV files */
export function loadWebsiteSettings(url) {
  return exclusive(async () => {
    const key = websiteKey(url);
    const record = (await local.get(key))[key];
    if (record === undefined) return null;
    const secret = await getKey();
    let saved;
    try {
      saved = await decrypt(secret, key, record);
    } catch {
      throw new Error(ERROR_MESSAGES.DECRYPT_SETTINGS_FAILED);
    }
    if (
      !saved ||
      typeof saved.name !== "string" ||
      !PARSING.JSON_FILE.test(saved.name) ||
      !saved.config?.url ||
      websiteKey(saved.config.url) !== key ||
      !Array.isArray(saved.lookups)
    ) {
      throw new Error(ERROR_MESSAGES.INVALID_SAVED_CONFIGURATION);
    }
    const configFile = {
      name: saved.name,
      text: async () => JSON.stringify(saved.config)
    };
    const lookupFiles = saved.lookups.map(file => {
      if (
        typeof file?.name !== "string" ||
        !PARSING.CSV_FILE.test(file.name) ||
        typeof file.webkitRelativePath !== "string" ||
        typeof file.content !== "string"
      ) {
        throw new Error(ERROR_MESSAGES.INVALID_SAVED_LOOKUP);
      }
      return {
        name: file.name,
        webkitRelativePath: file.webkitRelativePath,
        text: async () => file.content
      };
    });
    return {
      configFile,
      lookupFiles
    };
  });
}


/** Removes remembered settings without modifying original files */
export function removeWebsiteSettings(url) {
  return exclusive(async () => {
    await getKey();
    await local.remove(websiteKey(url));
  });
}


// EXPORTS
export const MIN_PASSWORD_LENGTH = PASSWORD.MIN_LENGTH;