# WebFormFiller

A lightweight, configurable Firefox extension for filling web forms using JSON configurations, CSV lookups and custom workflows.

Designed to simplify repetitive data entry by allowing information to be entered once and automatically populated across multiple website fields.

## Installation

1. Open the [Releases](../../releases/latest) page.
2. Download the latest signed `.xpi` file under **Assets**.
3. Open Firefox and navigate to `about:addons`.
4. Click the gear icon and select **Install Add-on From File…**
5. Select the downloaded `.xpi` file and confirm installation.

Web Form Filler is a Mozilla-signed, unlisted Firefox extension. No Mozilla account is required for installation.

## Distribution

- `dist/` — Unsigned ZIP packages for Mozilla submission.
- GitHub Releases — Signed `.xpi` packages ready for installation.

## Features

- Configuration-driven form generation.
- One external JSON configuration per website, supporting multiple forms.
- Dynamic pane-based interface.
- Light and dark mode.
- Automatic connection to the configured website.
- CSV autocomplete and lookup functionality.
- Automatic hiding of lookup folder selection when no lookup fields are configured.
- Multiple destination field mapping.
- Combined field values using templates.
- Configurable default and fixed values.
- Input validation.
- Configurable workflow buttons.
- Sequential workflow execution.
- Configurable overwriting of existing website field values.
- Persistent website connections during the browser session.
- Local configuration and lookup files.
- No external JavaScript libraries required.

## Getting Started

WebFormFiller runs directly as a Firefox desktop extension. No Python server, local web server or external JavaScript libraries are required.

### 1. Download the repository

1. On GitHub, select **Code → Download ZIP**.
2. Extract the archive.
3. Locate the packaged extension in the `dist/` folder.

### 2. Load the Firefox add-on

1. Open Firefox and enter `about:debugging` in the address bar.
2. Select **This Firefox**.
3. Click **Load Temporary Add-on…**.
4. Select `dist/WebFormFiller-1.0.3.zip`.
5. Open the Extensions menu and select **Web Form Filler**.

The package filename may vary depending on the current version.

Temporary add-ons are removed when Firefox restarts.

### 3. Test with the supplied example

1. Click **Load Configuration**.
2. Select `config-sample/RoboFormChristchurchConfig.json`.
3. If website access is required, click **Connect** and grant Firefox permission.
4. Click **Select Lookup Folder** and select the `lookups-sample` folder.
5. Select **Customer Details** if it is not already selected.
6. Enter some example customer details.
7. Type `123 Riccarton Road` into Street Address and select a suggested address.
8. Verify that the suburb, city and postcode are populated.
9. Click **Fill Form** and check the populated fields in the RoboForm tab.
10. Return to Web Form Filler and test **Clear**.

The example does not submit the website form.

To test without a CSV lookup, load `config-sample/RoboFormNoLookupConfig.json`. The Lookup Folder row is hidden automatically, and address fields can be entered manually.

### Testing from source

For development and testing, the extension can also be loaded directly from the source files without building a distribution package.

1. Open `about:debugging` in Firefox.
2. Select **This Firefox**.
3. Click **Load Temporary Add-on…**.
4. Select `manifest.json` from the project root.

After modifying source files, close the application tab, click **Reload** beside the extension and launch it again.

For troubleshooting, use **F12 → Console** in the application tab or **Inspect** beside the extension on the debugging page.

### Building the add-on

The repository includes a Python utility that generates a clean extension package.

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

Sample configurations, sample lookups, Python utilities and original images are excluded from the generated package.

Python is only required when rebuilding the distribution package. No additional Python libraries are required.

The generated ZIP is unsigned and can be loaded as a temporary add-on or submitted to Mozilla for signing.

## Permanent Firefox Installation (Optional)

A permanent installation in standard Firefox requires a Mozilla-signed `.xpi` file. You can have your own copy signed without listing it publicly. Temporary testing does not require signing.

### 1. Set an extension ID

If signing your own independent copy, edit `browser_specific_settings.gecko.id` in `manifest.json` to a unique ID, for example `webformfiller@alex-example.github.io`. Keep the same ID for future updates. The original project ID can be retained when testing temporarily.

