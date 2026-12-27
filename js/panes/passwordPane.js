// IMPORTS
import { el } from "../core/helpers.js";
import {
  hasMasterPassword,
  isStorageUnlocked,
  unlockStorage
} from "../core/storageManager.js";

// STATE
let pending = null;


// BUILD
/** Creates a labelled password input */
function passwordField(id, caption, create) {
  const row = el("div", "form-row");
  const label = el("label", "form-label", caption);
  const input = el("input", "form-input");
  label.htmlFor = id;
  input.id = id;
  input.type = "password";
  input.required = true;
  input.autocomplete = create ? "new-password" : "current-password";
  input.setAttribute("aria-describedby", "password-help password-status");
  row.append(label, input);
  return { row, input };
}


// DIALOG
/** Displays the master password creation or unlock dialogue */
function showPasswordDialog(create) {
  const dialog = el("dialog", "password-dialog");
  const form = el("form", "form-grid");
  const title = el(
    "h2",
    "pane-title",
    create ? "Create master password" : "Unlock remembered settings"
  );
  const help = el(
    "p",
    "password-help",
    create
      ? "Use at least 15 characters. Keep your original files in case you forget your password."
      : "Enter your master password to unlock saved configurations and lookups for this session."
  );
  const password = passwordField(
    "master-password",
    "Master password",
    create
  );
  const confirm = create
    ? passwordField("confirm-password", "Confirm password", true)
    : null;
  const status = el("div", "password-status");
  const actions = el("div", "password-actions");
  const cancel = el("button", "form-button", "Cancel");
  const submit = el(
    "button",
    "form-button",
    create ? "Create password" : "Unlock"
  );
  title.id = "password-title";
  help.id = "password-help";
  status.id = "password-status";
  status.setAttribute("role", "status");
  dialog.setAttribute("aria-labelledby", title.id);
  form.method = "dialog";
  cancel.type = "button";
  submit.type = "submit";
  actions.append(cancel, submit);
  form.append(title, help, password.row);
  if (confirm) form.append(confirm.row);
  form.append(status, actions);
  dialog.append(form);
  return new Promise((resolve, reject) => {
    let busy = false;
    function clearFields() {
      password.input.value = "";
      if (confirm) confirm.input.value = "";
    }
    function setBusy(value) {
      busy = value;
      submit.disabled = value;
      cancel.disabled = value;
      password.input.disabled = value;
      if (confirm) confirm.input.disabled = value;
    }
    function finish(success) {
      clearFields();
      if (dialog.open) dialog.close();
      dialog.remove();
      resolve(success);
    }
    function onCancel(event) {
      event.preventDefault();
      if (!busy) finish(false);
    }
    async function onSubmit(event) {
      event.preventDefault();
      if (busy) return;
      if (confirm && password.input.value !== confirm.input.value) {
        status.textContent = "Passwords do not match.";
        confirm.input.value = "";
        confirm.input.focus();
        return;
      }
      setBusy(true);
      status.textContent = create
        ? "Creating password…"
        : "Unlocking…";
      try {
        await unlockStorage(password.input.value, create);
        finish(true);
      } catch (error) {
        clearFields();
        setBusy(false);
        status.textContent = error.message || "Unable to unlock settings.";
        password.input.focus();
      }
    }
    cancel.addEventListener("click", onCancel);
    dialog.addEventListener("cancel", onCancel);
    form.addEventListener("submit", onSubmit);
    document.body.append(dialog);
    try {
      dialog.showModal();
      password.input.focus();
    } catch (error) {
      dialog.remove();
      reject(error);
    }
  });
}


// ACCESS
/** Requests access to encrypted settings when required */
async function requestAccess(allowCreate) {
  if (await isStorageUnlocked()) return true;
  const create = !await hasMasterPassword();
  if (create && !allowCreate) return false;
  return showPasswordDialog(create);
}


/** Prevents duplicate password prompts in the application tab */
export function ensureStorageUnlocked(allowCreate = false) {
  if (!pending) {
    pending = requestAccess(allowCreate).finally(() => {
      pending = null;
    });
  }
  return pending;
}