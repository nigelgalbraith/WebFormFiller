# WebFormFiller

WebFormFiller is a Firefox desktop extension for filling web forms using JSON
configurations, CSV lookups and custom workflows. Enter information once and
map it to multiple website fields.

The extension opens in a separate tab. Load files manually or tick **Remember
Config** to save an encrypted local copy for future visits.

## Installation

1. Open [GitHub Releases](../../releases/latest).
2. Download the signed `.xpi` file under **Assets**.
3. Open `about:addons` in Firefox.
4. Click the gear icon and select **Install Add-on From File…**.
5. Select the downloaded file and confirm installation.

No Mozilla account, Python installation or local server is required to use
the signed extension. Unsigned ZIP packages in `dist/` are for testing and
Mozilla submission.

## Features

- Multiple forms per website configuration.
- Automatic website detection and restoration of remembered settings.
- Manual JSON loading and optional CSV autocomplete.
- Default values, constants and input validation.
- Multiple destination fields, combined values and named mapping groups.
- Sequential workflows, tab switching and same-site navigation.
- Native and searchable dropdowns, field events and value verification.
- Configurable overwriting of existing website values.
- Encrypted local storage, session locking and recovery keys.
- Light and dark themes.

## Navigation

| Control | Purpose |
|---|---|
| View Config | Inspect the loaded JSON without editing it |
| Config Overview | Review mappings, lookups and workflow actions |
| Config Help | Open the configuration guide on GitHub |
| Theme | Switch between light and dark mode |

View Config and Config Overview are available after loading a configuration.
Opening them preserves entered form values.

## Configuration Controls

| Control | Purpose |
|---|---|
| Website Config | Load or replace a JSON configuration |
| Lookup Folder | Select a folder containing the required CSV files |
| Configuration Lock | Lock or unlock remembered settings |
| Master Password | Click **Manage Password** to change your password or replace your recovery key |
| Form | Select a form from the loaded configuration |
| Connection | Check website access or connect manually |
| Remember Config | Save or remove the encrypted copy for this website |

## Getting Started

1. Open the website and select **Web Form Filler** from Firefox's Extensions menu.
2. If no saved configuration opens, click **Load Configuration** and select a JSON file.
3. If prompted, click **Connect** and grant access to the configured website.
4. If **Lookup Folder** appears, click **Select Lookup Folder** and choose your CSV folder.
5. Select a form, enter your details and run the required workflow.
6. Review the populated fields on the website.

WebFormFiller reuses the originating tab when it matches the configured page.
If you are on another page, **Connect** can open the configured page in a new tab.
Opening WebFormFiller does not run a workflow.

## Remember Configuration

Manual loading works without a master password.

### First use

1. Load the JSON configuration and any required CSV files.
2. Tick **Remember Config**.
3. Create and confirm a master password of at least 12 characters.
4. Choose **Copy key** or **Save as TXT** and store the recovery key securely.
5. Verify that you can retrieve the key, then click **I have saved my key**.
6. Check that the status reads **Saved to encrypted storage**.

One master password and one current recovery key cover all remembered
websites in the same Firefox profile.

### Returning to a website

Open the website and launch WebFormFiller. Enter your master password if
prompted. WebFormFiller restores the saved JSON and associated CSV lookups.
Websites without remembered settings open in manual mode.

| Configuration Lock status | Meaning |
|---|---|
| No configuration loaded | Select a JSON file |
| Configuration not remembered | The current configuration is loaded manually |
| Saved to encrypted storage | The configuration has been saved locally |
| Restored from encrypted storage | The saved configuration has been loaded |
| Configuration locked | Click **Unlock** to restore access |

### Updating or forgetting a configuration

- Each website origin (protocol, hostname and port) has one remembered entry.
  Different pages on the same origin share that entry.
- With a remembered configuration loaded, choosing another JSON file for
  the same origin replaces the saved copy. Reselect the lookup folder if needed.
- After editing an original CSV file, select its folder again to refresh
  the saved copy. WebFormFiller saves only files referenced by lookup fields.
