# WebFormFiller

WebFormFiller is a lightweight, configurable Firefox desktop extension
for filling web forms using JSON configurations, CSV lookups and
custom workflows.

Designed to simplify repetitive data entry by allowing information
to be entered once and automatically populated across multiple
website fields.

WebFormFiller opens in a separate browser tab, allowing users to
work independently of the target website.

Optional encrypted local storage allows website configurations and
associated CSV lookups to be remembered and automatically restored
when revisiting a website.

## Installation

1. Open the [Releases](../../releases/latest) page.
2. Download the latest signed `.xpi` file under **Assets**.
3. Open Firefox and navigate to `about:addons`.
4. Click the gear icon and select **Install Add-on From File…**
5. Select the downloaded `.xpi` file and confirm installation.

Web Form Filler is a Mozilla-signed, unlisted Firefox extension.

No Mozilla account is required for installation.

## Distribution

- `dist/` — Unsigned ZIP packages for Mozilla submission.
- GitHub Releases — Signed `.xpi` packages ready for installation.

## Features

### Website Configuration

- Configuration-driven form generation.
- Multiple forms per website configuration.
- Automatic website detection.
- Automatic restoration of remembered configurations.
- Reuse of existing website tabs when the configured page matches.
- Manual configuration loading and replacement.
- Local JSON configurations and CSV lookup files.
- Automatic lookup control visibility.
- Read-only JSON configuration viewer.
- Structured configuration overview.
- Dedicated configuration help.

### Form Management

- CSV autocomplete and field population.
- Multiple destination field mapping.
- Named mapping groups for forms with multiple tabs or sections.
- Combined field values using templates.
- Configurable default and constant values.
- Input validation.
- Configurable workflow buttons.
- Sequential workflow execution.
- Automatic website tab switching.
- Native and searchable dropdown selection.
- Field population with focus, input, change and blur events.
- Website field value verification.
- Configurable overwriting of existing website values.
- Persistent website connections during the browser session.

### Security and Storage

- Optional encrypted local configuration storage.
- Encrypted storage of associated CSV lookup data.
- AES-256-GCM encryption.
- PBKDF2-SHA-256 key derivation.
- Master password protection.
- Browser session unlocking.
- Manual configuration locking.
- Independent remembered settings for each website origin.
- Removal of remembered configurations without deleting original files.
- Manual operation without requiring a master password.

### General

- Separate application and website tabs.
- Light and dark mode.
- No external JavaScript libraries required.
- No external database required.
- No local web server required.
- No analytics or telemetry.

## Navigation

| Control | Purpose |
|---------|---------|
| View Config | Display the loaded JSON configuration |
| Config Overview | Inspect mappings, lookup settings and button actions |
| Config Help | Open the configuration guide |
| Theme | Switch between light and dark mode |

View Config and Config Overview are available once a
configuration has been loaded.

The configuration inspection dialogues do not reset or modify
entered form values.

## Configuration Controls

| Control | Purpose |
|---------|---------|
| Website Config | Load or replace a website JSON configuration |
| Lookup Folder | Select a folder containing CSV lookup files |
| Configuration Lock | Lock or unlock encrypted settings |
| Form | Select an available form |
| Connection | Display the current website connection status |
| Remember Config | Enable or disable encrypted configuration storage |

The Lookup Folder control is automatically hidden when no lookup
fields are configured.

The Configuration Lock button remains visible and is disabled
when unavailable.

## Getting Started

WebFormFiller runs directly as a Firefox desktop extension.

No Python server or local web server is required.

### 1. Open a website

1. Navigate to the website you want to populate.
2. Open the Firefox Extensions menu.
3. Select **Web Form Filler**.

WebFormFiller opens in a separate tab and identifies the
originating website.

If a remembered configuration exists, WebFormFiller attempts
to restore it automatically.

Otherwise, the manual configuration interface is displayed.

### 2. Load a configuration

1. Click **Load Configuration**.
2. Select the required JSON configuration file.
3. If website access is required, click **Connect**.
4. Grant the requested website permission.
5. If required, click **Select Lookup Folder**.
6. Select the folder containing the required CSV files.
7. Select the appropriate form.

WebFormFiller reuses the originating website tab when it matches
the configured page.

If the originating tab does not match, a manual connection can
open the configured website in another tab.

### 3. Populate a website

1. Enter the required information.
2. Select any applicable lookup suggestions.
3. Run the configured workflow.
4. Review the populated website fields.
5. Complete any remaining website operations.

