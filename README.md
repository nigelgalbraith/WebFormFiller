# WebFormFiller

A lightweight, configurable Firefox extension for filling web forms
using JSON configurations, CSV lookups and custom workflows.

Designed to simplify repetitive data entry by allowing information
to be entered once and automatically populated across multiple
website fields.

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

- Configuration-driven form generation.
- Multiple forms per website configuration.
- Local JSON configurations and CSV lookup files.
- Automatic connection to the configured website.
- CSV autocomplete and field population.
- Automatic lookup control visibility.
- Multiple destination field mapping.
- Named mapping groups for forms with multiple tabs or sections.
- Combined field values using templates.
- Configurable default and constant values.
- Input validation.
- Configurable workflow buttons.
- Sequential workflow execution and automatic website tab switching.
- Native and searchable dropdown selection.
- Field population with focus, input, change and blur events and value verification.
- Configurable overwriting of existing website values.
- Persistent website connections during the browser session.
- Read-only JSON configuration viewer.
- Structured configuration overview.
- Dedicated configuration help.
- Light and dark mode.
- No external JavaScript libraries required.

## Navigation

| Control | Purpose |
|---------|---------|
| View Config | Display the loaded JSON configuration |
| Config Overview | Inspect mappings, lookup settings and button actions |
| Config Help | Open the configuration guide |
| Theme | Switch between light and dark mode |

View Config and Config Overview are available once a
configuration has been loaded.

The configuration inspection dialogs do not reset or modify
entered form values.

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

## Getting Started

WebFormFiller runs directly as a Firefox desktop extension.
No Python server or local web server is required.

### 1. Download the repository

1. On GitHub, select **Code → Download ZIP**.
2. Extract the archive.
3. Locate the packaged extension in the `dist/` folder.

### 2. Load the Firefox add-on

1. Open Firefox and enter `about:debugging`.
2. Select **This Firefox**.
3. Click **Load Temporary Add-on…**.
4. Select the ZIP package from the `dist/` folder.
5. Open the Extensions menu and select **Web Form Filler**.

Temporary add-ons are removed when Firefox restarts.

### 3. Test with the supplied example

1. Click **Load Configuration**.
2. Select `config-sample/RoboFormChristchurchConfig.json`.
3. If website access is required, click **Connect** and grant permission.
4. Click **Select Lookup Folder** and select the `lookups-sample` folder.
5. Select **Customer Details** if it is not already selected.
6. Enter some example customer details.
7. Type `123 Riccarton Road` into Street Address and select a suggestion.
8. Verify that the suburb, city and postcode are populated.
9. Click **Fill Form** and check the populated website fields.
10. Return to Web Form Filler and test **Clear**.

The supplied example does not submit the website form.

Workflows can also fill multiple website form tabs by selecting
each tab, waiting for its fields and populating a named mapping
group. Activate the target browser tab before filling dynamic
forms to allow their JavaScript to process field changes.

Review populated information before saving manually. Submission
is not performed by the populate action; other configured website
actions can explicitly submit a form.

To test without a CSV lookup, load
`config-sample/RoboFormNoLookupConfig.json`.

The Lookup Folder control is automatically hidden when
no lookup fields are configured.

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

From the project root, run:

Linux:

```bash
python3 PythonFiles/Build-Addon.py
```

Windows:

```powershell
python PythonFiles/Build-Addon.py
```

The build utility:

- Reads the version from `manifest.json`.
- Collects the required extension files and directories.
- Includes the README and licence.
- Compresses the collected files into a ZIP archive.
- Saves the generated package in the `dist/` folder.
- Displays the build progress and final package information.

Sample configurations, sample lookups, Python utilities and
original images are excluded from the generated package.

The configuration guide is accessed directly from GitHub
and does not need to be packaged.

Python 3 is required for rebuilding the distribution package.
No additional Python libraries are required.

The generated ZIP is unsigned and can be loaded as a temporary
add-on or submitted to Mozilla for signing.

## Signing Your Own Extension

Permanent installation in standard Firefox requires a
Mozilla-signed `.xpi` file.

If signing your own independent copy:

1. Set a unique `browser_specific_settings.gecko.id` in
   `manifest.json`.
2. Build the extension ZIP.
3. Sign in to the
   [Mozilla Add-on Developer Hub](https://addons.mozilla.org/developers/).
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
│   ├── pages/
│   │   ├── formPage.js
│   │   ├── configViewerPage.js
│   │   ├── configOverviewPage.js
│   │   └── configHelpPage.js
│   └── panes/
│       ├── navigationPane.js
│       ├── websiteSelectionPane.js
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
    └── WebFormFiller-1.1.0.zip
```

The `dist/` folder contains the generated Firefox extension package.

The sample folders provide working examples of website
configurations and CSV lookup data. They are not runtime
dependencies.

The Python utilities are used for development and packaging only.

## Privacy and Permissions

| Permission | Purpose |
|------------|---------|
| activeTab | Temporary access to the selected browser tab |
| scripting | Execute configured website interactions |
| tabs | Locate, open and manage the configured website tab |
| storage | Maintain website connections during the browser session |
| Optional HTTP/HTTPS host access | Request permission for configured websites |

- Configuration and lookup files are processed locally.
- Keep private website configurations and customer lookup data
  outside the public repository.
- Form values are held in memory during use.
- The application does not maintain a history of entered information.
- Theme preferences are stored locally.
- Configuration inspection is performed locally.
- The Config Help control opens a public GitHub document.
- No external database is required.
- No analytics or telemetry are included.

Information populated into a website is subject to that website's
own processing and privacy practices.

Only use trusted configurations and websites you are authorised
to interact with.

## Limitations

- Website changes may require updated CSS selectors.
- Some JavaScript-controlled fields may require additional handling.
- Searchable dropdowns require selectors for their input, options
  and selected value. Not all custom dropdowns use compatible controls.
- Dynamic website forms may require the target browser tab to be
  active while data is populated.
- Embedded iframe and shadow DOM fields are currently unsupported.
- Multi-page workflows may require additional URL matching support.
- Website-specific validation and access restrictions still apply.

## Development

WebFormFiller uses the following technologies:

- HTML5
- CSS3
- JavaScript ES Modules
- WebExtensions Manifest V3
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
for use with Web Form Filler.

## Author

**Nigel Galbraith**

[GitHub](https://github.com/nigelgalbraith/) |
[LinkedIn](https://www.linkedin.com/in/nigel-galbraith/)