- To forget one website, unlock its configuration and untick **Remember Config**.
  The original JSON and CSV files remain unchanged.

## Master Password and Recovery

### Locking and unlocking

Once unlocked, remembered settings remain accessible during the Firefox
session. Closing the WebFormFiller tab alone does not lock storage.
After restarting Firefox, enter your password again to access saved settings.

**Lock** clears the session key and loaded forms across open WebFormFiller
tabs. Finish any unsaved data entry before locking. Click **Unlock** to
restore a remembered configuration.

### Keeping your recovery key

You do not need to memorise the key. **Save as TXT** downloads a plain-text
file named `WebFormFiller-Recovery-Key.txt`. **Copy key** puts the key on
the clipboard so you can paste it into a password manager.

**Keep the key private.** Anyone with the key and access to your encrypted
settings can reset the password and read the saved data. Keep the key
outside the project folder and away from shared or public files.

The key is displayed when issued. WebFormFiller cannot show it again later.
Keep your original JSON and CSV files too. A recovery key cannot restore
deleted data or recreate a lost Firefox profile.

If you used an earlier test build without recovery keys, unlock it with
your existing password after updating. Save the recovery key when prompted.

### Changing your master password

1. Unlock remembered settings and click **Manage Password**.
2. Enter the current master password.
3. Enter and confirm a new password of at least 12 characters.
4. Click **Change password**.

Your saved configurations, CSV lookups and existing recovery key remain valid.

### Replacing a lost recovery key

1. Unlock settings and click **Manage Password**.
2. Select **Replace recovery key** and enter your current master password.
3. Click **Replace key**.
4. Save the new key and click **I have saved my key**.

The previous recovery key stops working immediately.

### Forgotten password with a recovery key

1. In the unlock dialogue, click **Forgot password?**.
2. Select **Use recovery key**.
3. Paste the key from your saved file or password manager.
4. Enter and confirm a new master password of at least 12 characters.
5. Click **Recover**.
6. Save the replacement key and click **I have saved my key**.

Recovery preserves your saved configurations and lookups. It replaces
your password and invalidates the old recovery key.

### Forgotten password without a recovery key

**Reset permanently deletes remembered configurations and saved CSV copies
for every website in this Firefox profile.** It also removes the master
password settings. Your original files remain untouched.

1. In the unlock dialogue, select **Forgot password?**.
2. Select **Reset without key**.
3. Type `RESET` in uppercase.
4. Click **Delete all saved settings**.

After the application reloads, import your original files and tick
**Remember Config** to create a new password and recovery key.

## Encryption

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

The master password and recovery key independently protect the same data
encryption key. Changing the password does not require rewriting each
saved configuration.

WebFormFiller encrypts remembered JSON, filenames and referenced CSV contents.
Website origins remain visible so the extension can locate saved entries
before unlocking. The extension does not save the master password or a
readable recovery key in its storage. The unlocked data key is held in
browser session storage.

## Configuration Guide

See the [Configuration Guide](CONFIGURATION.md) for field types, defaults,
constants, CSS selectors, mapping groups, CSV lookups and workflow examples.
You can update configurations and datasets without rebuilding the extension.

## Testing the Extension

### Temporary installation

1. Download and extract the repository using **Code → Download ZIP**.
2. Open `about:debugging` in Firefox and select **This Firefox**.
3. Click **Load Temporary Add-on…**.
4. Select the project's `manifest.json` or an unsigned ZIP from `dist/`.

Temporary add-ons are removed when Firefox restarts. After editing source
files, close the application tab, click **Reload** beside the extension
and launch it again. Use **F12 → Console** or **Inspect** for troubleshooting.

### Supplied examples