The manifest declares no data collection. Review [Mozilla's data declaration requirements](https://extensionworkshop.com/documentation/develop/firefox-builtin-data-consent/) if you change how the extension collects or transmits data.

### 2. Package the extension

Use the generated ZIP package located in the `dist/` folder.

If you have modified the extension source, version number or extension ID, rebuild the package using `PythonFiles/Build-Addon.py` before submitting it to Mozilla.

The build utility automatically includes the required extension files and places `manifest.json` at the archive root.

No manual packaging is required.

### 3. Obtain a signed XPI

1. Sign in to the [Mozilla Add-on Developer Hub](https://addons.mozilla.org/developers/).
2. Start a new add-on submission and choose **On your own** (unlisted distribution).
3. Upload the extension ZIP and complete the validation and submission requirements.
4. Once signing is complete, download the signed `.xpi` file.

Mozilla may require additional review or changes before signing.

### 4. Install the signed extension

1. Open `about:addons` in Firefox.
2. Select **Extensions**, click the gear icon and choose **Install Add-on From File…**.
3. Select the signed `.xpi` and confirm installation.
4. Launch Web Form Filler from the Extensions menu.

### Updating the extension

For source-code changes, increase the manifest version, retain the same extension ID, rebuild the ZIP and submit a new version through the Developer Hub. Install the newly signed XPI.

Changes to external JSON or CSV files do not require rebuilding, signing or reinstalling the extension. Select the updated files when using the application.

## Project Structure

```text
WebFormFiller/
├── index.html
├── manifest.json
├── README.md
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
│   ├── themetoggle.js
│   ├── core/
│   ├── pages/
│   └── panes/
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
    └── WebFormFiller-1.0.3.zip
```

The `dist/` folder contains the generated Firefox extension package.

The sample folders provide working examples of website configurations and CSV lookup data. They are not runtime dependencies.

The Python utilities are used for development and packaging only.

## Configuration

### Application Defaults

Application defaults are defined in `APPLICATION_CONFIG` in `js/core/configmanager.js`. These include the application title, appearance, lookup defaults and workflow defaults. No separate application JSON or website registry is required.

### Website Configuration

Each JSON file describes one website and one or more forms. It defines the website URL, form sections, input fields, default values, lookup settings, destination field mappings and workflow buttons.

Copy the sample JSON to a local folder and customise it for your target website. Load the desired JSON using **Load Configuration**. The URL in the file determines the website connection; no separate website selection is required.

Example local data layout (outside the extension):

```text
WebAutomationData/
├── RoboFormChristchurchConfig.json
├── ExampleConfig.json
└── lookup/
    ├── ChristchurchStreets.csv
    └── Customers.csv
```

Select the lookup folder when the loaded configuration contains lookup fields. The folder must be selected again after loading another configuration that uses lookups or starting a new application session. If the configuration has no lookup fields, the Lookup Folder row is hidden.

## Supported Field Types

| Type | Description |
|------|-------------|
| text | Standard text input |
| email | Email address |
| tel | Telephone number |
| number | Numeric input |
| date | Date selection |
| time | Time selection |
| url | Website address |
| textarea | Multiline text |
| dropdown | Configurable selection list |
| checkbox | Boolean selection |
| constant | Fixed visible or hidden value |
| lookup | CSV autocomplete |

## Field Mapping

Field mappings define how entered information is transferred to website elements using CSS selectors.

### Single Destination

```json
{
    "value": "{email}",
    "targets": [
        "#email"
    ]
}
```

### Multiple Destinations

```json
{
    "value": "{first_name} {last_name}",
    "targets": [
        "#fullName",
        "#displayName"
    ]
}
```

### Fixed Value

```json
{
    "id": "country",
    "label": "Country",
    "type": "constant",
    "value": "New Zealand",
    "visible": false
}
```

## Finding Website Selectors

1. Open the target website.
2. Right-click the required input field.
3. Select **Inspect**.
4. Locate the corresponding HTML element.
5. Right-click the element.
6. Choose **Copy** and select the CSS selector option for your browser.
7. Add the selector to the website configuration.

Where possible, use stable and unique HTML attributes.

| HTML Attribute | CSS Selector |
|----------------|--------------|
| id | `#firstName` |
| name | `[name="firstName"]` |
| data-testid | `[data-testid="firstName"]` |
| class | `.first-name` |

Each destination selector should identify exactly one HTML element.

## CSV Lookups

CSV datasets are stored in a local folder selected using **Select Lookup Folder**. The `source` property is a filename or relative path within that folder, not an absolute filesystem path.

Lookup functionality can be used with any compatible CSV dataset.

### Example CSV

```csv
Street,Suburb,City,Postcode
Abberfield Lane,St Albans,Christchurch,8014
Abberley Crescent,St Albans,Christchurch,8014
Abbey Place,Shirley,Christchurch,8013
```

### Example Lookup Configuration

```json
{
    "id": "address",
    "label": "Street Address",
    "type": "lookup",
    "source": "ChristchurchStreets.csv",
    "search_fields": [
        "Street",
        "Suburb"
    ],
    "display": "{Street}, {Suburb}, {City}, {Postcode}",
    "ignore_leading_number": true,
    "preserve_leading_number": true,
    "allow_free_text": true,
    "auto_select": false,
    "populate": {
        "Street": "address",
        "Suburb": "suburb",
        "City": "city",
        "Postcode": "postcode"
    }
}
```

### Lookup Keyboard Controls

| Key | Action |
|-----|--------|
| Down Arrow | Next suggestion |
| Up Arrow | Previous suggestion |
| Enter | Accept highlighted suggestion |
| Escape | Close suggestions |
| Tab | Continue to the next field |

## Workflows

Workflow buttons execute a sequence of configurable actions.

### Example Workflow

```json
{
    "label": "Fill Form",
    "steps": [
        {
            "action": "validate"
        },
        {
            "action": "populate"
        },
        {
            "action": "focus_tab"
        }
    ]
}
```

### Supported Workflow Actions

| Action | Description |
|--------|-------------|
| validate | Validate form inputs |
| populate | Populate mapped website fields |
| clear | Reset form values |
| confirm | Request user confirmation |
| click | Click a configured element |
| select | Select a dropdown option |
| read | Read a website element value |
| wait_for | Wait for an element to appear |
| wait_until_gone | Wait for an element to disappear |
| navigate | Navigate within the configured website |
| focus_tab | Activate the target browser tab |

## Privacy and Permissions

WebFormFiller uses the following browser extension permissions.

| Permission | Purpose |
|------------|---------|
| activeTab | Temporary access to the selected browser tab |
| scripting | Execute the configured website interactions |
| tabs | Locate, open and manage the configured website tab |
| storage | Maintain website connections during the browser session |
| Optional HTTP/HTTPS host access | Request permission for the configured website when needed |

- Form values are held in memory during use.
- The application does not maintain a history of entered information.
- Theme preferences are stored locally.
- CSV lookups are processed locally.
- No external database is required.
- No analytics or telemetry are included.

Information populated into a website is subject to that website's own processing and privacy practices.

Only use trusted configuration files and websites you are authorised to interact with.

## Limitations

- Website changes may require updated CSS selectors.
- Some JavaScript-controlled fields may require additional handling.
- Embedded iframe and shadow DOM fields are currently unsupported.
- Multi-page workflows may require additional URL matching support.
- Website-specific validation and access restrictions still apply.

## Development

WebFormFiller uses the following technologies.

- HTML5
- CSS3
- JavaScript ES Modules
- WebExtensions Manifest V3
- JSON configuration files
- CSV lookup datasets

Python 3 is required only when using the optional build and image optimisation utilities. Pillow is required for image optimisation only.

The extension itself runs without Python, external JavaScript libraries or a local server.

## Lookup Data Attribution

ChristchurchStreets.csv is derived from Christchurch City Council's
[Street Address Full (OpenData)](https://opendata-christchurchcity.hub.arcgis.com/datasets/ChristchurchCity::street-address-full-opendata/explore) dataset.

Licensed under [Creative Commons Attribution 4.0 International
(CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/).

The original dataset has been filtered, deduplicated and reformatted
for use with Web Form Filler.

## Author

**Nigel Galbraith**

[GitHub](https://github.com/nigelgalbraith/) | [LinkedIn](https://www.linkedin.com/in/nigel-galbraith/)