Opening WebFormFiller does not automatically execute a workflow.

## Remember Configuration

Remember Configuration is optional.

Users can continue loading configurations and CSV files manually
without creating a master password.

### Remembering a website

1. Load the required JSON configuration.
2. Load the associated CSV lookup folder if required.
3. Tick **Remember Config**.
4. Create and confirm a master password when prompted.
5. Confirm that the configuration has been saved.

The JSON configuration and referenced CSV lookup contents are
encrypted and stored locally within Firefox.

Configurations without CSV lookups are supported.

One master password is used for all remembered websites within
the current Firefox profile.

### Revisiting a remembered website

1. Open the website in Firefox.
2. Launch WebFormFiller.
3. Enter the master password if requested.

WebFormFiller automatically restores the remembered configuration
and its associated lookup files.

The website connection is established automatically when the
current page matches the configured page and the required
permissions are available.

### Configuration Status

| Status | Description |
|--------|-------------|
| No configuration loaded | No website configuration is currently loaded |
| Configuration not remembered | The configuration is loaded manually |
| Saved to encrypted storage | The configuration has been encrypted and saved |
| Restored from encrypted storage | The configuration has been automatically restored |
| Configuration locked | The encrypted configuration requires unlocking |

### Updating a remembered configuration

To replace a remembered JSON configuration:

1. Click **Load Configuration**.
2. Select the replacement JSON configuration for the same website.
3. Reselect the lookup folder if required.

To update remembered CSV lookup data:

1. Update the original CSV files.
2. Click **Select Lookup Folder**.
3. Select the updated lookup folder.

When Remember Config is enabled, the encrypted copy is updated
following successful loading and saving.

Changes made directly to original files are not automatically
reflected in remembered copies.

Each website origin supports one remembered configuration.
Website origins are identified by protocol, hostname and port.

### Forgetting a configuration

1. Unlock the remembered configuration if required.
2. Untick **Remember Config**.

The encrypted configuration and associated saved CSV lookup
contents are removed from extension storage.

The original JSON and CSV files remain unchanged.

## Master Password

A master password is required the first time Remember Config
is enabled.

### Password Requirements

- Minimum length of 15 characters.
- Password confirmation is required during creation.
- One master password covers all remembered websites.
- The extension does not save the master password itself.

### Unlocking

After successfully entering the master password, encrypted
settings remain accessible for the current Firefox session.

Additional configurations can be remembered and restored without
re-entering the password while storage remains unlocked.

Closing an individual WebFormFiller tab does not lock storage.

After Firefox is completely closed and restarted, the master
password is required again to access remembered settings.

### Locking

Click **Lock** to manually lock encrypted settings.

Locking removes the session encryption key and clears loaded
configuration and lookup data across open WebFormFiller tabs.

Complete any unfinished data entry before locking.

Click **Unlock** and enter the master password to restore the
remembered configuration.

### Forgotten Passwords

WebFormFiller cannot recover a forgotten master password.

There is currently no built-in password reset facility.

Keep secure copies of all original JSON configurations and
CSV lookup files.

## Encryption

WebFormFiller uses the browser's built-in Web Crypto API.

| Component | Implementation |
|-----------|----------------|
| Encryption | AES-256-GCM |
| Key derivation | PBKDF2 |
| Hash algorithm | SHA-256 |
| Key derivation iterations | 600,000 |
| Salt | Random 128-bit salt |
| Encryption IV | Random 96-bit IV per encryption |
| Persistent storage | Firefox storage.local |
| Session key storage | Firefox storage.session |

Remembered JSON configurations, filenames and referenced CSV
contents are encrypted before being written to persistent storage.

Website origins remain visible in local storage so WebFormFiller
can identify remembered websites before unlocking.

The derived encryption key is retained in browser session storage
while unlocked.

Encryption applies to remembered copies. Original JSON and CSV
files remain unchanged.

## Configuration Guide

See the [Configuration Guide](CONFIGURATION.md) for instructions
on creating and customising website configurations.

The guide covers:

- Configuration structure.
- Supported field types.
- Default and constant values.
- CSS selectors, field mappings and mapping groups.
- CSV lookups.
- Workflow actions, including tab switching and searchable dropdowns.
- Complete working examples.

Configurations and lookup datasets can be modified independently
of the extension without rebuilding or reinstalling it.

## Testing the Extension

### 1. Download the repository

1. On GitHub, select **Code → Download ZIP**.
2. Extract the archive.
3. Locate the packaged extension in the `dist/` folder.

