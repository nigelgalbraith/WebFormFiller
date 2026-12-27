// IMPORTS
import "../core/constants.js";
import { el } from "../core/helpers.js";
import {
  hasMasterPassword,
  isStorageUnlocked,
  unlockStorage,
  changeMasterPassword,
  recoverStorage,
  replaceRecoveryKey,
  resetStorage
} from "../core/storageManager.js";

// CONSTANTS
const {
  BUTTON_LABELS,
  CSS_CLASSES,
  DIALOG_SETTINGS,
  DOM_IDS,
  ERROR_MESSAGES,
  FIELD_TYPES,
  FORM_LABELS,
  PASSWORD,
  PASSWORD_MESSAGES,
  RECOVERY,
  RECOVERY_MESSAGES,
  TIMEOUTS
} = globalThis.WebFormFillerConstants;

// STATE
let pending = null;


// BUILD
/** Downloads a plain text recovery key when requested */
function saveKey(key) {
  const file = new Blob(
    [key + "\n"],
    { type: RECOVERY.MIME_TYPE }
  );
  const url = URL.createObjectURL(file);
  const link = el("a");
  link.href = url;
  link.download = RECOVERY.FILENAME;
  document.body.append(link);
  try {
    link.click();
  } finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), TIMEOUTS.RECOVERY_URL_REVOKE);
  }
}


// DIALOG
/** Displays the password management dialogue */
function showPasswordDialog(initial) {
  const dialog = el("dialog", CSS_CLASSES.PASSWORD_DIALOG);
  const form = el("form", CSS_CLASSES.FORM_GRID);
  const title = el("h2", CSS_CLASSES.PANE_TITLE);
  const help = el("p", CSS_CLASSES.PASSWORD_HELP);
  const status = el("div", CSS_CLASSES.PASSWORD_STATUS);
  const actions = el("div", CSS_CLASSES.PASSWORD_ACTIONS);
  title.id = DOM_IDS.PASSWORD_TITLE;
  help.id = DOM_IDS.PASSWORD_HELP;
  status.id = DOM_IDS.PASSWORD_STATUS;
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
      const node = el("button", CSS_CLASSES.FORM_BUTTON, text);
      node.type = action ? "button" : "submit";
      if (action) node.onclick = action;
      buttons.push(node);
      actions.append(node);
      return node;
    }


    function field(id, caption, type = FIELD_TYPES.PASSWORD, autocomplete = "off") {
      const row = el("div", CSS_CLASSES.FORM_ROW);
      const label = el("label", CSS_CLASSES.FORM_LABEL, caption);
      const input = el("input", CSS_CLASSES.FORM_INPUT);
      label.htmlFor = input.id = id;
      input.type = type;
      input.required = true;
      if (autocomplete === "new-password") {
        input.minLength = PASSWORD.MIN_LENGTH;
      }
      input.autocomplete = autocomplete;
      input.spellcheck = false;
      input.setAttribute("aria-describedby", DIALOG_SETTINGS.PASSWORD_DESCRIPTION_IDS);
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
        title.textContent = RECOVERY_MESSAGES.SAVE_TITLE;
        help.textContent = RECOVERY_MESSAGES.SAVE_HELP;
        const output = field("saved-key", FORM_LABELS.RECOVERY_KEY, FIELD_TYPES.TEXT);
        output.readOnly = true;
        output.value = key;


        function allowConfirmation(message) {
          status.textContent = message;
          done.disabled = false;
        }
        output.addEventListener("copy", event => {
          if (event.isTrusted && output.selectionStart === 0 &&
              output.selectionEnd === output.value.length) {
            allowConfirmation(RECOVERY_MESSAGES.VERIFY_COPIED_KEY);
          }
        });
        button(BUTTON_LABELS.COPY_KEY, async () => {
          try {
            await navigator.clipboard.writeText(output.value);
            allowConfirmation(RECOVERY_MESSAGES.KEY_COPIED);
          } catch {
            output.focus();
            output.select();
            status.textContent = RECOVERY_MESSAGES.COPY_KEY_HELP;
          }
        });
        button(BUTTON_LABELS.SAVE_KEY, () => {
          try {
            saveKey(output.value);
            allowConfirmation(RECOVERY_MESSAGES.VERIFY_SAVED_KEY);
          } catch {
            status.textContent = RECOVERY_MESSAGES.KEY_DOWNLOAD_FAILED;
          }
        });
        const done = button(BUTTON_LABELS.KEY_SAVED, () => {
          if (!done.disabled) finish(true);
        });
        done.disabled = true;
      } else if (mode === "forgot") {
        title.textContent = PASSWORD_MESSAGES.FORGOT_TITLE;
        help.textContent = PASSWORD_MESSAGES.FORGOT_HELP;
        button(BUTTON_LABELS.BACK, () => render("unlock"));
        button(BUTTON_LABELS.USE_RECOVERY_KEY, () => render("recover"));
        button(BUTTON_LABELS.RESET_WITHOUT_KEY, () => render("reset"));
      } else {
        const [heading, description, submit] = PASSWORD_MESSAGES.DIALOGS[mode];
        title.textContent = heading;
        help.textContent = description;
        if (DIALOG_SETTINGS.PASSWORD_CURRENT_MODES.includes(mode)) {
          field(
            "current",
            FORM_LABELS.CURRENT_PASSWORD,
            FIELD_TYPES.PASSWORD,
            "current-password"
          );
        }
        if (mode === "recover") {
          field("recovery", FORM_LABELS.RECOVERY_KEY);
        }
        if (DIALOG_SETTINGS.PASSWORD_NEW_MODES.includes(mode)) {
          field(
            "password",
            FORM_LABELS.NEW_PASSWORD,
            FIELD_TYPES.PASSWORD,
            "new-password"
          );
          field(
            "confirm",
            FORM_LABELS.CONFIRM_PASSWORD,
            FIELD_TYPES.PASSWORD,
            "new-password"
          );
        }
        if (mode === "reset") {
          field("confirmation", FORM_LABELS.RESET_CONFIRMATION, FIELD_TYPES.TEXT);
        }
        button(BUTTON_LABELS.CANCEL, () => finish(false));
        if (mode === "unlock") {
          button(BUTTON_LABELS.FORGOT_PASSWORD, () => render("forgot"));
        }
        if (mode === "change") {
          button(BUTTON_LABELS.REPLACE_RECOVERY_KEY, () => render("replace"));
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
        status.textContent = ERROR_MESSAGES.PASSWORDS_DO_NOT_MATCH;
        confirm.value = "";
        confirm.focus();
        return;
      }
      setBusy(true);
      status.textContent = PASSWORD_MESSAGES.WORKING;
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
          ERROR_MESSAGES.UNABLE_TO_COMPLETE_OPERATION;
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