1. Open the [RoboForm test page](https://www.roboform.com/filling-test-all-fields).
2. Launch WebFormFiller and load `config-sample/RoboFormChristchurchConfig.json`.
3. Grant website access if requested and select the `lookups-sample/` folder.
4. Select **Customer Details** and enter sample data.
5. Type `123 Riccarton Road` into **Street Address** and choose a suggestion.
6. Verify the suburb, city and postcode, then click **Fill Form**.
7. Review the website fields and return to WebFormFiller to test **Clear**.

The sample workflow does not submit the website form.

To test without CSV lookups, load `config-sample/RoboFormNoLookupConfig.json`.
The lookup folder control should disappear. Both examples share the same
website origin and therefore the same remembered entry.

### Password and recovery tests

Use a separate Firefox test profile with sample data.

1. Remember a sample configuration and save the recovery key.
2. Reopen WebFormFiller from the same website and check automatic restoration.
3. Change the password, lock storage and verify the new password works.
4. Recover access with the original recovery key and save its replacement.
5. Verify that the sample configuration and lookups still work.
6. Test **Reset without key** only in a profile containing disposable data.

## Building the Add-on

Run the build utility from the project root using Python 3.

### Windows

```powershell
python PythonFiles/Build-Addon.py
```

### Linux

```bash
python3 PythonFiles/Build-Addon.py
```

The builder reads the version from `manifest.json` and creates
`dist/WebFormFiller-<version>.zip`. The unsigned package can be tested
temporarily or submitted to Mozilla for signing.

### Build Privacy

The builder does not read your Firefox profile or extension storage.
Remembering configurations during testing does not add them to the ZIP.

It includes the manifest, HTML, README, licence and every file under
`css/`, `extension/`, `js/`, `images/favicon/optimized/` and
`images/icons/optimized/`. Sample folders, original images, Python utilities
and the configuration guide are excluded.

Keep recovery key files, private configurations and customer records outside
the repository. Review the printed file list before publishing.

## Signing Your Own Extension

1. For an independent copy, set a unique `browser_specific_settings.gecko.id` in `manifest.json`.
2. Build the ZIP and sign in to the [Mozilla Add-on Developer Hub](https://addons.mozilla.org/developers/).
3. Start a submission and choose **On your own** for unlisted distribution.
4. Upload the ZIP, complete the review requirements and download the signed `.xpi` when available.
5. Install it through `about:addons`.

For updates, retain the extension ID, increment the manifest version,
rebuild and submit the new version.

## Project Structure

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

## Privacy and Permissions

| Permission | Purpose |
|---|---|
| `activeTab` | Temporary access to the selected browser tab |
| `scripting` | Execute configured website interactions |
| `tabs` | Identify, open and manage website tabs |
| `storage` | Store encrypted configurations and manage browser sessions |
| Optional HTTP/HTTPS host access | Request access to configured websites |

Configuration and lookup processing takes place locally. Theme preferences
are stored locally. The extension keeps no history of entered form values
and includes no analytics or telemetry. **Config Help** opens a public
GitHub document.

Websites can read populated fields before submission. Other configured
workflows can explicitly click submission buttons. Review workflows and
use only trusted configurations on websites you are authorised to access.

## Limitations

- Website changes may require updated CSS selectors.
- Dynamic forms may require the website tab to be active.
- Searchable dropdowns require compatible input, option and selected-value selectors.
- Embedded iframe and shadow DOM fields are unsupported.
- Multi-page workflows must stay within the configured origin and match authorised pages.
- Forgotten passwords cannot be retrieved. Preserving locked data requires a valid recovery key.
- A reset cannot be undone through WebFormFiller.

## Development

WebFormFiller uses HTML, CSS, JavaScript modules, WebExtensions Manifest V3,
Web Crypto, JSON and CSV. It requires no external JavaScript libraries.
The optional build utility uses Python 3 without additional packages.
Only the image optimisation utility requires Pillow.

## Lookup Data Attribution

`ChristchurchStreets.csv` is derived from Christchurch City Council's
[Street Address Full (OpenData)](https://opendata-christchurchcity.hub.arcgis.com/datasets/ChristchurchCity::street-address-full-opendata/explore)
dataset, licensed under [Creative Commons Attribution 4.0 International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/).

The dataset has been filtered, deduplicated and reformatted for WebFormFiller.

## Author

**Nigel Galbraith**

[GitHub](https://github.com/nigelgalbraith/) | [LinkedIn](https://www.linkedin.com/in/nigel-galbraith/)
