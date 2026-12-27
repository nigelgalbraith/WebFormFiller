# Configuration Guide

WebFormFiller uses a JSON file to define one website and one or more forms.
Each form has its own fields, mappings and workflow buttons. CSV lookups are optional.

## 1. Working example

Save this complete configuration as `ExampleConfig.json`. Open the
[RoboForm test page](https://www.roboform.com/filling-test-all-fields),
launch WebFormFiller and choose **Load Configuration**. Grant access if prompted.
Enter fictional names and click **Fill Form**. This example does not submit the form.

Later examples show individual parts to add to a configuration.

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

Use a unique form ID within `forms` and unique field IDs across all sections of each form.
Every form needs at least one section, a `mappings` array and at least one button with steps.

To add another form, append a complete form object to `forms`.

### Website matching

Use an absolute HTTP or HTTPS `url`. WebFormFiller remembers one configuration per
origin (protocol, hostname and port). Different pages on that origin share the entry.

Connecting also checks the path, query string and fragment. Trailing path slashes
are ignored. For example, `/order?id=101` and `/order?id=202` are different targets.

Query parameter order matters. An unexpected redirect can prevent connection.

Automatic restoration never opens a website tab. If the originating tab does not
match, click **Connect** to open the configured page. A manual connection reuses
the originating tab when it matches.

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

Put mapping objects in the form's `mappings` array. A single placeholder such as
`{email}` preserves the field value's type. Combined templates produce trimmed text.

Every referenced field must exist in the same form. Conflicting values for the
same selector cause an error. See Section 7 for empty-value handling.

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

To populate just the details group, add this step to a button's `steps` array.

```json
{
    "action": "populate",
    "group": "details"
}
```

Omitting `group` processes all mappings. Group names are case-sensitive and must
match at least one mapping. Display the relevant website section before populating it.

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

Example rows from `ChristchurchStreets.csv`

```csv
Street,Suburb,City,Postcode
Abberfield Lane,St Albans,Christchurch,8014
Abberley Crescent,St Albans,Christchurch,8014
```

Add this field to a section's `fields` array.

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

### Selecting and updating CSV files

1. Click **Select Lookup Folder** and choose the folder containing the required files.
2. Use paths relative to that folder. For example, `addresses/Streets.csv` refers to a file inside the `addresses` subfolder. Absolute paths are rejected.
3. Include the required CSV files for every form. Missing, duplicate or zero-byte required files are rejected before replacing the active set. Unrelated files are ignored.

The default search starts after 3 characters, returns up to 10 suggestions and
ignores case. A top-level `lookup` object can supply shared settings. Field settings take precedence.

Reloading JSON for the same origin reuses compatible loaded CSV files. Switching
origins clears the active lookups. If no form uses a lookup, **Lookup Folder** is hidden.

With **Remember Config** enabled, a same-origin replacement updates the encrypted
copy. If required CSV files are unavailable, the previous saved entry remains until
you select a valid folder. Saving a configuration without lookups removes the saved
CSV copies for that origin. Original files remain unchanged.

After editing a CSV on disk, select its folder again to refresh the loaded copy.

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
| select | Select a standard or searchable website dropdown option | selector, value, plus option_selector and selected_selector for searchable lists |
| read | Read a website value | selector, store_as, optional attribute |
| wait_for | Wait for a visible element | selector, timeout |
| wait_until_gone | Wait for an element to disappear | selector, timeout |
| navigate | Navigate within the website | url |
| focus_tab | Activate the target tab | — |
| open_tab | Open and connect a new target browser tab | — |

Timeouts are specified in milliseconds.

### Opening a New Browser Tab

An `open_tab` step always opens the configured URL in a fresh background tab,
even when the current tab already matches. It can reconnect after the previous
target closes. Grant website permission through **Connect** first.

Add this object to `buttons` to open a fresh tab and keep the current form values and lookups.

```json
{
    "label": "Open New Tab",
    "style": "secondary",
    "steps": [
        { "action": "open_tab" }
    ]
}
```

The previous tab stays open. Subsequent actions target the new tab. Add
`focus_tab` after `open_tab` to bring it to the foreground.

To reset the local form only after the new connection succeeds, use this button.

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

Place `open_tab` before actions that need a connected tab. Local validation or
confirmation can run first. A failed `open_tab` always stops the workflow.

It uses the configured `url` and the browser connection timeout, regardless of the step timeout.

### Navigation

Use `navigate` to change the page in the connected tab. Relative URLs resolve
against the current page. The destination must stay on the configured origin.

```json
{
    "action": "navigate",
    "url": "/orders?id={order_id}"
}
```

Define `order_id` in the form. The workflow waits for the destination to load
and checks the resulting URL. A different path, query or fragment can disconnect the target.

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
element. Adapt these selectors to the actual website.

Do not map directly to a hidden input representing a custom
dropdown's underlying value. Select the visible option instead.

### Multi-tab forms

For tabs inside a website, use `click` and `wait_for` before populating each group.
Some dynamic forms require the browser tab to be active.

```json
{
    "label": "Fill Form",
    "steps": [
        { "action": "validate" },
        { "action": "focus_tab" },
        { "action": "click", "selector": "#details-tab[role='tab']" },
        { "action": "wait_for", "selector": "#details-tab[aria-selected='true']" },
        { "action": "wait_for", "selector": "#customerName" },
        { "action": "populate", "group": "details" },
        { "action": "click", "selector": "#billing-tab[role='tab']" },
        { "action": "wait_for", "selector": "#billing-tab[aria-selected='true']" },
        { "action": "wait_for", "selector": "#billingName" },
        { "action": "populate", "group": "billing" },
        { "action": "click", "selector": "#details-tab[role='tab']" },
        { "action": "wait_for", "selector": "#details-tab[aria-selected='true']" },
        { "action": "wait_for", "selector": "#customerName" }
    ]
}
```

This example uses the groups in Section 4 and returns to Details for review.
It assumes switching sections leaves the URL unchanged. Test with fictional data
and verify that both sections retain their values after switching.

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

## 7. Workflow settings

Add the `workflow` property at website or form level. Form settings override
individual website settings. The following object shows the defaults.

```json
{
    "workflow": {
        "default_timeout": 10000,
        "stop_on_error": true,
        "overwrite_existing": true,
        "skip_empty_values": true
    }
}
```

| Property | Default | Purpose |
|---|---|---|
| `default_timeout` | `10000` | Default timeout in milliseconds for actions that support it |
| `stop_on_error` | `true` | Stop on failure. Failed validation and failed `open_tab` always stop execution |
| `overwrite_existing` | `true` | Allow changes to existing website values |
| `skip_empty_values` | `true` | Omit mappings whose resolved value is empty |

### Empty values and overwriting

| `overwrite_existing` | `skip_empty_values` | Empty mapping | Different non-empty value in an occupied field |
|---|---|---|---|
| `true` | `true` | Skip | Replace |
| `true` | `false` | Send the empty value | Replace |
| `false` | `true` | Skip | Report a conflict |
| `false` | `false` | Skip | Report a conflict |

The default protects an existing website value when its mapped input is blank.

An empty value includes `null`, an undefined value on a known field, an empty string
or whitespace-only text. Numeric `0` and Boolean `false` are valid values.

The check applies to the final resolved value. For example, `{first_name} {last_name}`
still sends the first name if only the last name is blank. A literal separator
such as a comma can leave a non-empty result even when both inputs are blank.

If every mapping is skipped, `populate` reports **No fields available to populate.**

A conflict can prevent the entire population step. Only enable empty-value
overwriting if you intend to clear supported destination fields.

## 8. Inspecting a configuration

- **View Config** displays the loaded JSON.
- **Config Overview** displays field mappings, lookup settings and workflow actions.
- **Config Help** opens this guide.
- **Theme** switches between light and dark mode.

For encrypted storage, locking and password recovery, see the [README](README.md).

## 9. Complete Examples

- [RoboForm with Christchurch Lookup](config-sample/RoboFormChristchurchConfig.json)
- [RoboForm without Lookup](config-sample/RoboFormNoLookupConfig.json)
- [Christchurch Street Database](lookups-sample/ChristchurchStreets.csv)

Configurations and lookup files can be customised
without rebuilding or reinstalling the extension.

Keep private configurations, customer data and recovery keys outside public repositories.