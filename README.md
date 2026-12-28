# WebFormFiller

WebFormFiller is a free Firefox desktop extension for filling website forms from a separate tab. It requires no WebFormFiller account. The website’s own sign-in and access requirements still apply.

**New in 1.1.1 — Offline help**

Click **Help** to open the offline documentation in a separate tab without interrupting your current form or draft. Switch between the [User Guide](USER_GUIDE.md) and [Configuration Guide](CONFIGURATION.md) using the navigation buttons.

**Config Builder** lets you detect fields on an open page, choose which ones to fill and export a reusable JSON configuration. You can build a basic form without writing JSON.

- **Starting from scratch?** [Create a configuration](#create-a-configuration).
- **Already have a JSON file?** [Fill a website form](#fill-a-website-form).
- **Want to reuse your files?** [Remember a configuration locally](#remembering-configurations) with optional CSV lookups.
- **Want custom workflows?** See the [Configuration Guide](https://github.com/nigelgalbraith/WebFormFiller/blob/main/CONFIGURATION.md).

## Installation

1. Open [GitHub Releases](https://github.com/nigelgalbraith/WebFormFiller/releases/latest) and download the signed `.xpi` under **Assets** when available.
2. Open `about:addons` in Firefox.
3. Click the gear icon and select **Install Add-on From File…**.
4. Select the downloaded file and confirm installation.

Using the signed extension requires no Mozilla account, Python installation or local server.
For unsigned ZIP packages, see [Testing the extension](#testing-the-extension).

## Create a configuration

1. Open the website in Firefox. Navigate to the exact form you want and wait for its fields to appear.
2. Launch **Web Form Filler** from the Extensions menu. Choose **Config Builder**.
3. Select the website under **Website Tab**. The list covers the current Firefox window. Click **Refresh Tabs** if you opened or navigated a tab after opening the builder.
4. Click **Detect Fields** and approve access to the selected website if prompted. The scan reads field descriptions and selectors from the main document. It does not fill or submit the form.
5. Review each form under **Detected Fields**. Tick the fields to include. **Deselect All** clears the selection. **Select Recommended** adds suggested fields and keeps any manual selections.
6. Click **Edit** to change a label, type, default, selector or CSV mapping. Check **Include in configuration** for each field you want and click **Save Mapping**.
7. Check the address under **Configuration**, then choose **Preview JSON**. Review the URL, selected fields, fixed values and destinations.
8. Click **Export JSON** and verify the download. Return to **Form Filler** and use **Load Configuration** to open the exported file.

**Save Mapping** updates the current draft only. The builder creates new configurations. To modify an existing JSON file while preserving custom sections and workflows, edit it in a text editor.

**Before switching pages**, export your draft or finish entering your form data. Switching between the builder and filler reloads the extension page. A warning can appear even after export because the extension cannot verify that the download finished.

### Review detected fields

Detection skips hidden, disabled, read-only and password controls. Fields marked **Needs review** start unticked. Review checkboxes, radio buttons, dropdowns and selectors based on position before including them. A positional selector can point to a different field if a site changes its layout.

If a scan finds no supported fields, previous detection results and JSON previews are cleared unless you choose to keep your unsaved edits. Selecting another tab alone does not change the draft.

### Edit a mapping

For example, if the website has a first-name input, use the label `First name`, ID `first_name` and type `text`. Keep the detected selector if it identifies the correct website field. The builder generates the mapping from `{first_name}` to that selector.

| Setting | What to enter |
|---|---|
| Form name | The name shown when choosing between forms |
| Field ID | A unique name within the form, such as `street` |
| CSS selectors | One destination per line. Multiple destinations receive the same value |
| Default value | An initial value you can change before filling |
| Constant | A fixed value. Hiding it in the form does not hide it in exported JSON |
| Dropdown | Enter one option per line, such as `NZ=New Zealand`. Use `NZ` as the default value |
| Mapping group | Optional name for a custom populate step. The generated **Fill Form** button uses all included mappings |

### Add a CSV lookup

Choose the `lookup` field type. For a form with included fields named `street` and `suburb`, try these settings with a CSV containing `Street` and `Suburb` headers.

| Setting | Example |
|---|---|
| CSV filename | `christchurchStreets.csv` |
| Search columns | `Street, Suburb` |
| Display format | `{Street}, {Suburb}` |

Enter one CSV column and destination field ID per line under **CSV mappings**.

```text
Street=street
Suburb=suburb
```

Include both destination fields in the same form. The export contains the CSV reference and mappings. Load the actual CSV folder in Form Filler.

**Exported JSON is unencrypted.** It includes the full detected URL, including any query string or fragment, plus configured defaults and constants. Avoid URLs containing session tokens or private record details. Keep exports private and check them before sharing. Remembering a configuration encrypts a separate local copy and leaves the downloaded file unchanged.

## Fill a website form

1. Open the website and select **Web Form Filler** from Firefox's Extensions menu.
2. If a saved configuration does not open, click **Load Configuration** and select your JSON file.
3. If prompted, click **Connect** and grant access to the configured website.
4. If **Lookup Folder** appears and no files are loaded, click **Select Lookup Folder** and choose your CSV folder.
5. If there are multiple forms, choose one. A single form is selected automatically. Enter your details and click **Fill Form** or the desired workflow button.
6. Review the populated fields on the website.

Builder-generated configurations include **Clear** to reset the local form and **Fill Form** to validate, populate and focus the website tab. Neither button submits the website form.

Opening WebFormFiller does not run a workflow. Review any unfamiliar configuration before running it. A workflow can click a website's submit button.

## Controls

| Control | Purpose |
|---|---|
| Config Builder | Create and export a configuration from an open tab |
| Form Filler | Return from the builder to load and use a configuration |
| View Config | Inspect the loaded JSON without editing it |
| Config Overview | Review mappings, lookups and workflow actions |
| Help | Open the offline User Guide and Configuration Guide |
| Theme | Switch between light and dark mode |
| Website Config | Load or replace a JSON configuration |
| Lookup Folder | Select the CSV folder when a form uses lookups |
| Configuration Lock | Lock the session or unlock a remembered configuration |
| Manage Password | Change the master password or replace the recovery key |
| Form | Choose a form from the current configuration |
| Connection | Check the connection or connect manually |
| Remember Config | Save or remove the encrypted copy for this website |

**View Config** and **Config Overview** preserve entered form values.

## Website detection and tabs

WebFormFiller looks up remembered configurations by **origin** (protocol, hostname and port).
Pages on the same origin share **one remembered entry**, even when the builder has exported separate files for different pages. Keep separate JSON backups if you switch between them.

Connecting to a tab also requires the configured path, query string and fragment to match.
Trailing slashes on the path are ignored. For example, a configuration for
`/order?id=101` will not connect to `/order?id=202`.

- Automatic restoration can load your configuration without opening a new website tab. Click **Connect** to open the configured page if needed.
- A manual connection reuses the originating tab when it matches. Otherwise it opens the configured page in a new tab.
- An `open_tab` workflow step always requests a new tab. Subsequent steps use that tab.
- A `navigate` step must stay on the configured origin. If the page changes unexpectedly, check the URL before reconnecting.

## Forms and mappings

Configurations support default values, constants, validation, multiple destinations, combined values and named mapping groups.
Workflows support native and searchable dropdowns, field events and value verification.

Two settings in the website or form `workflow` section control how **Populate** handles values. Form settings override website settings.

| Setting | Default | Behaviour |
|---|---|---|
| `overwrite_existing` | `true` | Allows mapped values to replace existing website data |
| `skip_empty_values` | `true` | Skips mappings that resolve to empty or whitespace-only values |

By default, a blank input leaves the corresponding website field untouched. Zero and `false` are valid values.

To deliberately send empty values, set `overwrite_existing` to `true` and `skip_empty_values` to `false`.

With overwriting disabled, a conflicting existing value can stop the population step.

If every mapping is skipped, the workflow reports **No fields available to populate.**

See the [Configuration Guide](CONFIGURATION.md) for JSON examples, field types, CSS selectors, lookups and workflows.

## Remembering configurations

### First use

1. Load your JSON and any required CSV files.
2. Tick **Remember Config**.
3. Create and confirm a master password of at least 12 characters.
4. Choose **Copy key** or **Save as TXT** and store the recovery key privately.
5. Verify that you can retrieve the complete key, then click **I have saved my key**.
6. Check for **Saved to encrypted storage**.

One master password and one current recovery key cover all remembered websites in the same Firefox profile.

### Returning to a website

Open the website and launch WebFormFiller. Enter the master password if prompted.
WebFormFiller restores the saved JSON and associated CSV copies. Websites without remembered settings open in manual mode.

| Status | Meaning |
|---|---|
| No configuration loaded | Select a JSON file |
| Configuration not remembered | The current configuration is loaded manually |
| Saved to encrypted storage | The current configuration was saved locally |
| Restored from encrypted storage | The saved configuration was loaded |
| Configuration locked | Click **Unlock** to restore access |
| Select a lookup folder to update the saved configuration. | The previous saved copy remains until the required CSV files are loaded |

### Updating JSON and CSV files

- Reloading JSON for the same origin reuses compatible loaded CSV files. Switching origins clears the active lookups.
- When a remembered configuration is loaded, choosing another JSON for the same origin updates its saved entry. If required CSV files are missing, select the correct folder to complete the update.
- A configuration without lookups hides **Lookup Folder** and needs no CSV files. Saving it replaces any previous lookup copies for that origin.
- The selected folder must contain the CSV paths referenced across all forms. Missing, duplicate or zero-byte required files are rejected. Unrelated files are ignored.
- After editing an original CSV, select its folder again to refresh the loaded and remembered copies.
- To forget one website, unlock its configuration and untick **Remember Config**. Your original files remain unchanged.

## Master password and recovery

### Locking and unlocking

Closing the application tab leaves the Firefox session unlocked. After restarting Firefox, enter your master password again to access remembered settings.

**Lock** is available while storage is unlocked, even when **Remember Config** is unticked.

Confirming the warning clears the session key and loaded forms across open Form Filler tabs. Locking does not clear a separate builder draft or remove downloaded files. **Unsaved entries will be lost.**

Click **Unlock** to restore a remembered configuration. Reload manual files as needed.

### Keeping your recovery key

The key is shown only when issued. WebFormFiller cannot display it again later.

- **Copy key** puts the key on the clipboard. Paste it into a password manager, verify the complete key and clear the clipboard.
- **Save as TXT** starts a download of `WebFormFiller-Recovery-Key.txt`. The file is **unencrypted**. Check that it was saved and keep it outside the project folder.
- **I have saved my key** becomes available after copying the key or starting a download. WebFormFiller cannot verify that the download finished.

Anyone with the recovery key and access to the encrypted settings can reset the password and read the data.

Keep the original JSON and CSV files too. A recovery key cannot restore deleted data or a lost Firefox profile.

If upgrading from a test build without recovery keys, unlock with the existing password and save the key when prompted.

### Changing your password or replacing a key

Unlock storage and click **Manage Password**.

- **Change password** requires your current password and a new password of at least 12 characters, entered twice. Saved data and the existing recovery key remain valid.
- **Replace recovery key** requires your current password. Click **Replace key** and save the new key. The previous key stops working immediately.

### Forgotten password

**With a recovery key**

1. Click **Forgot password?** and select **Use recovery key**.
2. Paste your key and enter and confirm a new master password of at least 12 characters.
3. Click **Recover** and save the replacement key.

Recovery preserves saved configurations and lookups. The old recovery key stops working.

**Without a recovery key**

**Reset permanently deletes remembered settings for every website in this Firefox profile**, including encrypted JSON and CSV copies and password settings. Original files remain untouched.

1. Click **Forgot password?** and select **Reset without key**.
2. Type `RESET` and click **Delete all saved settings**.
3. After the application reloads, import the original files and tick **Remember Config** to start again.

## Encryption and privacy

WebFormFiller uses the browser's Web Crypto API.

| Component | Implementation |
|---|---|
| Data encryption | AES-256-GCM |
| Password key derivation | PBKDF2-SHA-256, 600,000 iterations |
| Salt | Random 128-bit value |
| Encryption IV | Random 96-bit value per encryption |
| Recovery key | Random 256-bit value encoded as Base64 |
| Persistent storage | Firefox `storage.local` |
| Unlocked session | Firefox `storage.session` |

The password and recovery key independently protect the same data encryption key.

Remembered JSON, filenames and CSV contents are encrypted. Website origins remain visible so the extension can find entries before unlocking.

The extension stores the unlocked data key in session storage. It does not retain the master password or a readable recovery key in extension storage.

Configuration and lookup processing takes place locally. Theme preferences are stored locally.

WebFormFiller keeps no history of entered form values and includes no analytics or telemetry.

Both guides load from the installed extension. Reading them works offline. External links and sample downloads require internet access.

**Websites can read populated fields before submission.** Use trusted configurations only on websites you are authorised to access.

## Permissions

| Permission | Purpose |
|---|---|
| `activeTab` | Temporary access to the selected tab |
| `scripting` | Detect fields on request and execute configured website interactions |
| `tabs` | List website tabs in the current window and manage connections |
| `storage` | Store configurations and manage sessions |
| Optional HTTP/HTTPS host access | Request access to the website selected for detection or filling |

## Testing the extension

### Temporary installation

1. Download and extract the repository using **Code → Download ZIP**.
2. Open `about:debugging` in Firefox and select **This Firefox**.
3. Click **Load Temporary Add-on…** and select the project's `manifest.json` or an unsigned ZIP from `dist/`.

Temporary add-ons are removed when Firefox restarts. After editing source files, close the application tab, click **Reload** beside the extension and launch it again.

Use **F12 → Console** or **Inspect** for troubleshooting.

### Check the builder

1. Open the [RoboForm test page](https://www.roboform.com/filling-test-all-fields) and use fictional details only.
2. Detect its fields, deselect all and include two text inputs from the same form.
3. Change one label, save the mapping and check the preview for the two intended selectors.
4. Export the JSON, load it in Form Filler and click **Fill Form**. Verify both destinations and check that other fields were left alone.

### Supplied examples

1. Open the [RoboForm test page](https://www.roboform.com/filling-test-all-fields).
2. Launch WebFormFiller and load `config-sample/roboFormChristchurchConfig.json`.
3. Grant website access if requested and select the `lookups-sample/` folder.
4. Enter sample data in **Customer Details**. The form selector is hidden for a single form.
5. Type `123 Riccarton Road` into **Street Address** and choose a suggestion.
6. Verify the suburb, city and postcode. Click **Fill Form** and review the website fields.
7. Return to WebFormFiller to test **Clear** and **Open New Tab**.

The sample **Fill Form** workflow does not submit the website form.

Reload the same JSON to check that the lookup remains available.

Load `config-sample/roboFormNoLookupConfig.json` to check that **Lookup Folder** disappears.

Both examples share one remembered entry, so switching samples can replace the saved configuration.

### Password and recovery tests

Use a separate Firefox test profile with disposable sample data.

1. Remember a sample configuration and save the recovery key.
2. Reopen WebFormFiller from the same website and check automatic restoration.
3. Change the password, lock storage and verify that the new password works.
4. Recover access with the original key and save its replacement.
5. Verify that the configuration and lookups still work.
6. Test **Reset without key** last. It deletes all remembered entries in the profile.

## Building the add-on

Run the appropriate command from the project root.

| Platform | Command |
|---|---|
| Windows | `python PythonFiles/Build-Addon.py` |
| Linux | `python3 PythonFiles/Build-Addon.py` |

The Python packaging script reads the version from `manifest.json` and creates `dist/WebFormFiller-<version>.zip`.

Building the same version again overwrites its unsigned package.

### Build privacy

The packaging script does not read your Firefox profile or extension storage.

It includes `manifest.json`, `index.html`, `README.md`, `USER_GUIDE.md`, `CONFIGURATION.md`, `LICENSE` and every file under `css/`, `extension/`, `js/`, `images/favicon/optimized/` and `images/icons/optimized/`.

The example configurations and sample CSV are available in the source repository and excluded from the extension package.

Keep recovery keys, private configurations and customer records outside the repository.

Review the printed file list before publishing.

### Signing your own extension

1. For an independent copy, set a unique `browser_specific_settings.gecko.id` in `manifest.json`.
2. Build the ZIP and sign in to the [Mozilla Add-on Developer Hub](https://addons.mozilla.org/developers/).
3. Start a submission and choose **On your own** for unlisted distribution.
4. Upload the ZIP, complete the review requirements and download the signed `.xpi` when available.
5. Install it through `about:addons`.

For updates, retain the extension ID, increment the manifest version, rebuild and submit the new version.

## Project structure

| Path | Contents |
|---|---|
| `index.html`, `manifest.json` | Application entry point and Firefox settings |
| `USER_GUIDE.md`, `CONFIGURATION.md` | Offline user and configuration guides |
| `js/core/` | Configuration, encryption, storage, lookups, workflows and Markdown rendering |
| `js/pages/` | Form Filler, Config Builder, configuration viewer, overview and help |
| `js/panes/` | Tab selection, field detection, mapping editor, password recovery, forms and status |
| `extension/` | Background, field detection and website interaction scripts |
| `css/`, `images/` | Styles, themes and icons |
| `config-sample/`, `lookups-sample/` | Example configurations and Christchurch street data |
| `PythonFiles/` | Build and image optimisation utilities |
| `dist/` | Unsigned extension packages |

## Limitations

- Website changes may require updated CSS selectors.
- Dynamic forms may require the website tab to be active.
- Searchable dropdowns require compatible input, option and selected-value selectors.
- Embedded iframe and shadow DOM fields are unsupported.
- Multi-page workflows must stay within the configured origin and match authorised pages.

## Development

WebFormFiller uses HTML, CSS, JavaScript modules, WebExtensions Manifest V3, Web Crypto, JSON and CSV.

It requires no external JavaScript libraries. The build utility uses Python 3 without additional packages.

Only the image optimisation utility requires Pillow.

## Lookup Data Attribution

`christchurchStreets.csv` is derived from Christchurch City Council's
[Street Address Full (OpenData)](https://opendata-christchurchcity.hub.arcgis.com/datasets/ChristchurchCity::street-address-full-opendata/explore)
dataset, licensed under [Creative Commons Attribution 4.0 International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/).

The dataset has been filtered, deduplicated and reformatted for WebFormFiller.

## Author

**Nigel Galbraith**

[GitHub](https://github.com/nigelgalbraith/) | [LinkedIn](https://www.linkedin.com/in/nigel-galbraith/)
