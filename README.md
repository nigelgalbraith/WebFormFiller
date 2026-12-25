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

### Firefox — Permanent installation from GitHub

To install your own customised copy permanently, package the project, have Mozilla sign it and install the signed `.xpi` file. The extension stays installed after Firefox restarts. You do not need a Python server or a public Firefox Add-ons listing.

#### 1. Download and customise the project

1. On GitHub, select **Code → Download ZIP**.
2. Extract `WebFormFiller-main.zip` and open the `WebFormFiller-main` folder.
3. To use the supplied RoboForm example, leave the configuration files unchanged. To add your own websites, put their JSON files in `config/`, register them in `config/ApplicationConfig.json` and put any CSV files in `lookups/`. See [Registering a Website](#registering-a-website).
4. Keep this folder for future updates.

#### 2. Prepare the Firefox manifest

For this version of WebFormFiller, replace the contents of `manifest.json` in your extracted folder with the complete Firefox manifest below. Replace `webformfiller@yourdomain.com` with a unique ID for your copy, such as `webformfiller@your-github-username.github.io` with your own GitHub username. Keep that ID for all updates.

```json
{
    "manifest_version": 3,
    "name": "Web Form Filler",
    "version": "1.0.0",
    "description": "A lightweight browser extension for filling web forms using JSON configurations, CSV lookups and custom workflows.",
    "icons": {
        "16": "images/favicon/optimized/favicon-16x16.png",
        "32": "images/favicon/optimized/favicon-32x32.png",
        "48": "images/favicon/optimized/favicon-48x48.png",
        "64": "images/favicon/optimized/favicon-64x64.png",
        "128": "images/favicon/optimized/favicon-128x128.png"
    },
    "permissions": [
        "activeTab",
        "scripting"
    ],
    "action": {
        "default_title": "Web Form Filler",
        "default_icon": {
            "16": "images/favicon/optimized/favicon-16x16.png",
            "32": "images/favicon/optimized/favicon-32x32.png",
            "48": "images/favicon/optimized/favicon-48x48.png"
        }
    },
    "background": {
        "scripts": [
            "extension/Background.js"
        ]
    },
    "browser_specific_settings": {
        "gecko": {
            "id": "webformfiller@yourdomain.com",
            "data_collection_permissions": {
                "required": [
                    "none"
                ]
            }
        }
    }
}
```

The example declares no data collection. Check [Mozilla’s data declaration requirements](https://extensionworkshop.com/documentation/develop/firefox-builtin-data-consent/) and change the declaration if your build collects or transmits data that must be disclosed.

#### 3. Create the ZIP for Mozilla

1. Inside `WebFormFiller-main`, select the files and folders shown below.
2. Compress the selection into a new file named `webformfiller-firefox-1.0.0.zip`.
3. Open the new ZIP and check that you can see `manifest.json` immediately. If you have to open a folder first, go back and compress the contents of that folder.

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

**Check the contents before uploading.** Mozilla receives the entire ZIP, including your JSON and CSV files. Remove credentials and confidential data. Anyone who receives the signed extension can inspect those files too.

#### 4. Get your copy signed

1. Open the [Mozilla Add-on Developer Hub](https://addons.mozilla.org/developers/) and sign in or create a Mozilla account.
2. Select **Submit Your First Add-on** or **Submit a New Add-on**.
3. Choose **On your own** to keep the extension unlisted.
4. Upload the new ZIP you created in step 3. The original GitHub download has an extra folder around the extension.
5. Complete Mozilla’s validation and submission process.
6. Download the signed `.xpi` file when it becomes available.

#### 5. Install and run the signed add-on

1. In Firefox, open `about:addons` and select **Extensions**.
2. Click the gear icon and choose **Install Add-on From File…**.
3. Select your signed `.xpi` file and click **Add** when Firefox asks for confirmation.
4. Open the [RoboForm test page](https://www.roboform.com/filling-test-all-fields) or a page you configured.
5. Click the Firefox **Extensions** button and select **Web Form Filler**. The form opens in a new tab. Check that it says **Connected**.
6. Restart Firefox and check `about:addons` to confirm Web Form Filler is still installed.

#### Updating your signed copy

Edit the files in your saved project folder. Keep the same extension ID and increase the `version` in `manifest.json`, for example from `1.0.0` to `1.0.1`. Create a new ZIP, upload it as a new version of your existing add-on in the Developer Hub and install the updated signed `.xpi`. This also applies to changes to bundled JSON or CSV files.

### Firefox — Optional temporary testing

To try changes before signing, open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on** and select the extracted `manifest.json`. Firefox removes this temporary installation on restart.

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
