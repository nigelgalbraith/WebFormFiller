# WebFormFiller

A lightweight, configurable Firefox extension for filling web forms using JSON configurations, CSV lookups and custom workflows.

Designed to simplify repetitive data entry by allowing information to be entered once and automatically populated across multiple website fields.

## Features

- Configuration-driven form generation.
- One external JSON configuration per website, supporting multiple forms.
- Dynamic pane-based interface.
- Light and dark mode.
- Automatic connection to the configured website.
- CSV autocomplete and lookup functionality.
- Multiple destination field mapping.
- Combined field values using templates.
- Configurable default and fixed values.
- Input validation.
- Configurable workflow buttons.
- Sequential workflow execution.
- Overwrite protection for populated fields during the `populate` step.
- Local configuration and lookup files.
- No external JavaScript libraries required.

## Getting Started

WebFormFiller runs directly as a Firefox desktop extension. No Python server, local web server or external JavaScript libraries are required.

### 1. Download the source

1. On GitHub, select **Code → Download ZIP**.
2. Extract the archive and locate the folder containing `manifest.json`.
3. Keep this folder for future development and updates.

### 2. Test in Firefox (temporary installation)

1. Open Firefox and enter `about:debugging` in the address bar.
2. Select **This Firefox**.
3. Click **Load Temporary Add-on…**.
4. Select `manifest.json` from the extracted project folder.
5. Open the Extensions menu (puzzle-piece icon) and select **Web Form Filler**.

After changing source files, close the application tab, click **Reload** beside the extension on the debugging page and launch it again. Temporary add-ons are removed when Firefox restarts.

### 3. Test with the supplied example

Copy `config-sample/RoboFormConfig.json` and the `lookups-sample` folder to a local location of your choice. Ensure the JSON lookup source is `"Streets.csv"`, not `"lookups/Streets.csv"`.

1. In Web Form Filler, click **Load Configuration** and select `RoboFormConfig.json`.
2. If website access is required, click **Connect** and grant Firefox permission.
3. The extension opens the configured RoboForm page in a new tab if a matching tab is not already open. Check that the connection status is green.
4. Click **Select Lookup Folder** and select the folder containing `Streets.csv`.
5. Select **Customer Details** if it is not already selected.
6. Enter a fictional first and last name. Type `123 Exa` into Street Address and select Example Road from the suggestions.
7. Verify that the suburb, city and postcode are populated.
8. Click **Fill Form** and check the populated fields in the RoboForm tab. The example does not submit the website form.
9. Return to Web Form Filler and test **Clear**.

For troubleshooting, use **F12 → Console** in the application tab. For background script errors, use **Inspect** beside the extension on `about:debugging`.

## Permanent Firefox Installation (Optional)

A permanent installation in standard Firefox requires a Mozilla-signed `.xpi` file. You can have your own copy signed without listing it publicly. Temporary testing does not require signing.

### 1. Set an extension ID

If signing your own independent copy, edit `browser_specific_settings.gecko.id` in `manifest.json` to a unique ID, for example `webformfiller@alex-example.github.io`. Keep the same ID for future updates. The original project ID can be retained when testing temporarily.

The manifest declares no data collection. Review [Mozilla's data declaration requirements](https://extensionworkshop.com/documentation/develop/firefox-builtin-data-consent/) if you change how the extension collects or transmits data.

### 2. Package the extension

Create a ZIP containing these files and folders at its root:

```text
manifest.json
index.html
LICENSE
css/
js/
extension/
images/
```

Do not ZIP the enclosing project folder. `manifest.json` must be at the archive root. Do not include local JSON configurations, CSV lookup data, sample folders or development utilities. Configuration and lookup data are selected at runtime and do not need to be packaged.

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
│   └── RoboFormConfig.json
├── lookups-sample/
│   └── Streets.csv
├── css/
│   └── style.css
├── js/
│   ├── app.js
│   ├── themetoggle.js
│   ├── core/
│   ├── pages/
│   └── panes/
├── extension/
│   ├── Background.js
│   └── Content.js
├── images/
│   ├── favicon/
│   └── icons/
└── PythonFiles/
    └── Image-Optimizer.py
```

The sample folders are examples only, not runtime dependencies. The obsolete `config-sample/ApplicationConfig.json`, if present in an older checkout, is no longer used.

## Configuration

### Application Defaults

Application defaults are defined in `APPLICATION_CONFIG` in `js/core/configmanager.js`. These include the application title, appearance, lookup defaults and workflow defaults. No separate application JSON or website registry is required.

### Website Configuration

Each JSON file describes one website and one or more forms. It defines the website URL, form sections, input fields, default values, lookup settings, destination field mappings and workflow buttons.

Copy the sample JSON to a local folder and customise it for your target website. Load the desired JSON using **Load Configuration**. The URL in the file determines the website connection; no separate website selection is required.

Example local data layout (outside the extension):

```text
WebAutomationData/
├── RoboFormConfig.json
├── ExampleConfig.json
└── lookup/
    ├── Streets.csv
    └── Customers.csv
```

Select the lookup folder when running the application. The current implementation requires selecting it again after loading another configuration or starting a new application session.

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
Example Road,Riccarton,Christchurch,8041
Example Street,Riccarton,Christchurch,8041
Sample Road,Papanui,Christchurch,8053
```

### Example Lookup Configuration

```json
{
    "id": "address",
    "label": "Street Address",
    "type": "lookup",
    "source": "Streets.csv",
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

Python 3 and Pillow are only needed if using the optional image optimisation utility. The extension itself runs without Python or a local server.

## Author

**Nigel Galbraith**

[GitHub](https://github.com/nigelgalbraith/) | [LinkedIn](https://www.linkedin.com/in/nigel-galbraith/)
