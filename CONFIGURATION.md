# Configuration Guide

Web Form Filler uses JSON files to define website forms,
field mappings, CSV lookups and workflow actions.

Each configuration describes one website and can contain
multiple forms. No programming is required.

## 1. Working Example

Save the following as `ExampleConfig.json` and load it
into Web Form Filler.

```json
{
    "url": "https://www.roboform.com/filling-test-all-fields",
    "forms": [
        {
            "id": "CustomerDetails",
            "name": "Customer Details",
            "sections": [
                {
                    "title": "Customer Details",
                    "fields": [
                        {
                            "id": "first_name",
                            "label": "First Name",
                            "type": "text",
                            "required": true
                        },
                        {
                            "id": "last_name",
                            "label": "Last Name",
                            "type": "text",
                            "required": true
                        }
                    ]
                }
            ],
            "mappings": [
                {
                    "value": "{first_name}",
                    "targets": ["input[name='02frstname']"]
                },
                {
                    "value": "{last_name}",
                    "targets": ["input[name='04lastname']"]
                }
            ],
            "buttons": [
                {
                    "label": "Clear",
                    "steps": [
                        { "action": "clear" }
                    ]
                },
                {
                    "label": "Fill Form",
                    "steps": [
                        { "action": "validate" },
                        { "action": "populate" },
                        { "action": "focus_tab" }
                    ]
                }
            ]
        }
    ]
}
```

## 2. Configuration Structure

| Property | Purpose |
|----------|---------|
| url | Target website address |
| forms | Available forms |
| id | Unique form or field identifier |
| name | Form display name |
| sections | Groups of related fields |
| fields | Input field definitions |
| mappings | Destination website fields and optional mapping groups |
| workflow | Optional workflow settings |
| buttons | Configurable workflow buttons |

Field IDs must be unique within each form.

## 3. Field Types

| Type | Description |
|------|-------------|
| text | Standard text |
| email | Email address |
| tel | Telephone number |
| number | Numeric value |
| date | Date selector |
| time | Time selector |
| url | Website address |
| textarea | Multiline text |
| dropdown | Selection list |
| checkbox | Boolean value |
| constant | Fixed value |
| lookup | CSV autocomplete |

### Common Field Properties

| Property | Purpose |
|----------|---------|
| id | Unique field identifier |
| label | Display label |
| type | Field type |
| required | Requires a value |
| default | Initial editable value |
| placeholder | Input hint |
| description | Additional information |
| visible | Controls field visibility |
| readonly | Prevents editing |
| disabled | Disables the control |
| min / max | Minimum and maximum values |
| min_length / max_length | Text length constraints |
| pattern | Validation pattern |

### Default Value

```json
{
    "id": "city",
    "label": "City",
    "type": "text",
    "default": "Christchurch"
}
```

### Hidden Constant

Automatically supplies a fixed value without displaying
an input field.

```json
{
    "id": "country",
    "type": "constant",
    "value": "New Zealand",
    "visible": false
}
```

### Dropdown

```json
{
    "id": "priority",
    "label": "Priority",
    "type": "dropdown",
    "options": ["Low", "Normal", "High"],
    "default": "Normal"
}
```

## 4. Field Mappings

Mappings transfer values from Web Form Filler to
the target website.

### Single Destination

```json
{
    "value": "{email}",
    "targets": ["#email"]
}
```

### Multiple Destinations

Enter a value once and populate multiple website fields.

```json
{
    "value": "{email}",
    "targets": ["#email", "#confirmEmail"]
}
```

### Combined Values

```json
{
    "value": "{first_name} {last_name}",
    "targets": ["#fullName"]
}
```

### Fixed Mapping Values

A mapping can contain a literal value instead of a field template.
The value does not require an input field in Web Form Filler.

```json
{
    "value": "New Zealand",
    "targets": ["#country"]
}
```

### Mapping Groups

An optional `group` property assigns a mapping to a named group.
Use groups when a website displays different fields on different
tabs or sections.

```json
[
    {
        "group": "details",
        "value": "{first_name} {last_name}",
        "targets": ["#customerName"]
    },
    {
        "group": "billing",
        "value": "{first_name} {last_name}",
        "targets": ["#billingName"]
    }
]
```

These objects belong inside the form's `mappings` array.

A populate action with a group processes only matching mappings:

```json
{
    "action": "populate",
    "group": "details"
}
```

If `group` is omitted, all mappings are processed. Group names
are case-sensitive. A requested group must match at least one
mapping. The group name is a configuration label, not a CSS selector;
use workflow actions to display the appropriate website tab first.

