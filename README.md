# WebFormFiller

A lightweight, configurable Firefox extension for filling web forms using JSON configurations, CSV lookups and custom workflows.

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

## Install WebFormFiller in Firefox

This repository is configured for **Firefox desktop**. The GitHub ZIP contains the source files. For a permanent installation, Firefox needs a Mozilla-signed `.xpi` file. You can get your own copy signed without listing it publicly. No Python server is required.

**Already have a signed `.xpi`?** Skip to [Step 5](#5-install-the-signed-extension). You only need to sign a copy yourself if you are installing from source or changing bundled files.

### 1. Download and extract the repository

1. On GitHub, click **Code → Download ZIP**.
2. Extract `WebFormFiller-main.zip` and open the extracted folder containing `manifest.json`.
3. Keep this folder for future updates.

To use the RoboForm example, leave the JSON and CSV files as supplied. To add your own websites, follow [Registering a Website](#registering-a-website) and put your CSV files in `lookups/` before packaging.

### 2. Give your copy a unique Firefox ID

Open `manifest.json` in a text editor. Under `browser_specific_settings` → `gecko`, find this line:

```text
"id": "webformfiller@nigelgalbraith.github.io",
```

Replace only `nigelgalbraith` with your own GitHub username. For example, if your username is `alex-example`, the line becomes:

```text
"id": "webformfiller@alex-example.github.io",
```

Save the file. Keep the comma and the rest of the manifest intact. Mozilla checks that the ID is unique. Keep the same ID for future versions of your copy.

The supplied manifest declares no data collection. If you change how the extension collects or transmits data, review [Mozilla’s data declaration requirements](https://extensionworkshop.com/documentation/develop/firefox-builtin-data-consent/) before signing.

### 3. Create the upload ZIP

**Do not upload the ZIP downloaded from GitHub.** It puts `manifest.json` inside an extra folder, which causes Mozilla’s “manifest.json was not found” error.

1. Inside the extracted folder, select these three files and six folders together.

   ```text
   manifest.json
   index.html
   LICENSE
   config/
   lookups/
   css/
   js/
   extension/
   images/
   ```

2. Right-click the selection and compress it into a new ZIP file, for example `webformfiller-firefox.zip`.
3. Open the new ZIP. You should see `manifest.json` immediately, alongside `index.html`. If you see only a folder called `WebFormFiller-main`, repeat this step using the files inside that folder.

**Check your data before uploading.** Mozilla receives the whole package, including the JSON and CSV files. Anyone with a copy of the extension can read them. Remove passwords, API keys and confidential data.

### 4. Have Mozilla sign your copy

1. Open the [Mozilla Add-on Developer Hub](https://addons.mozilla.org/developers/) and sign in or create a Mozilla account.
2. Choose **Submit Your First Add-on** or **Submit a New Add-on**.
3. Under **How to Distribute this Version**, select **On your own** and click **Continue**. This keeps your copy unlisted.
4. Click **Select a file** and upload the new ZIP from step 3.
5. Complete the validation and submission prompts. If Mozilla reports an error, correct it in the extracted files, recreate the ZIP and upload it again.
6. Once Mozilla signs the extension, download the signed `.xpi` file from the Developer Hub.

### 5. Install the signed extension

1. In Firefox, enter `about:addons` in the address bar and press Enter.
2. Select **Extensions**, click the gear icon and choose **Install Add-on From File…**.
3. Select the signed `.xpi` file and click **Add** to confirm.
4. Restart Firefox. Open `about:addons` to verify that **Web Form Filler** is still installed.

### 6. Check that it works

1. Open the [RoboForm test page](https://www.roboform.com/filling-test-all-fields) in Firefox.
2. With that tab active, click the **Extensions** puzzle-piece icon and choose **Web Form Filler**.
3. Leave the original tab open. The new tab should show **Connected to RoboForm**.
4. Enter a fictional first and last name. Type `123 Exa` in **Street Address** and choose **Example Road**.
5. Click **Fill Form**. Firefox should return to the RoboForm tab with the fields filled for review. The sample workflow does not submit the form.

### Updating your signed copy

Edit the saved source files, keep your extension ID and increase the `version` in `manifest.json`, for example from `1.0.0` to `1.0.1`. Create a fresh ZIP as in step 3. In the Developer Hub, open your existing add-on and upload a new version. Install the newly signed `.xpi` as in step 5. This also applies to changes to bundled JSON and CSV files.

### Optional temporary testing

To try the extracted project before signing, open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on** and choose `manifest.json`. You can test the supplied example without changing the ID. Click **Reload** on the debugging page after editing your files. Firefox removes this temporary installation on restart.

## Optional standalone interface testing

For interface testing only, run the following command from the extracted project folder.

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
