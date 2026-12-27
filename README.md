# WebFormFiller

WebFormFiller is a Firefox desktop extension that opens in a separate tab.
Enter details once, then use a JSON configuration to fill fields on a website.
One configuration can contain multiple forms, optional CSV lookups and custom workflows.

Load files manually without a password, or tick **Remember Config** to keep an encrypted local copy for future visits.

## Installation

1. Open [GitHub Releases](../../releases/latest) and download the signed `.xpi` under **Assets** when available.
2. Open `about:addons` in Firefox.
3. Click the gear icon and select **Install Add-on From File…**.
4. Select the downloaded file and confirm installation.

Using the signed extension requires no Mozilla account, Python installation or local server.
For unsigned ZIP packages, see [Testing the extension](#testing-the-extension).

## Getting started

1. Open the website and select **Web Form Filler** from Firefox's Extensions menu.
2. If a saved configuration does not open, click **Load Configuration** and select your JSON file.
3. If prompted, click **Connect** and grant access to the configured website.
4. If **Lookup Folder** appears and no files are loaded, click **Select Lookup Folder** and choose your CSV folder.
5. Select a form, enter your details and run the required workflow.
6. Review the populated fields on the website.

Opening WebFormFiller does not run a workflow. Review any unfamiliar configuration before running it. A workflow can click a website's submit button.

## Controls

| Control | Purpose |
|---|---|
| View Config | Inspect the loaded JSON without editing it |
| Config Overview | Review mappings, lookups and workflow actions |
| Config Help | Open the configuration guide on GitHub |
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
Pages on the same origin share one remembered entry.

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

Confirming the warning clears the session key and loaded forms across open WebFormFiller tabs. **Unsaved entries will be lost.**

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

**Config Help** opens a public GitHub document.

**Websites can read populated fields before submission.** Use trusted configurations only on websites you are authorised to access.

## Permissions

| Permission | Purpose |
|---|---|
| `activeTab` | Temporary access to the selected tab |
| `scripting` | Execute configured website interactions |
| `tabs` | Identify, open and manage tabs |
| `storage` | Store configurations and manage sessions |
| Optional HTTP/HTTPS host access | Request access to configured websites |

## Testing the extension

### Temporary installation

1. Download and extract the repository using **Code → Download ZIP**.
2. Open `about:debugging` in Firefox and select **This Firefox**.
3. Click **Load Temporary Add-on…** and select the project's `manifest.json` or an unsigned ZIP from `dist/`.

Temporary add-ons are removed when Firefox restarts. After editing source files, close the application tab, click **Reload** beside the extension and launch it again.

Use **F12 → Console** or **Inspect** for troubleshooting.

### Supplied examples

1. Open the [RoboForm test page](https://www.roboform.com/filling-test-all-fields).
2. Launch WebFormFiller and load `config-sample/RoboFormChristchurchConfig.json`.
3. Grant website access if requested and select the `lookups-sample/` folder.
4. Select **Customer Details** and enter sample data.
5. Type `123 Riccarton Road` into **Street Address** and choose a suggestion.
6. Verify the suburb, city and postcode. Click **Fill Form** and review the website fields.
7. Return to WebFormFiller to test **Clear** and **Open New Tab**.

The sample **Fill Form** workflow does not submit the website form.

Reload the same JSON to check that the lookup remains available.

Load `config-sample/RoboFormNoLookupConfig.json` to check that **Lookup Folder** disappears.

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

The builder reads the version from `manifest.json` and creates `dist/WebFormFiller-<version>.zip`.

Building the same version again overwrites its unsigned package.

### Build privacy

The builder does not read your Firefox profile or extension storage.

It includes `manifest.json`, `index.html`, `README.md`, `LICENSE` and every file under `css/`, `extension/`, `js/`, `images/favicon/optimized/` and `images/icons/optimized/`.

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
| `js/core/` | Configuration, encryption, storage, lookups and workflows |
| `js/pages/` | Form page, configuration viewer, overview and help |
| `js/panes/` | Website selection, password recovery, forms and status |
| `extension/` | Background and website content scripts |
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

`ChristchurchStreets.csv` is derived from Christchurch City Council's
[Street Address Full (OpenData)](https://opendata-christchurchcity.hub.arcgis.com/datasets/ChristchurchCity::street-address-full-opendata/explore)
dataset, licensed under [Creative Commons Attribution 4.0 International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/).

The dataset has been filtered, deduplicated and reformatted for WebFormFiller.

## Author

**Nigel Galbraith**

[GitHub](https://github.com/nigelgalbraith/) | [LinkedIn](https://www.linkedin.com/in/nigel-galbraith/)