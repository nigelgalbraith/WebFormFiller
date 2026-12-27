// IMPORTS
import {
  getConfigurationName,
  getLookupFile,
  getLookupSettings,
  getWebsiteConfig
} from "./configManager.js";

// CONSTANTS
const { local, session } = browser.storage;
const HEADER = "webformfiller:v1:header";
const SESSION_KEY = "webformfiller:v1:key";
const KEY_PREFIX = "remembered_website:";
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
  return Uint8Array.from(atob(text), character => character.charCodeAt(0));
}


// ENCRYPTION
/** Encrypts supplied data using AES-256-GCM */
async function encrypt(key, label, value) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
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


/** Imports a non-exportable AES encryption key */
function importKey(bytes) {
  return crypto.subtle.importKey(
    "raw",
    bytes,
    "AES-GCM",
    false,
    ["encrypt", "decrypt"]
  );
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
  return (await local.get(HEADER))[HEADER] !== undefined;
}


/** Checks whether remembered settings are unlocked */
export async function isStorageUnlocked() {
  return Boolean((await session.get(SESSION_KEY))[SESSION_KEY]);
}


/** Creates or verifies the master password and unlocks storage */
export async function unlockStorage(password, create = false) {
  if (typeof password !== "string" || !password.trim()) {
    throw new Error("Enter your master password.");
  }
  return navigator.locks.request(HEADER, async () => {
    const header = (await local.get(HEADER))[HEADER];
    if (create && header !== undefined) {
      throw new Error("A master password already exists.");
    }
    if (!create && !header) {
      throw new Error("Master password setup is required.");
    }
    if (create && password.length < 15) {
      throw new Error("Use at least 15 characters.");
    }
    const salt = create
      ? crypto.getRandomValues(new Uint8Array(16))
      : decode(header.salt);
    const material = await crypto.subtle.importKey(
      "raw",
      encoder.encode(password),
      "PBKDF2",
      false,
      ["deriveBits"]
    );
    const raw = new Uint8Array(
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
    try {
      const key = await importKey(raw);
      if (create) {
        const check = await encrypt(key, HEADER, true);
        await local.set({
          [HEADER]: {
            salt: encode(salt),
            check
          }
        });
      } else {
        try {
          await decrypt(key, HEADER, header.check);
        } catch {
          throw new Error("Incorrect master password or damaged settings.");
        }
      }
      await session.set({
        [SESSION_KEY]: encode(raw)
      });
    } finally {
      raw.fill(0);
    }
  });
}


/** Removes the encryption key from browser session memory */
export function lockStorage() {
  return navigator.locks.request(
    HEADER,
    () => session.remove(SESSION_KEY)
  );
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
        const settings = getLookupSettings(field);
        files.add(getLookupFile(settings.source));
      }
    }
  }
  return Array.from(files);
}


/** Encrypts and saves the current website configuration and lookups */
export async function saveWebsiteSettings(url, includeLookups = false) {
  const key = websiteKey(url);
  const config = getWebsiteConfig();
  if (websiteKey(config.url) !== key) {
    throw new Error("The configuration belongs to a different website.");
  }
  const name = getConfigurationName();
  const files = includeLookups ? getConfiguredFiles(config) : [];
  const lookups = await Promise.all(files.map(async file => ({
    name: file.name,
    webkitRelativePath: file.webkitRelativePath || "",
    content: await file.text()
  })));
  const record = await encrypt(
    await getKey(),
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
}


/** Decrypts and restores the remembered JSON and CSV files */
export async function loadWebsiteSettings(url) {
  const key = websiteKey(url);
  const record = (await local.get(key))[key];
  if (record === undefined) return null;
  const secret = await getKey();
  let saved;
  try {
    saved = await decrypt(secret, key, record);
  } catch {
    throw new Error("Cannot decrypt these settings. Reload the original files.");
  }
  if (
    !saved ||
    typeof saved.name !== "string" ||
    !/\.json$/i.test(saved.name) ||
    !saved.config?.url ||
    websiteKey(saved.config.url) !== key ||
    !Array.isArray(saved.lookups)
  ) {
    throw new Error("Invalid saved configuration. Please reload the JSON file.");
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
      throw new Error("Invalid saved lookup. Please reload the lookup folder.");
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
}


/** Removes remembered settings without modifying original files */
export async function removeWebsiteSettings(url) {
  await getKey();
  await local.remove(websiteKey(url));
}