### 2. Load the temporary Firefox add-on

1. Open Firefox and enter `about:debugging`.
2. Select **This Firefox**.
3. Click **Load Temporary Add-on…**.
4. Select the ZIP package from the `dist/` folder.
5. Open the Extensions menu and select **Web Form Filler**.

Temporary add-ons are removed when Firefox restarts.

### 3. Test with the supplied Christchurch example

1. Click **Load Configuration**.
2. Select `config-sample/RoboFormChristchurchConfig.json`.
3. If website access is required, click **Connect** and grant permission.
4. Click **Select Lookup Folder** and select the `lookups-sample` folder.
5. Select **Customer Details** if it is not already selected.
6. Enter some example customer details.
7. Type `123 Riccarton Road` into Street Address and select a suggestion.
8. Verify that the suburb, city and postcode are populated.
9. Click **Fill Form** and check the populated website fields.
10. Return to WebFormFiller and test **Clear**.

The supplied example does not submit the website form.

### 4. Test without CSV lookups

Load the following configuration:

`config-sample/RoboFormNoLookupConfig.json`

The Lookup Folder control should automatically disappear.

Both supplied configurations use the same RoboForm website origin
and therefore share one remembered configuration entry.

### 5. Test remembered configurations

1. Load a sample configuration.
2. Load the CSV lookup folder if required.
3. Tick **Remember Config**.
4. Create a master password using test credentials.
5. Confirm that the configuration has been saved.
6. Close the WebFormFiller application tab.
7. Return to the configured website.
8. Launch WebFormFiller again.
9. Confirm that the configuration and lookups are restored.
10. Click **Lock**.
11. Click **Unlock** and enter the master password.
12. Untick **Remember Config** to remove the saved configuration.

Use sample data when testing or demonstrating the extension.

### Testing from source

The extension can also be loaded directly from the source files.

1. Open `about:debugging` in Firefox.
2. Select **This Firefox**.
3. Click **Load Temporary Add-on…**.
4. Select `manifest.json` from the project root.

After modifying source files, close the application tab,
click **Reload** beside the extension and launch it again.

For troubleshooting, use **F12 → Console** in the application
tab or **Inspect** beside the extension on the debugging page.

## Building the Add-on

The repository includes a Python utility that generates a
clean Firefox extension package.

From the project root, run the appropriate command.

### Windows

```powershell
python PythonFiles/Build-Addon.py
```

### Linux

```bash
python3 PythonFiles/Build-Addon.py
```

The build utility:

- Reads the version from `manifest.json`.
- Collects the required extension files and directories.
- Includes the README and licence.
- Compresses the collected files into a ZIP archive.
- Saves the generated package in the `dist/` folder.
- Displays the build progress and final package information.

The generated package uses the following naming format:

`WebFormFiller-<version>.zip`

Python 3 is required for rebuilding the distribution package.
No additional Python libraries are required.

The generated ZIP is unsigned and can be loaded as a temporary
add-on or submitted to Mozilla for signing.

### Build Privacy

The build utility collects files directly from the project
directory.

It does not access the Firefox profile or browser storage.

The following information is not collected from Firefox during
the build process:

- Master passwords.
- Session encryption keys.
- Remembered website configurations.
- Remembered CSV lookup contents.
- Entered form values.
- Browser passwords.
- Browser history.
- Website session cookies.

Sample configurations, sample lookups, Python utilities and
original images are excluded from the generated package.

The configuration guide is accessed directly from GitHub
and does not need to be packaged.

Keep private configurations and customer information outside
the repository.

The build utility includes all files within its configured
source directories. Review the displayed file list before
publishing a distribution package.

## Signing Your Own Extension

Permanent installation in standard Firefox requires a
Mozilla-signed `.xpi` file.

If signing your own independent copy:

