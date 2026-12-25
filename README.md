# WebFormFiller

A lightweight, configurable browser extension for filling web forms using JSON configurations, CSV lookups and custom workflows.

Designed to simplify repetitive data entry by allowing information to be entered once and automatically populated across multiple website fields.

## Features

- Configuration-driven form generation.
- Multiple website and form configurations.
- Dynamic pane-based interface.
- Light and dark mode.
- Automatic website identification.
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

## Browser Support

The project targets these browsers.

- Mozilla Firefox
- Google Chrome
- Microsoft Edge

Cross-browser testing is currently in progress.

## Installation

Download or clone the repository and extract the project into a permanent directory.

### Firefox

1. Open Firefox.
2. Navigate to `about:debugging#/runtime/this-firefox`.
3. Select **Load Temporary Add-on**.
4. Select `manifest.json` from the project directory.

Temporary extensions must be reloaded after restarting Firefox.

### Google Chrome

1. Open Chrome.
2. Navigate to `chrome://extensions/`.
3. Enable **Developer mode**.
4. Select **Load unpacked**.
5. Select the project directory containing `manifest.json`.

### Microsoft Edge

1. Open Edge.
2. Navigate to `edge://extensions/`.
3. Enable **Developer mode**.
4. Select **Load unpacked**.
5. Select the project directory containing `manifest.json`.

## Usage

1. Open a configured website.
2. Click the Web Form Filler extension icon.
3. The application opens in a new browser tab.
4. Select the required form.
5. Enter the required information.
6. Execute the configured workflow.
7. Review the populated website fields.

## Standalone Interface Testing

The application can also be launched using the included Python
development server.

### Linux

```bash
python3 StartWebFormFiller.py
```

### Windows

```bat
python StartWebFormFiller.py
```

Open [http://127.0.0.1:8000](http://127.0.0.1:8000) and select **RoboForm**. Press **Ctrl+C** in the terminal to stop the server.

Standalone mode supports testing the interface, configuration,
theme switching and CSV autocomplete.

The "Not connected" status is expected in standalone mode.
Website population requires the browser extension.

## Connecting to a Website

1. Load the browser extension.
2. Open a configured website.
3. Click the browser's Extensions icon.
4. Select Web Form Filler.
5. The application opens in a new tab.
6. Verify that the connection status displays Connected.

The Python development server is not required when using
the browser extension.

## Example Configuration

A sample configuration is included for the RoboForm test page.

[Open RoboForm Test Page](https://www.roboform.com/filling-test-all-fields)

The sample demonstrates the following features.

- Contact details.
- Address autocomplete.
- Combined field values.
- Multiple destination fields.
- Fixed values.
- Input validation.
- Workflow execution.

Use fictional details. Type `123 Exa` into **Street Address** and select **Example Road** to check autocomplete. The sample workflow fills the page and switches back for review without submitting it.

## Project Structure

```text
WebFormFiller/
├── index.html
├── manifest.json
├── StartWebFormFiller.py
├── config/
│   ├── ApplicationConfig.json
│   └── RoboFormConfig.json
├── lookups/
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

## Configuration

All website-specific settings are defined in JSON configuration files.

### Application Configuration

`config/ApplicationConfig.json`

This file controls the following settings.

- Application title.
- Appearance settings.
- Form and label widths.
- Default lookup settings.
- Default workflow settings.
- Registered websites.

### Website Configuration

Each website has its own configuration file with these settings.

- Website URL.
- Available forms.
- Form sections.
- Input fields.
- Default values.
- Lookup settings.
- Destination field mappings.
- Workflow buttons and execution steps.

### Registering a Website

Add a website entry to the `websites` array in `ApplicationConfig.json`.

```json
{
    "id": "Example",
    "name": "Example Website",
    "config": "config/ExampleConfig.json",
    "enabled": true
}
```

For a development installation, copy `config/RoboFormConfig.json` to `config/ExampleConfig.json`, change the URL, fields and selectors, then reload the extension. For an installed Firefox package, rebuild and sign an update after editing bundled files.

## Creating Your Own Firefox Extension

Users can customise WebFormFiller with their own website configurations
and lookup datasets before creating a permanently installed Firefox
extension.

### 1. Download the Project

Download or clone the GitHub repository and extract it into a working
directory.

### 2. Customise the Configuration

- Add your website configuration files to `config/`.
- Register your websites in `config/ApplicationConfig.json`.
- Add your CSV lookup datasets to `lookups/`.
- Test your configurations using Firefox's temporary add-on feature.

### 3. Update the Firefox Manifest

In the Firefox packaging copy of `manifest.json`, merge the following property into the existing top-level object. Keep the other manifest properties, including `name`, `version` and `manifest_version`. If `browser_specific_settings` already exists, update its `gecko` section.

```json
{
    "browser_specific_settings": {
        "gecko": {
            "id": "webformfiller@example.com",
            "data_collection_permissions": {
                "required": [
                    "none"
                ]
            }
        }
    }
}
```

Choose a unique extension ID for your own build and keep it for updates. Use `none` only if the extension meets [Mozilla’s data declaration requirements](https://extensionworkshop.com/documentation/develop/firefox-builtin-data-consent/) for that setting.
Ensure the data collection declaration accurately reflects your
extension's behaviour.

### 4. Create the ZIP File

Select the following files and directories from the project directory
and compress them into a ZIP archive.

```text
webformfiller-firefox-1.0.0.zip
├── manifest.json
├── index.html
├── LICENSE
├── config/
├── lookups/
├── css/
├── js/
├── extension/
└── images/
```

The `manifest.json` file must be located at the root of the ZIP
archive. Do not compress the parent directory itself.

Exclude development scripts, unnecessary files, credentials and
confidential information.

### 5. Sign the Extension

1. Visit the [Mozilla Add-on Developer Hub](https://addons.mozilla.org/developers/).
2. Sign in or create a Mozilla account.
3. Select **Submit a New Add-on**.
4. Select **On your own** for private distribution.
5. Upload your ZIP archive.
6. Complete Mozilla's validation and submission process.
7. Download the signed `.xpi` file when available.

Choosing **On your own** keeps the extension unlisted. Anyone with the signed file can still inspect its contents.

The submitted package, including its configurations, is uploaded
to Mozilla for signing.

### 6. Install the Extension

1. Open Firefox.
2. Navigate to `about:addons`.
3. Click the gear icon.
4. Select **Install Add-on From File**.
5. Select your signed `.xpi` file.
6. Confirm installation.

The extension will remain installed after restarting Firefox.

### Updating Your Extension

Follow these steps to update a signed installation.

1. Modify the required files.
2. Increment the version number in `manifest.json`.
3. Create a new ZIP archive.
4. Upload it as a new version of your existing add-on.
5. Download and install the updated signed `.xpi` file.

Retain the same extension ID when submitting updates.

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

CSV datasets are stored in the `lookups` directory.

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
    "source": "lookups/Streets.csv",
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

The optional standalone server uses Python 3. Regenerating image assets also requires Pillow. The extension itself runs without Python.

## Author

**Nigel Galbraith**

[GitHub](https://github.com/nigelgalbraith/) | [LinkedIn](https://www.linkedin.com/in/nigel-galbraith/)
