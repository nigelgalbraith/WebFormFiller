// IMPORTS
import { el } from "../core/helpers.js";
import {
  MIN_PASSWORD_LENGTH,
  hasMasterPassword,
  isStorageUnlocked,
  unlockStorage,
  changeMasterPassword,
  recoverStorage,
  replaceRecoveryKey,
  resetStorage
} from "../core/storageManager.js";

// STATE
let pending = null;


// BUILD
/** Downloads a plain text recovery key when requested */
function saveKey(key) {
  const file = new Blob(
    [key + "\n"],
    { type: "text/plain;charset=utf-8" }
  );
  const url = URL.createObjectURL(file);
  const link = el("a");
  link.href = url;
  link.download = "WebFormFiller-Recovery-Key.txt";
  document.body.append(link);
  try {
    link.click();
  } finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
}


// DIALOG
/** Displays the password management dialogue */
function showPasswordDialog(initial) {
  const dialog = el("dialog", "password-dialog");
  const form = el("form", "form-grid");
  const title = el("h2", "pane-title");
  const help = el("p", "password-help");
  const status = el("div", "password-status");
  const actions = el("div", "password-actions");
  title.id = "password-title";
  help.id = "password-help";
  status.id = "password-status";
  status.setAttribute("role", "status");
  dialog.setAttribute("aria-labelledby", title.id);
  form.method = "dialog";
  dialog.append(form);
  return new Promise((resolve, reject) => {
    let mode = initial;
    let busy = false;
    let fields = {};
    let buttons = [];
    function clearFields() {
      for (const input of Object.values(fields)) {
        input.value = "";
      }
    }
    function finish(success) {
      clearFields();
      if (dialog.open) dialog.close();
      dialog.remove();
      resolve(success);
    }
    function button(text, action) {
      const node = el("button", "form-button", text);
      node.type = action ? "button" : "submit";
      if (action) node.onclick = action;
      buttons.push(node);
      actions.append(node);
      return node;
    }
    function field(id, caption, type = "password", autocomplete = "off") {
      const row = el("div", "form-row");
      const label = el("label", "form-label", caption);
      const input = el("input", "form-input");
      label.htmlFor = input.id = id;
      input.type = type;
      input.required = true;
      if (autocomplete === "new-password") {
        input.minLength = MIN_PASSWORD_LENGTH;
      }
      input.autocomplete = autocomplete;
      input.spellcheck = false;
      input.setAttribute("aria-describedby", "password-help password-status");
      fields[id] = input;
      row.append(label, input);
      form.append(row);
      return input;
    }
    function setBusy(value) {
      busy = value;
      for (const control of [...buttons, ...Object.values(fields)]) {
        control.disabled = value;
      }
    }
    function render(next, key = null) {
      clearFields();
      fields = {};
      buttons = [];
      mode = next;
      actions.replaceChildren();
      form.replaceChildren(title, help);
      status.textContent = "";
      if (mode === "key") {
        title.textContent = "Save your recovery key";
        help.textContent = "This key is shown only once. Anyone with it can access your remembered data. Save it privately outside the extension folder. The TXT file is unencrypted.";
        const output = field("saved-key", "Recovery key", "text");
        output.readOnly = true;
        output.value = key;
        function allowConfirmation(message) {
          status.textContent = message;
          done.disabled = false;
        }
        output.addEventListener("copy", event => {
          if (event.isTrusted && output.selectionStart === 0 &&
              output.selectionEnd === output.value.length) {
            allowConfirmation("Check the pasted key in a private location, then clear the clipboard.");
          }
        });
        button("Copy key", async () => {
          try {
            await navigator.clipboard.writeText(output.value);
            allowConfirmation("Copied. Save the key privately, then clear the clipboard.");
          } catch {
            output.focus();
            output.select();
            status.textContent = "Press Ctrl+C to copy the full key or use Save as TXT.";
          }
        });
        button("Save as TXT", () => {
          try {
            saveKey(output.value);
            allowConfirmation("Check that the TXT file was saved before confirming.");
          } catch {
            status.textContent = "Could not start the download. Try Copy key.";
          }
        });
        const done = button("I have saved my key", () => {
          if (!done.disabled) finish(true);
        });
        done.disabled = true;
      } else if (mode === "forgot") {
        title.textContent = "Forgot master password?";
        help.textContent = "Use your recovery key to keep saved data. Without it, you can delete all remembered settings and start again.";
        button("Back", () => render("unlock"));
        button("Use recovery key", () => render("recover"));
        button("Reset without key", () => render("reset"));
      } else {
        const [heading, description, submit] = {
          create: [
            "Create master password",
            `Use at least ${MIN_PASSWORD_LENGTH} characters. You will receive a recovery key.`,
            "Create password"
          ],
          unlock: [
            "Unlock remembered settings",
            "Enter your master password for this Firefox session.",
            "Unlock"
          ],
          change: [
            "Change master password",
            `Use at least ${MIN_PASSWORD_LENGTH} characters. Your saved settings and recovery key will remain valid.`,
            "Change password"
          ],
          recover: [
            "Recover settings",
            `Enter your recovery key and a new password of at least ${MIN_PASSWORD_LENGTH} characters. Your old recovery key will be replaced.`,
            "Recover"
          ],
          replace: [
            "Replace recovery key",
            "Your previous recovery key will stop working immediately.",
            "Replace key"
          ],
          reset: [
            "Delete remembered settings",
            "This permanently deletes all saved configurations, CSV copies and password settings for every website. Original files are untouched. Type RESET to confirm.",
            "Delete all saved settings"
          ]
        }[mode];
        title.textContent = heading;
        help.textContent = description;
        if (["unlock", "change", "replace"].includes(mode)) {
          field(
            "current",
            "Current master password",
            "password",
            "current-password"
          );
        }
        if (mode === "recover") {
          field("recovery", "Recovery key");
        }
        if (["create", "change", "recover"].includes(mode)) {
          field(
            "password",
            "New master password",
            "password",
            "new-password"
          );
          field(
            "confirm",
            "Confirm password",
            "password",
            "new-password"
          );
        }
        if (mode === "reset") {
          field("confirmation", "Type RESET", "text");
        }
        button("Cancel", () => finish(false));
        if (mode === "unlock") {
          button("Forgot password?", () => render("forgot"));
        }
        if (mode === "change") {
          button("Replace recovery key", () => render("replace"));
        }
        button(submit);
      }
      form.append(status, actions);
      if (dialog.open) {
        (Object.values(fields)[0] || buttons[0]).focus();
      }
    }
    async function submit(event) {
      event.preventDefault();
      if (busy || mode === "key" || mode === "forgot") return;
      const {
        current,
        password,
        confirm,
        recovery,
        confirmation
      } = fields;
      if (password && password.value !== confirm.value) {
        status.textContent = "Passwords do not match.";
        confirm.value = "";
        confirm.focus();
        return;
      }
      setBusy(true);
      status.textContent = "Working…";
      try {
        let key;
        switch (mode) {
          case "create":
            key = await unlockStorage(password.value, true);
            break;
          case "unlock":
            key = await unlockStorage(current.value);
            break;
          case "change":
            key = await changeMasterPassword(
              current.value,
              password.value
            );
            break;
          case "recover":
            key = await recoverStorage(
              recovery.value,
              password.value
            );
            break;
          case "replace":
            key = await replaceRecoveryKey(current.value);
            break;
          case "reset":
            await resetStorage(confirmation.value);
            finish(false);
            window.location.reload();
            return;
        }
        if (key) {
          setBusy(false);
          render("key", key);
        } else {
          finish(true);
        }
      } catch (error) {
        clearFields();
        status.textContent = error.message ||
          "Unable to complete the operation.";
      } finally {
        if (busy) setBusy(false);
        if (dialog.open) {
          Object.values(fields)[0]?.focus();
        }
      }
    }
    dialog.addEventListener("cancel", event => {
      event.preventDefault();
      if (!busy && mode !== "key") {
        finish(false);
      }
    });
    form.addEventListener("submit", submit);
    try {
      render(initial);
      document.body.append(dialog);
      dialog.showModal();
      Object.values(fields)[0]?.focus();
    } catch (error) {
      dialog.remove();
      reject(error);
    }
  });
}


// ACCESS
/** Prevents duplicate dialogues within the application tab */
function requestDialog(action) {
  if (!pending) {
    pending = action().finally(() => {
      pending = null;
    });
  }
  return pending;
}


/** Requests access to encrypted settings when required */
export function ensureStorageUnlocked(allowCreate = false) {
  return requestDialog(async () => {
    if (await isStorageUnlocked()) return true;
    const create = !await hasMasterPassword();
    if (create && !allowCreate) return false;
    return showPasswordDialog(create ? "create" : "unlock");
  });
}


/** Opens password management for unlocked storage */
export function managePassword() {
  return requestDialog(async () => {
    if (!await isStorageUnlocked()) return false;
    return showPasswordDialog("change");
  });
}