1. Set a unique `browser_specific_settings.gecko.id` in `manifest.json`.
2. Build the extension ZIP.
3. Sign in to the [Mozilla Add-on Developer Hub](https://addons.mozilla.org/developers/).
4. Start a new submission and select **On your own**.
5. Upload the ZIP and complete the submission requirements.
6. Download the signed `.xpi` file when available.
7. Install the signed extension using `about:addons`.

Mozilla may require additional review or changes before signing.

For subsequent source-code updates, retain the same extension ID,
increment the manifest version, rebuild and submit a new version.

## Project Structure

```text
WebFormFiller/
├── index.html
├── manifest.json
├── README.md
├── CONFIGURATION.md
├── LICENSE
├── config-sample/
│   ├── RoboFormChristchurchConfig.json
│   └── RoboFormNoLookupConfig.json
├── lookups-sample/
│   └── ChristchurchStreets.csv
├── css/
│   └── style.css
├── js/
│   ├── app.js
│   ├── themeToggle.js
│   ├── core/
│   │   ├── appShell.js
│   │   ├── configManager.js
│   │   ├── eventBus.js
│   │   ├── fieldMapper.js
│   │   ├── helpers.js
│   │   ├── lookupManager.js
│   │   ├── pageLifecycle.js
│   │   ├── pageRuntime.js
│   │   ├── sharedState.js
│   │   ├── storageManager.js
│   │   └── workflowManager.js
│   ├── pages/
│   │   ├── formPage.js
│   │   ├── configViewerPage.js
│   │   ├── configOverviewPage.js
│   │   └── configHelpPage.js
│   └── panes/
│       ├── navigationPane.js
│       ├── websiteSelectionPane.js
│       ├── passwordPane.js
│       ├── formSectionPane.js
│       ├── workflowPane.js
│       ├── fieldMappingPane.js
│       ├── lookupOverviewPane.js
│       ├── buttonActionPane.js
│       ├── statusPane.js
│       └── footerPane.js
├── extension/
│   ├── background.js
│   └── content.js
├── images/
│   ├── favicon/
│   └── icons/
├── PythonFiles/
│   ├── Image-Optimizer.py
│   └── Build-Addon.py
└── dist/
    └── WebFormFiller-<version>.zip
```

The sample folders provide working examples of website
configurations and CSV lookup data.

The Python utilities are used for development and packaging only.

## Privacy and Permissions

| Permission | Purpose |
|------------|---------|
| activeTab | Temporary access to the selected browser tab |
| scripting | Execute configured website interactions |
| tabs | Identify, open and manage website tabs |
| storage | Store encrypted configurations and browser session information |
| Optional HTTP/HTTPS host access | Request permission for configured websites |

### Local Data Processing

- Configuration and lookup files are processed locally.
- Remembered configuration and lookup contents are encrypted locally.
- The master password is not saved by the extension.
- The derived encryption key is held in browser session storage while unlocked.
- Website origins are stored to support automatic detection.
- Form values are held in memory during use.
- The application does not maintain a history of entered information.
- Theme preferences are stored locally.
- Configuration inspection is performed locally.
- The Config Help control opens a public GitHub document.
- No external database is required.
- No analytics or telemetry are included.

Information populated into a website is available to that website
and may be processed before the form is submitted.

Website information is subject to the destination website's own
processing and privacy practices.

Only use trusted configurations and websites you are authorised
to interact with.

Review populated information before saving or submitting forms.

The populate action fills fields without submitting the form.
Other configured workflow actions can explicitly submit forms.

## Limitations

- Website changes may require updated CSS selectors.
- Some JavaScript-controlled fields may require additional handling.
- Searchable dropdowns require compatible input, option and selected-value selectors.
- Dynamic website forms may require the target browser tab to be active.
- Embedded iframe and shadow DOM fields are currently unsupported.
- Multi-page workflows must remain within the configured website origin.
- Website-specific validation and access restrictions still apply.
- Remembered configurations are specific to the current Firefox profile.
- Each website origin supports one remembered configuration.
- Updated local files must be reloaded to update remembered copies.
- Forgotten master passwords cannot currently be recovered.

## Development

WebFormFiller uses the following technologies:

- HTML5
- CSS3
- JavaScript ES Modules
- WebExtensions Manifest V3
- Web Crypto API
- Firefox Storage API
- JSON configuration files
- CSV lookup datasets

Python 3 is required only when using the optional build and
image optimisation utilities.

Pillow is required for image optimisation only.

The extension itself runs without Python, external JavaScript
libraries or a local server.

## Lookup Data Attribution

ChristchurchStreets.csv is derived from Christchurch City Council's
[Street Address Full (OpenData)](https://opendata-christchurchcity.hub.arcgis.com/datasets/ChristchurchCity::street-address-full-opendata/explore)
dataset.

Licensed under [Creative Commons Attribution 4.0 International
(CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/).

The original dataset has been filtered, deduplicated and reformatted
for use with WebFormFiller.

## Author

**Nigel Galbraith**

[GitHub](https://github.com/nigelgalbraith/) |
[LinkedIn](https://www.linkedin.com/in/nigel-galbraith/)