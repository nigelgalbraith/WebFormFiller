// IMPORTS
import {
  getConfigurationName,
  getLookupFile,
  getLookupSettings,
  getWebsiteConfig
} from "./configManager.js";

// CONSTANTS
export const MIN_PASSWORD_LENGTH = 12;
const { local, session } = browser.storage;
const HEADER = "webformfiller:v1:header";
const SESSION_KEY = "webformfiller:v1:key";
const KEY_PREFIX = "remembered_website:";
const PASSWORD = HEADER + ":password";
const RECOVERY = HEADER + ":recovery";
const encoder = new TextEncoder();
const decoder = new TextDecoder();


// ENCODING
/** Converts binary data to Base64 for extension storage */
function encode(bytes) {
  let text = "";
  for (let i = 0; i < bytes.length; i += 8192) {
    text += String.fromCharCode(...bytes.subarray(i, i + 8192));
  }
  return btoa(text);
}


/** Converts stored Base64 data back to binary */
function decode(text) {
  return Uint8Array.from(atob(text), c => c.charCodeAt(0));
}


/** Generates cryptographically secure random bytes */
function random(size) {
  return crypto.getRandomValues(new Uint8Array(size));
}


// ENCRYPTION
/** Prevents conflicting storage operations across application tabs */
function exclusive(action) {
  return navigator.locks.request(HEADER, action);
}


/** Imports a non-exportable AES-256 encryption key */
function importKey(bytes) {
  if (bytes.length !== 32) {
    throw new Error("Invalid encryption key.");
  }
  return crypto.subtle.importKey(
    "raw",
    bytes,
    "AES-GCM",
    false,
    ["encrypt", "decrypt"]
  );
}


/** Encrypts supplied data using AES-256-GCM */
async function encrypt(key, label, value) {
  const iv = random(12);
  const data = await crypto.subtle.encrypt(
    {
      name: "AES-GCM",
      iv,
      additionalData: encoder.encode(label)
    },
    key,
    encoder.encode(JSON.stringify(value))
  );
  return {
    iv: encode(iv),
    data: encode(new Uint8Array(data))
  };
}


/** Decrypts and verifies stored data */
async function decrypt(key, label, record) {
  const data = await crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv: decode(record.iv),
      additionalData: encoder.encode(label)
    },
    key,
    decode(record.data)
  );
  return JSON.parse(decoder.decode(data));
}


/** Derives a password encryption key using PBKDF2-SHA-256 */
async function derive(password, salt) {
  const material = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  return new Uint8Array(
    await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        salt,
        iterations: 600000,
        hash: "SHA-256"
      },
      material,
      256
    )
  );
}


/** Validates master password requirements */
function validatePassword(password) {
  if (
    typeof password !== "string" ||
    !password.trim() ||
    password.length < MIN_PASSWORD_LENGTH
  ) {
    throw new Error(`Use at least ${MIN_PASSWORD_LENGTH} characters for your master password.`);
  }
}


/** Retrieves the encrypted storage header */
async function readHeader() {
  return (await local.get(HEADER))[HEADER];
}


/** Retrieves the encryption key from browser session memory */
async function getKey() {
  const raw = (await session.get(SESSION_KEY))[SESSION_KEY];
  if (!raw) {
    throw new Error("Remembered settings are locked.");
  }
  return importKey(decode(raw));
}


// MASTER PASSWORD
/** Checks whether a master password has been configured */
export async function hasMasterPassword() {
  return (await readHeader()) !== undefined;
}


/** Checks whether remembered settings are unlocked */
export async function isStorageUnlocked() {
  return Boolean((await session.get(SESSION_KEY))[SESSION_KEY]);
}


