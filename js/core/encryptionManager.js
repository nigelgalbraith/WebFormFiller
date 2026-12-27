// IMPORTS
import "./constants.js";

// CONSTANTS
const {
  ENCRYPTION,
  ERROR_MESSAGES
} = globalThis.WebFormFillerConstants;

// STATE
const encoder = new TextEncoder();
const decoder = new TextDecoder();


// ENCODING
/** Converts binary data to Base64 for extension storage */
export function encode(bytes) {
  let text = "";
  const chunkSize = 8192;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    text += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(text);
}


/** Converts stored Base64 data back to binary */
export function decode(text) {
  return Uint8Array.from(atob(text), c => c.charCodeAt(0));
}


/** Generates cryptographically secure random bytes */
export function random(size) {
  return crypto.getRandomValues(new Uint8Array(size));
}


// ENCRYPTION
/** Imports a non-exportable AES-256 encryption key */
export function importKey(bytes) {
  if (bytes.length !== ENCRYPTION.KEY_BYTES) {
    throw new Error(ERROR_MESSAGES.INVALID_ENCRYPTION_KEY);
  }
  return crypto.subtle.importKey(
    "raw",
    bytes,
    ENCRYPTION.ALGORITHM,
    false,
    ENCRYPTION.KEY_USAGES
  );
}


/** Encrypts supplied data using AES-256-GCM */
export async function encrypt(key, label, value) {
  const iv = random(ENCRYPTION.IV_BYTES);
  const data = await crypto.subtle.encrypt(
    {
      name: ENCRYPTION.ALGORITHM,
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
export async function decrypt(key, label, record) {
  const data = await crypto.subtle.decrypt(
    {
      name: ENCRYPTION.ALGORITHM,
      iv: decode(record.iv),
      additionalData: encoder.encode(label)
    },
    key,
    decode(record.data)
  );
  return JSON.parse(decoder.decode(data));
}


/** Derives a password encryption key using PBKDF2-SHA-256 */
export async function derive(password, salt) {
  const material = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    ENCRYPTION.KEY_DERIVATION_ALGORITHM,
    false,
    ENCRYPTION.DERIVATION_KEY_USAGES
  );
  return new Uint8Array(
    await crypto.subtle.deriveBits(
      {
        name: ENCRYPTION.KEY_DERIVATION_ALGORITHM,
        salt,
        iterations: ENCRYPTION.ITERATIONS,
        hash: ENCRYPTION.KEY_DERIVATION_HASH
      },
      material,
      ENCRYPTION.KEY_BITS
    )
  );
}