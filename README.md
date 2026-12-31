# WebFormFiller

WebFormFiller is a free Firefox desktop extension for filling website forms using JSON configurations, CSV lookups and custom workflows.

It runs in a separate browser tab and requires no WebFormFiller account. The website's own sign-in and access requirements still apply.

Configurations can be created visually using Config Builder or written manually for more advanced workflows.

## What's new in 1.1.3

### Config Builder

- Collapsible website tabs, nested tabs and forms.
- Detection of standalone website fields.
- Automatic detection of supported dropdown options.
- Shared Form Filler fields across multiple website destinations.
- Default values, required fields and constants.
- Constant visibility settings.
- Advanced mapping editor.
- Automatically generated mapping overview.
- JSON preview and export.

### Automatic locking

- Configurable inactivity timeout.
- Automatic locking across open Form Filler tabs.
- Activity monitoring across WebFormFiller pages.
- Remembered timeout preferences.
- Browser restart locking.

## Getting started

- **Starting from scratch?** [Create a configuration](#create-a-configuration).
- **Already have a JSON file?** [Fill a website form](#fill-a-website-form).
- **Want to reuse your files?** [Remember a configuration locally](#remembering-configurations).
- **Want automatic locking?** [Configure automatic locking](#automatic-locking).
- **Want custom workflows?** See the [Configuration Guide](CONFIGURATION.md).

Click **Help** to open the offline documentation in a separate tab without interrupting your current form or builder draft.

The documentation includes the [User Guide](USER_GUIDE.md) and [Configuration Guide](CONFIGURATION.md).

## Installation

1. Open [GitHub Releases](https://github.com/nigelgalbraith/WebFormFiller/releases/latest).
2. Download the signed `.xpi` under **Assets** when available.
3. Open `about:addons` in Firefox.
4. Click the gear icon and select **Install Add-on From File…**.
5. Select the downloaded file and confirm installation.

Using the signed extension requires no Mozilla account, Python installation or local server.

For unsigned ZIP packages, see [Testing the extension](#testing-the-extension).

## Create a configuration

Config Builder creates reusable JSON configurations from an open website.

A basic configuration can be created without writing JSON.

### Detect website fields

1. Open the website in Firefox.
2. Navigate to the form you want to fill and wait for its fields to appear.
3. Launch **Web Form Filler** from Firefox's Extensions menu.
4. Select **Config Builder**.
5. Choose the website under **Website Tab**.
6. Click **Detect Fields**.
7. Grant website access if requested.

The website list contains tabs from the current Firefox window.

Click **Refresh Tabs** if you have opened or navigated a website since opening Config Builder.

Some websites contain additional tabs within the page. Where supported, Config Builder can offer to scan these tabs and restore the original selection afterwards.

Switching website tabs can affect unsaved website changes. Cancel the additional scan if you want to inspect only the fields already loaded.

### Review detected fields

Detected fields are organised according to the website's structure.

This can include website tabs, nested tabs, forms and standalone fields.

Use **Expand all** and **Collapse all** to manage larger websites.

| Control | Purpose |
|---|---|
| Select Recommended | Include recommended fields while retaining manually selected fields |
| Deselect All | Exclude every detected field |
| Expand all | Open all detected groups |
| Collapse all | Close all detected groups |

Fields requiring additional configuration are marked **Needs review** and initially excluded.

Review these fields before including them.

### Configure fields

Each detected website field has its own configuration row.

| Column | Purpose |
|---|---|
| Include | Include the website destination in the exported configuration |
| Website ID | Identify the website field or its selector |
| Type | Display the detected website control type |
| Form Filler field | Create or select the source field used to populate the website |
| Default | Set the initial Form Filler value |
| Required | Require a value before filling |
| Constant | Use a fixed value |
| Visible | Control whether a constant appears in Form Filler |
| Edit | Open advanced mapping settings |

Changes are held in the current builder draft until exported.

### Shared fields

Multiple website fields can receive their values from a single Form Filler field.

For example, a website may request the same customer name in several locations.

| Website destination | Form Filler field |
|---|---|
| Customer name | Customer Name |
| Billing name | Customer Name |
| Delivery name | Customer Name |

The user enters the customer name once. All three website destinations receive the same value.

To share a field, choose an existing compatible field from the **Form Filler field** dropdown.

WebFormFiller supports sharing between compatible field types, even when a website uses different input types for the same information.

For example, a website may use an email input for a customer's email address and a standard text input for their accounts email address. Both destinations can share one Form Filler email field.

| Field type | Compatible field types |
|---|---|
| Text | Text, email, telephone, URL and textarea |
| Email | Text, email, telephone, URL and textarea |
| Telephone | Text, email, telephone, URL and textarea |
| URL | Text, email, telephone, URL and textarea |
| Textarea | Text, email, telephone, URL and textarea |
| Number | Number |
| Date | Date |
| Time | Time |
| Checkbox | Checkbox |
| Dropdown | Dropdowns with compatible options |
| Lookup | Independent field |
| Constant | Independent field |

The selected Form Filler field determines the input type and validation requirements.

The original website field type remains visible for reference.

Choose **New Form Filler field** to separate a previously shared field.

Fields with matching labels remain independent until explicitly linked.

Shared fields can span different detected website forms and tabs.

Changes to shared field settings apply to every destination using that field.

### Default values

Default values provide an initial value when a form is loaded or reset.

Users can change these values before filling the website.

Examples include a frequently used town, country or delivery method.

### Constants

Constants supply fixed values without requiring repeated entry.

Examples include a company name, country code or standard reference.

Use **Visible** to control whether the constant appears in Form Filler.

Hidden constants remain readable in the exported JSON. Do not use them to store passwords or other secrets.

### Dropdowns

Config Builder detects supported native dropdown options, including their underlying values and displayed labels.

Empty and disabled options are excluded.

Review the detected options and select a default where required.

Options can also be entered manually through the mapping editor using one value or `value=label` pair per line.

```text
NZ=New Zealand
AU=Australia
GB=United Kingdom
```

Shared dropdown fields must have compatible options.

### Edit a mapping

Click **Edit** to open the advanced mapping editor.

Available settings depend on the selected field type.

- Form name.
- Field label and identifier.
- Field type.
- Required status.
- Default value.
- Checkbox state.
- Constant value and visibility.
- Dropdown options.
- CSV lookup settings.
- Mapping group.
- Website CSS selectors.
- Inclusion status.

Enter one CSS selector per line when a mapping has multiple destinations.

Field identifiers must be unique within the generated form. Duplicate website destinations are rejected.

Click **Save Mapping** to update the current draft.

### Add a CSV lookup

Choose the `lookup` field type in the mapping editor.

For a form containing included fields named `street` and `suburb`, use the following example with a CSV containing `Street` and `Suburb` headers.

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

Include both destination fields in the same generated form.

The exported JSON contains the CSV reference and mappings. Load the actual CSV folder through Form Filler.

### Generated mapping

The **Generated mapping** overview updates automatically as fields are selected, edited, shared or separated.

It groups website destinations under their corresponding Form Filler fields.

The overview identifies the website field, website form and website tab where available.

Use it to check that each source field is connected to the intended destinations.

The overview is read-only. Make changes through the detected fields or mapping editor.

### Preview and export

1. Review the generated mapping.
2. Click **Preview JSON**.
3. Correct any reported validation errors.
4. Click **Export JSON**.
5. Save the configuration somewhere suitable.
6. Return to **Form Filler** and load the exported configuration.

Editing the draft clears an outdated JSON preview. Generate another preview to inspect the latest changes.

Config Builder combines the selected website destinations into a single Form Filler form.

Existing configurations containing multiple forms and custom workflows remain supported by Form Filler.

Config Builder creates new configurations. It does not currently import existing JSON files for editing.

**Exported JSON is unencrypted.**

It includes the full detected URL, including query strings and fragments, along with configured default values and constants.

Avoid URLs containing session tokens or private record details. Check exported files before sharing them.

Remembering a configuration encrypts a separate local copy and leaves the original exported file unchanged.

## Fill a website form

1. Open the website.
2. Launch **Web Form Filler** from Firefox's Extensions menu.
3. If a saved configuration does not open, click **Load Configuration** and select your JSON file.
4. If prompted, click **Connect** and grant website access.
5. If **Lookup Folder** appears, select the required CSV folder.
6. Choose a form if the configuration contains multiple forms.
7. Enter your details.
8. Click **Fill Form** or the required workflow button.
9. Review the populated website fields.

A single form is selected automatically.

Builder-generated configurations include two default buttons.

| Button | Behaviour |
|---|---|
| Clear | Reset the local form |
| Fill Form | Validate entries, populate website fields and focus the website tab |

Neither default button submits the website form.

Opening WebFormFiller does not run a workflow.

Custom workflows can interact with website buttons, including submit buttons. Review unfamiliar configurations before running them.

## Controls

| Control | Purpose |
|---|---|
| Config Builder | Create and export a configuration |
| Form Filler | Return to the main application |
| View Config | Inspect the loaded JSON |
| Config Overview | Review mappings, lookups and workflow actions |
| Help | Open the offline documentation |
| Theme | Switch between light and dark mode |
| Website Config | Load or replace a JSON configuration |
| Lookup Folder | Select the required CSV folder |
| Configuration Lock | Lock or unlock remembered settings |
| Auto-lock | Choose the inactivity timeout |
| Manage Password | Change the master password or replace the recovery key |
| Form | Choose a form |
| Connection | Check or establish the website connection |
| Remember Config | Save or remove an encrypted configuration |

**View Config** and **Config Overview** preserve entered form values.

## Website detection and tabs

WebFormFiller looks up remembered configurations by website origin.

An origin consists of the protocol, hostname and port.

Pages on the same origin share one remembered configuration, even when separate JSON files have been created for different pages.

Keep separate JSON backups when switching between configurations for the same website.

Connecting to a website also requires the configured path, query string and fragment to match.

Trailing slashes on the path are ignored.

For example, a configuration for `/order?id=101` will not connect to `/order?id=202`.

- Automatic restoration can load a configuration without opening a new website tab.
- A manual connection reuses the originating tab when it matches.
- Otherwise, the configured page opens in a new tab.
- An `open_tab` workflow step requests a new tab.
- A `navigate` workflow step must remain on the configured origin.

Detecting fields inside website tabs does not automatically create navigation steps for those tabs.

Websites that hide or dynamically load fields may require additional workflow actions.

## Forms and mappings

Configurations support the following features.

- Multiple forms and sections.
- Shared fields and multiple website destinations.
- Default values and constants.
- Required fields and validation.
- CSV lookups.
- Combined values.
- Named mapping groups.
- Native and searchable dropdowns.
- Website field events.
- Value verification.
- Custom workflow buttons.
- Multi-page workflows.

Two settings in the website or form `workflow` section control how population handles existing values.

Form settings override website settings.

| Setting | Default | Behaviour |
|---|---|---|
| `overwrite_existing` | `true` | Allow mapped values to replace existing website data |
| `skip_empty_values` | `true` | Skip empty or whitespace-only values |

By default, a blank input leaves the corresponding website field untouched.

Zero and `false` are valid values.

To deliberately send empty values, set `overwrite_existing` to `true` and `skip_empty_values` to `false`.

With overwriting disabled, a conflicting existing value can stop the population step.

If every mapping is skipped, the workflow reports **No fields available to populate.**

See the [Configuration Guide](CONFIGURATION.md) for JSON examples, field types, selectors, lookups and workflows.

## Remembering configurations

### First use

1. Load your JSON configuration and required CSV files.
2. Tick **Remember Config**.
3. Create and confirm a master password of at least 12 characters.
4. Choose **Copy key** or **Save as TXT**.
5. Store the recovery key privately.
6. Verify that you can retrieve the complete key.
7. Click **I have saved my key**.
8. Check for **Saved to encrypted storage**.

One master password and one current recovery key cover all remembered websites in the same Firefox profile.

### Returning to a website

Open the website and launch WebFormFiller.

Enter the master password if prompted.

WebFormFiller restores the saved JSON configuration and associated CSV copies.

Websites without remembered settings open in manual mode.

| Status | Meaning |
|---|---|
| No configuration loaded | Select a JSON file |
| Configuration not remembered | The configuration is loaded manually |
| Saved to encrypted storage | The configuration was saved locally |
| Restored from encrypted storage | The saved configuration was loaded |
| Configuration locked | Unlock storage to restore access |

### Updating JSON and CSV files

- Reloading JSON for the same origin reuses compatible CSV files.
- Switching origins clears the active lookups.
- Loading another configuration for a remembered origin can update its saved entry.
- If required CSV files are missing, select the correct folder to complete the update.
- Configurations without lookups hide the Lookup Folder control.
- Saving a configuration without lookups replaces previous lookup copies for that origin.
- Missing, duplicate or empty required CSV files are rejected.
- Unrelated files are ignored.

After editing an original CSV file, select its folder again to refresh the loaded and remembered copies.

To forget one website, unlock its configuration and untick **Remember Config**.

Your original files remain unchanged.

## Automatic locking

WebFormFiller can automatically lock remembered settings after a period of inactivity.

Choose the required timeout under **Configuration Lock**.

| Option | Behaviour |
|---|---|
| 5 minutes | Lock after 5 minutes of inactivity |
| 15 minutes | Lock after 15 minutes of inactivity |
| 30 minutes | Lock after 30 minutes of inactivity |
| 1 hour | Lock after 1 hour of inactivity |
| On browser restart | Remain unlocked until manually locked or Firefox restarts |

The default setting is **On browser restart**.

The selected preference is saved locally and applies across WebFormFiller tabs and browser sessions.

### Activity monitoring

Interaction with a visible WebFormFiller page restarts the inactivity timer.

Examples include typing, clicking, moving the pointer and scrolling.

Activity in Config Builder and Help also counts.

Browsing unrelated websites does not restart the timer.

Closing a WebFormFiller tab does not cancel an active inactivity timeout.

### When automatic locking occurs

WebFormFiller performs the following actions.

- Removes the encryption key from browser session storage.
- Locks remembered configurations.
- Clears loaded configurations and lookups across open Form Filler tabs.
- Clears active Form Filler entries.

**Unsaved form entries will be lost.**

Automatic locking preserves encrypted settings, original files and separate Config Builder drafts.

Values already populated on a website remain on that website.

Click **Unlock** and enter your master password to restore access to remembered settings.

Reload manually selected files where required.

## Master password and recovery

### Manual locking

Click **Lock** under Configuration Lock and confirm the warning.

Manual locking is available while storage is unlocked, including when the current configuration is not remembered.

It clears the active session across open Form Filler tabs.

Restarting Firefox also requires the master password to be entered again.

### Keeping your recovery key

The recovery key is displayed only when issued.

WebFormFiller cannot display it again later.

- **Copy key** places the key on the clipboard.
- **Save as TXT** downloads `WebFormFiller-Recovery-Key.txt`.
- **I have saved my key** becomes available after copying the key or starting a download.

The recovery key text file is unencrypted.

Verify that the complete key has been saved and keep it outside the project folder.

Anyone with the recovery key and access to the encrypted settings can reset the password and read the saved data.

Keep your original JSON and CSV files as backups.

A recovery key cannot restore deleted data or a lost Firefox profile.

### Changing your password

1. Unlock storage.
2. Click **Manage Password**.
3. Select **Change password**.
4. Enter your current password.
5. Enter and confirm the new password.

Saved configurations and the existing recovery key remain valid.

### Replacing a recovery key

1. Unlock storage.
2. Click **Manage Password**.
3. Select **Replace recovery key**.
4. Enter your current password.
5. Click **Replace key**.
6. Save the replacement key.

The previous recovery key stops working immediately.

### Forgotten password

#### With a recovery key

1. Click **Forgot password?**
2. Select **Use recovery key**.
3. Paste your recovery key.
4. Enter and confirm a new master password.
5. Click **Recover**.
6. Save the replacement recovery key.

Recovery preserves remembered configurations and lookups.

The previous recovery key stops working.

#### Without a recovery key

**Reset permanently deletes remembered settings for every website in the current Firefox profile.**

This includes encrypted configurations, saved CSV copies, password settings and automatic locking preferences.

Original files remain untouched.

1. Click **Forgot password?**
2. Select **Reset without key**.
3. Type `RESET`.
4. Click **Delete all saved settings**.
5. Reload your original files and configure remembered settings again.

## Encryption and privacy

WebFormFiller uses the browser's Web Crypto API.

| Component | Implementation |
|---|---|
| Data encryption | AES-256-GCM |
| Password key derivation | PBKDF2-SHA-256 |
| Derivation iterations | 600,000 |
| Salt | Random 128-bit value |
| Encryption IV | Random 96-bit value per encryption |
| Recovery key | Random 256-bit value encoded as Base64 |
| Persistent storage | Firefox `storage.local` |
| Unlocked session | Firefox `storage.session` |

The master password and recovery key independently protect the same data encryption key.

Remembered JSON configurations, filenames and CSV contents are encrypted.

Website origins remain visible so the extension can locate remembered entries before unlocking.

The unlocked data encryption key is held in browser session storage.

WebFormFiller does not retain the master password or a readable recovery key in extension storage.

Configuration processing and CSV lookups take place locally.

Theme and automatic locking preferences are stored locally.

WebFormFiller keeps no history of entered form values and includes no analytics or telemetry.

Both documentation guides are included with the extension and can be read offline.

External links and sample downloads require internet access.

**Websites can read populated fields before submission.**

Use trusted configurations on websites you are authorised to access.

## Permissions

| Permission | Purpose |
|---|---|
| `activeTab` | Temporary access to the selected tab |
| `alarms` | Manage automatic locking and inactivity timeouts |
| `scripting` | Detect website fields and execute configured website interactions |
| `tabs` | List website tabs and manage connections |
| `storage` | Store encrypted configurations, preferences and session information |
| Optional HTTP/HTTPS host access | Request access to websites selected for detection or filling |

## Testing the extension

### Temporary installation

1. Download and extract the repository using **Code → Download ZIP**.
2. Open `about:debugging` in Firefox.
3. Select **This Firefox**.
4. Click **Load Temporary Add-on…**.
5. Select the project's `manifest.json` or an unsigned extension ZIP from `dist/`.

Temporary add-ons are removed when Firefox restarts.

After editing source files, close the application tab, click **Reload** beside the extension and launch it again.

### Check Config Builder

1. Open the [RoboForm test page](https://www.roboform.com/filling-test-all-fields).
2. Launch Config Builder.
3. Detect the website fields.
4. Expand and collapse the detected groups.
5. Review the recommended fields.
6. Configure a dropdown and default value.
7. Link compatible website fields to a shared Form Filler field.
8. Configure a constant.
9. Review the generated mapping.
10. Preview and export the JSON.
11. Load the exported configuration in Form Filler.
12. Enter fictional details and click **Fill Form**.
13. Verify the website fields.

### Supplied examples

1. Open the [RoboForm test page](https://www.roboform.com/filling-test-all-fields).
2. Launch WebFormFiller.
3. Load `config-sample/roboFormChristchurchConfig.json`.
4. Grant website access if requested.
5. Select the `lookups-sample/` folder.
6. Enter sample data in **Customer Details**.
7. Type `123 Riccarton Road` into **Street Address**.
8. Choose a suggestion.
9. Verify the suburb, city and postcode.
10. Click **Fill Form** and review the website fields.
11. Return to WebFormFiller to test **Clear** and **Open New Tab**.

The sample Fill Form workflow does not submit the website form.

Reload the same JSON to check that the lookup remains available.

Load `config-sample/roboFormNoLookupConfig.json` to check that the Lookup Folder control disappears.

Both examples share one remembered website entry. Switching samples can replace the saved configuration.

### Automatic locking tests

Use a separate Firefox test profile with disposable sample data.

1. Remember a sample configuration.
2. Set automatic locking to **5 minutes**.
3. Open a second Form Filler tab.
4. Enter sample values.
5. Leave WebFormFiller inactive until the timeout expires.
6. Verify that both Form Filler tabs lock.
7. Unlock storage and verify that the saved configuration remains available.
8. Repeat the test while interacting with WebFormFiller to verify that activity extends the timeout.
9. Change the timeout and verify that the preference is retained.
10. Select **On browser restart** and verify manual locking.

### Password and recovery tests

1. Remember a sample configuration and save the recovery key.
2. Reopen WebFormFiller from the same website.
3. Check automatic restoration.
4. Change the master password.
5. Lock storage and verify that the new password works.
6. Recover access with the original recovery key.
7. Save the replacement key.
8. Verify that the configuration and lookups still work.
9. Test **Reset without key** last.

Reset deletes all remembered entries in the test profile.

### Automated tests

Run the test suite from the project root using Node.js 24.

```bash
node --test
```

No npm installation is required.

Automated tests use simulated browser functionality. Website interaction, permissions, visual layout and automatic locking should also be checked in Firefox.

## Building the add-on

Run the appropriate command from the project root.

| Platform | Command |
|---|---|
| Windows | `python PythonFiles/Build-Addon.py` |
| Linux | `python3 PythonFiles/Build-Addon.py` |

The packaging script reads the version from `manifest.json`.

For version 1.1.3, the generated package is located at `dist/WebFormFiller-1.1.3.zip`.

Building the same version again overwrites its unsigned package.

### Build privacy

The packaging script does not read your Firefox profile or extension storage.

The package includes the following files and directories.

- `manifest.json`
- `index.html`
- `README.md`
- `USER_GUIDE.md`
- `CONFIGURATION.md`
- `LICENSE`
- `css/`
- `extension/`
- `js/`
- `images/favicon/optimized/`
- `images/icons/optimized/`

Example configurations and sample CSV files are available in the source repository and excluded from the extension package.

Keep recovery keys, private configurations and customer records outside the repository.

Review the printed file list before publishing.

### Signing your own extension

1. For an independent copy, set a unique `browser_specific_settings.gecko.id` in `manifest.json`.
2. Build the unsigned ZIP.
3. Sign in to the [Mozilla Add-on Developer Hub](https://addons.mozilla.org/developers/).
4. Start a submission and choose **On your own** for unlisted distribution.
5. Upload the ZIP and complete the review requirements.
6. Download the signed `.xpi` when available.
7. Install it through `about:addons`.

For updates, retain the extension ID, increment the manifest version, rebuild and submit the new version.

## Project structure

| Path | Contents |
|---|---|
| `index.html` | Application entry point |
| `manifest.json` | Extension settings, permissions and version |
| `README.md` | Project overview and installation |
| `USER_GUIDE.md` | Offline user documentation |
| `CONFIGURATION.md` | JSON configuration and workflow documentation |
| `js/core/` | Configuration, encryption, storage, lookups, workflows and shared functionality |
| `js/pages/` | Form Filler, Config Builder, configuration viewer, overview and help |
| `js/panes/` | Interface components, field detection, mapping editor, password management and forms |
| `extension/` | Background processing, automatic locking, field detection and website interactions |
| `css/` | Application styling, themes and responsive layouts |
| `images/` | Application icons and images |
| `config-sample/` | Example JSON configurations |
| `lookups-sample/` | Example CSV lookup data |
| `PythonFiles/` | Build and image optimisation utilities |
| `dist/` | Unsigned extension packages |

## Limitations

- Website changes may require updated CSS selectors.
- Dynamic forms may require the website tab to be active.
- Fields loaded after detection may require another scan.
- Some website controls require manual configuration.
- Disabled, read-only, hidden and password controls are excluded from normal field detection.
- Embedded iframe and shadow DOM fields are unsupported.
- Searchable dropdowns require compatible input, option and selected-value selectors.
- Detecting website tabs does not automatically generate navigation workflows.
- Config Builder generates a single Form Filler form per exported configuration.
- Existing JSON configurations cannot currently be imported into Config Builder for editing.
- Multi-page workflows must remain within the configured origin and match authorised pages.
- Only one remembered configuration is stored per website origin.

## Development

WebFormFiller uses HTML, CSS, JavaScript modules, WebExtensions Manifest V3, Web Crypto, JSON and CSV.

The extension requires no external JavaScript libraries.

| Tool | Purpose |
|---|---|
| Firefox | Extension development and testing |
| Node.js | Automated tests |
| Python 3 | Extension packaging |
| Pillow | Optional image optimisation |

The packaging utility requires no additional Python packages.

## Lookup Data Attribution

`christchurchStreets.csv` is derived from Christchurch City Council's
[Street Address Full (OpenData)](https://opendata-christchurchcity.hub.arcgis.com/datasets/ChristchurchCity::street-address-full-opendata/explore)
dataset, licensed under [Creative Commons Attribution 4.0 International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/).

The dataset has been filtered, deduplicated and reformatted for WebFormFiller.

## Author

**Nigel Galbraith**

[GitHub](https://github.com/nigelgalbraith/) | [LinkedIn](https://www.linkedin.com/in/nigel-galbraith/)