/** Verifies the master password and retrieves the data encryption key */
async function authenticate(header, password) {
  if (!header) {
    throw new Error("Master password setup is required.");
  }
  if (typeof password !== "string" || !password) {
    throw new Error("Enter your master password.");
  }
  const bytes = await derive(password, decode(header.salt));
  try {
    const key = await importKey(bytes);
    if (header.version === 2) {
      return await decrypt(key, PASSWORD, header.password);
    }
    if (
      header.version === undefined &&
      await decrypt(key, HEADER, header.check) === true
    ) {
      return encode(bytes);
    }
    throw new Error();
  } catch {
    throw new Error("Incorrect master password or damaged settings.");
  } finally {
    bytes.fill(0);
  }
}


/** Protects the data encryption key using the password and recovery key */
async function writeHeader(raw, password, recovery = null) {
  validatePassword(password);
  await importKey(decode(raw));
  const salt = random(16);
  const bytes = await derive(password, salt);
  let recoveryKey = null;
  try {
    const wrapped = await encrypt(
      await importKey(bytes),
      PASSWORD,
      raw
    );
    if (!recovery) {
      const secret = random(32);
      recovery = await encrypt(
        await importKey(secret),
        RECOVERY,
        raw
      );
      recoveryKey = encode(secret);
      secret.fill(0);
    }
    await local.set({
      [HEADER]: {
        version: 2,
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
      throw new Error("A master password already exists.");
    }
    const raw = create
      ? encode(random(32))
      : await authenticate(header, password);
    const recoveryKey = create || header.version !== 2
      ? await writeHeader(raw, password)
      : null;
    await session.set({
      [SESSION_KEY]: raw
    });
    return recoveryKey;
  });
}


/** Removes the encryption key from browser session memory */
export function lockStorage() {
  return exclusive(() => session.remove(SESSION_KEY));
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
      throw new Error("No recovery key has been set up.");
    }
    let raw;
    try {
      const key = await importKey(decode(recoveryKey.trim()));
      raw = await decrypt(key, RECOVERY, header.recovery);
    } catch {
      throw new Error("Invalid recovery key or damaged settings.");
    }
    const replacement = await writeHeader(raw, newPassword);
    await session.set({
      [SESSION_KEY]: raw
    });
    return replacement;
  });
}


/** Removes remembered configurations and password settings after confirmation */
export function resetStorage(confirmation) {
  return exclusive(async () => {
    if (confirmation !== "RESET") {
      throw new Error("Type RESET to confirm.");
    }
    const keys = Object.keys(
      await local.get(null)
    ).filter(key => key.startsWith(KEY_PREFIX));
    await session.remove(SESSION_KEY);
    await local.remove([...keys, HEADER]);
  });
}


// STORAGE
/** Generates a separate storage key for each website origin */
function websiteKey(url) {
  const website = new URL(url);
  if (!["http:", "https:"].includes(website.protocol)) {
    throw new Error("Cannot remember an unsupported website.");
  }
  return KEY_PREFIX + website.origin;
}


/** Collects only CSV files referenced by the loaded configuration */
function getConfiguredFiles(config) {
  const files = new Set();
  for (const form of config.forms) {
    for (const section of form.sections) {
      for (const field of section.fields) {
        if (field.type !== "lookup") continue;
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
      throw new Error("The configuration belongs to a different website.");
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
      throw new Error("Cannot decrypt these settings. Check your original files.");
    }
    if (
      !saved ||
      typeof saved.name !== "string" ||
      !/\.json$/i.test(saved.name) ||
      !saved.config?.url ||
      websiteKey(saved.config.url) !== key ||
      !Array.isArray(saved.lookups)
    ) {
      throw new Error("Invalid saved configuration.");
    }
    const configFile = {
      name: saved.name,
      text: async () => JSON.stringify(saved.config)
    };
    const lookupFiles = saved.lookups.map(file => {
      if (
        typeof file?.name !== "string" ||
        !/\.csv$/i.test(file.name) ||
        typeof file.webkitRelativePath !== "string" ||
        typeof file.content !== "string"
      ) {
        throw new Error("Invalid saved lookup.");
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