### Finding CSS Selectors

1. Open the target website.
2. Right-click the required field and select Inspect.
3. Identify its HTML attributes.
4. Construct a unique CSS selector.

| Attribute | Selector example |
|-----------|------------------|
| id | `#email` |
| name | `input[name='email']` |
| data-testid | `[data-testid='email']` |
| class | `.email-field` |
| id prefix | `input[id^='customer-']` |

Each destination selector should identify exactly one
website element.

The selectors above are examples and must be adapted
to the target website.

## 5. CSV Lookups

Lookup fields provide autocomplete suggestions and can
populate multiple fields from a selected CSV record.

Example file: `ChristchurchStreets.csv`

```csv
Street,Suburb,City,Postcode
Abberfield Lane,St Albans,Christchurch,8014
Abbey Place,Shirley,Christchurch,8013
```

Example lookup field:

```json
{
    "id": "address",
    "label": "Street Address",
    "type": "lookup",
    "source": "ChristchurchStreets.csv",
    "search_fields": ["Street", "Suburb"],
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

The `suburb`, `city` and `postcode` fields must also
exist in the form.

| Property | Purpose |
|----------|---------|
| source | CSV filename or relative path |
| search_fields | CSV columns to search |
| display | Suggestion display format |
| populate | CSV column to form field mapping |
| minimum_characters | Characters before searching |
| maximum_results | Maximum suggestions |
| case_sensitive | Case-sensitive searching |
| allow_free_text | Allows manual entry |
| auto_select | Automatically selects a single result |
| ignore_leading_number | Ignores house numbers when searching |
| preserve_leading_number | Retains entered house numbers |

Select the folder containing the CSV files using
the Lookup Folder control.

Do not use absolute filesystem paths in `source`.

If no lookup fields are configured, the Lookup Folder
control is automatically hidden.

## 6. Workflow Buttons

Workflow buttons execute configured actions in order.

### Supported Actions

| Action | Purpose | Additional properties |
|--------|---------|-----------------------|
| validate | Validate form fields | — |
| populate | Fill website fields | optional group |
| clear | Reset form values | — |
| confirm | Request confirmation | message |
| click | Click a website element | selector |
| select | Select a standard or searchable website dropdown option | selector, value; searchable: option_selector, selected_selector |
| read | Read a website value | selector, store_as, optional attribute |
| wait_for | Wait for a visible element | selector, timeout |
| wait_until_gone | Wait for an element to disappear | selector, timeout |
| navigate | Navigate within the website | url |
| focus_tab | Activate the target tab | — |
| open_tab | Open and connect a new target browser tab | — |

Timeouts are specified in milliseconds.

### Opening a New Browser Tab

Use `open_tab` to open the URL defined by the website
configuration and connect the new browser tab to Web Form Filler.
The action works when the previous target browser tab has been
closed, provided website access permission has already been granted.

```json
{
    "label": "Open New Tab",
    "style": "secondary",
    "steps": [
        { "action": "open_tab" }
    ]
}
```

Add this button to the form's `buttons` array.

The new browser tab becomes the target for all subsequent workflow
actions in the current Web Form Filler instance. Previously opened
browser tabs remain open and are no longer the connected target.
Existing form values and lookup data are preserved.

The new tab opens in the background. Use `focus_tab` after
`open_tab` if the new tab should become active immediately.

A workflow can establish its own website connection by placing
`open_tab` before any action that requires a connected browser tab.
Local actions such as `validate` and `confirm` may run first.

To open a fresh target tab and reset the local form, use:

```json
{
    "label": "New Customer",
    "style": "secondary",
    "steps": [
        { "action": "open_tab" },
        { "action": "clear" }
    ]
}
```

If `open_tab` fails, the workflow stops even when `stop_on_error`
is false. This prevents later actions from targeting the previous
browser tab or clearing the local form after a failed connection.
If website access permission is missing, use the Connect control
to grant access before running the workflow.

`open_tab` uses the extension's existing connection and page-loading
logic; it does not accept a separate URL or action timeout.

### Standard Website Dropdowns

For a native HTML `select` control, the requested value can be
an option's underlying value or its displayed text.

```json
{
    "action": "select",
    "selector": "#priority",
    "value": "Normal"
}
```

If more than one enabled option matches, the action fails.

### Searchable Website Dropdowns

For a searchable text input with `role="combobox"`, configure
the search input, available options and displayed selected value.

```json
{
    "action": "select",
    "selector": "#organisation[role='combobox']",
    "option_selector": "#organisation-menu [role='option']",
    "selected_selector": "#organisation-container .selected-value",
    "value": "Example Organisation"
}
```

| Property | Purpose |
|----------|---------|
| selector | Unique searchable dropdown input |
| option_selector | Candidate option elements within the relevant dropdown menu |
| selected_selector | Element showing the currently selected value |
| value | Exact, case-sensitive option text, or a field template |
| timeout | Optional time limit in milliseconds |

If the requested value is already displayed, no selection is
necessary. Otherwise the extension focuses the search field,
enters the value, waits for an exact visible and enabled option,
selects it and verifies the displayed selection after the menu closes.

Multiple exact matching options cause an error. Keep the option
selector scoped to the relevant dropdown wherever possible.
The selected-value selector must identify at most one visible
element. These selectors must be adapted to the actual website;
the example above is illustrative.

Do not map directly to a hidden input representing a custom
dropdown's underlying value. Select the visible option instead.

### Multi-tab Forms

Activate the target browser tab before interacting with dynamic
forms. Some sites do not reliably retain changes while running
in a background browser tab.

Use `click` and `wait_for` to select each website form tab
and wait for its fields before populating the corresponding group.

```json
{
    "label": "Fill Form",
    "steps": [
        { "action": "validate" },
        { "action": "focus_tab" },
        {
            "action": "click",
            "selector": "#details-tab[role='tab']"
        },
        {
            "action": "wait_for",
            "selector": "#details-tab[aria-selected='true']"
        },
        {
            "action": "wait_for",
            "selector": "#customerName"
        },
        {
            "action": "populate",
            "group": "details"
        },
        {
            "action": "click",
            "selector": "#billing-tab[role='tab']"
        },
        {
            "action": "wait_for",
            "selector": "#billing-tab[aria-selected='true']"
        },
        {
            "action": "wait_for",
            "selector": "#billingName"
        },
        {
            "action": "populate",
            "group": "billing"
        },
        {
            "action": "click",
            "selector": "#details-tab[role='tab']"
        },
        {
            "action": "wait_for",
            "selector": "#details-tab[aria-selected='true']"
        },
        {
            "action": "wait_for",
            "selector": "#customerName"
        },
        { "action": "focus_tab" }
    ]
}
```

This example uses the mapping groups from Section 4 and returns
to the Details tab for manual review. It contains no save or
submit actions.

The extension uses focus, input, change and blur events to
populate fields and checks the resulting values. A successful
population does not guarantee that every website retains values
after a later tab switch or saves them internally. Test the entire
workflow using fictional data before using it on real records.

### Fill and Submit

```json
{
    "label": "Fill and Submit",
    "steps": [
        { "action": "validate" },
        { "action": "populate" },
        {
            "action": "confirm",
            "message": "Submit this form?"
        },
        {
            "action": "click",
            "selector": "button[type='submit']"
        }
    ]
}
```

Submission is optional. Omit submit or save clicks when you
only want to fill the form and review it manually.

Always verify the submit button selector and test
the population workflow before enabling submission.

Navigation is restricted to the configured website origin.
A `navigate` step waits for its destination to finish loading before
continuing. Subsequent actions use that authorised page; navigation
or redirects to other pages disconnect the target. Initial connection
still requires the configured page.

## 7. Workflow Settings

Optional workflow settings can be defined at website
or form level.

```json
"workflow": {
    "default_timeout": 10000,
    "stop_on_error": true,
    "overwrite_existing": true
}
```

| Property | Default | Purpose |
|----------|---------|---------|
| default_timeout | 10000 | Default action timeout |
| stop_on_error | true | Stop when an action fails; validation and opening a new tab always stop on error |
| overwrite_existing | true | Replace existing website values |

## 8. Inspecting a Configuration

Use the navigation controls in Web Form Filler:

- **View Config** — displays the loaded JSON.
- **Config Overview** — displays field mappings,
  lookup settings and workflow actions.
- **Config Help** — opens this guide.
- **Theme** — switches between light and dark mode.

## 9. Complete Examples

- [RoboForm with Christchurch Lookup](config-sample/RoboFormChristchurchConfig.json)
- [RoboForm without Lookup](config-sample/RoboFormNoLookupConfig.json)
- [Christchurch Street Database](lookups-sample/ChristchurchStreets.csv)

Configurations and lookup files can be customised
without rebuilding or reinstalling the extension.

Keep private website configurations and customer data local;
do not include them in a public repository.