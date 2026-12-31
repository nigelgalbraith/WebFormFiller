# Configuration Guide

**Version 1.1.3 · Firefox desktop**

WebFormFiller uses a JSON configuration file to define a website, its forms, input fields, mappings and workflow buttons.

Configurations can be generated using Config Builder or written manually for more advanced requirements.

Each Form Filler form has its own sections, fields, mappings and workflow buttons.

CSV lookups are optional.

For a first configuration, follow [Build a configuration](USER_GUIDE.md#build-a-configuration).

Keep a backup of your original configuration before making manual changes.

## Contents

- [1. Working example](#1-working-example)
- [2. Configuration Structure](#2-configuration-structure)
- [3. Field Types](#3-field-types)
- [4. Field Mappings](#4-field-mappings)
- [5. CSV Lookups](#5-csv-lookups)
- [6. Workflow Buttons](#6-workflow-buttons)
- [7. Workflow settings](#7-workflow-settings)
- [8. Inspecting a configuration](#8-inspecting-a-configuration)
- [9. Complete Examples](#9-complete-examples)
- [10. Configuration validation](#10-configuration-validation)
- [11. Storage and automatic locking](#11-storage-and-automatic-locking)
- [12. Troubleshooting](#12-troubleshooting)

## 1. Working example

The following example creates a customer details form containing two required text fields.

It includes a Clear button and a Fill Form button.

Save the complete configuration as `ExampleConfig.json`.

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

### Test the configuration

1. Open the [RoboForm test page](https://www.roboform.com/filling-test-all-fields).
2. Launch WebFormFiller.
3. Click **Load Configuration**.
4. Select `ExampleConfig.json`.
5. Grant website access if prompted.
6. Enter fictional first and last names.
7. Click **Fill Form**.
8. Review the populated website fields.

The example does not submit the website form.

The remaining examples in this guide demonstrate individual configuration components unless described as complete configurations.

[Back to top](#configuration-guide)

## 2. Configuration Structure

### Website properties

| Property | Type | Purpose |
|---|---|---|
| `url` | String | Target website address |
| `forms` | Array | Available Form Filler forms |
| `workflow` | Object | Optional shared workflow settings |
| `lookup` | Object | Optional shared lookup settings |

### Form properties

| Property | Type | Purpose |
|---|---|---|
| `id` | String | Unique form identifier |
| `name` | String | Displayed form name |
| `sections` | Array | Groups of related fields |
| `mappings` | Array | Website destinations and mapping groups |
| `buttons` | Array | Workflow buttons |
| `workflow` | Object | Optional form-specific workflow settings |

### Section properties

| Property | Type | Purpose |
|---|---|---|
| `title` | String | Section heading |
| `fields` | Array | Field definitions |

### Configuration rules

- Each configuration defines one website.
- A configuration can contain multiple forms.
- Each form must have a unique ID.
- Each form requires at least one section.
- Each section requires a fields array.
- Field IDs must be unique across all sections of the same form.
- Each form requires a mappings array.
- Each form requires at least one workflow button.
- Each button requires at least one workflow step.

To add another form, append a complete form object to the existing `forms` array.

### Multiple sections

Sections organise related fields within a Form Filler form.

The following example creates separate customer and contact sections.

```json
{
    "sections": [
        {
            "title": "Customer Details",
            "fields": [
                {
                    "id": "first_name",
                    "label": "First Name",
                    "type": "text"
                },
                {
                    "id": "last_name",
                    "label": "Last Name",
                    "type": "text"
                }
            ]
        },
        {
            "title": "Contact Information",
            "fields": [
                {
                    "id": "email",
                    "label": "Email Address",
                    "type": "email"
                },
                {
                    "id": "mobile",
                    "label": "Mobile",
                    "type": "tel"
                }
            ]
        }
    ]
}
```

Fields in different sections of the same form can be used together in mappings and CSV lookups.

### From Config Builder to JSON

Config Builder detects website fields and allows their configuration through a visual interface.

Detected website tabs, nested tabs, website forms and standalone fields are organised into collapsible groups.

These groups help identify website destinations during configuration.

The builder combines selected destinations into one Form Filler form with a generated section.

| Builder control | JSON output |
|---|---|
| Website Tab | Website `url` |
| Form name | Form `name` and generated section `title` |
| Field label | Field `label` |
| Field ID | Field `id` |
| Field type | Field `type` |
| Form Filler field | Source field referenced by the mapping |
| Default | Field `default` |
| Required | Field `required` |
| Constant | Field type `constant` and fixed `value` |
| Visible | Constant `visible` setting |
| Dropdown options | Field `options` array |
| CSS selectors | Mapping `targets` array |
| Mapping group | Mapping `group` |
| Include | Determines whether the destination is exported |

Only included website destinations are exported.

Shared fields produce a single field definition with mappings referencing the same field ID.

### Generated mapping

The generated mapping overview provides a read-only representation of the current draft.

It displays the following information.

- Form Filler field.
- Website ID.
- Website form.
- Website tab.

The overview updates automatically when fields are edited, included, excluded, shared or separated.

The website grouping information assists configuration. It does not automatically create website navigation actions.

### Export behaviour

**Save Mapping** updates the current draft.

**Preview JSON** generates and displays the current configuration.

**Export JSON** downloads the configuration as a plain-text JSON file.

Changing the draft clears the previous JSON preview.

Generated configurations contain the following default workflow buttons.

| Button | Actions |
|---|---|
| Clear | `clear` |
| Fill Form | `validate`, `populate`, `focus_tab` |

Config Builder does not automatically generate submission actions.

Custom sections, additional forms, advanced lookup settings and specialised workflows can be added manually after exporting.

### Website matching

Use an absolute HTTP or HTTPS website address.

```json
{
    "url": "https://example.org/customers"
}
```

WebFormFiller remembers one configuration per website origin.

An origin consists of the protocol, hostname and port.

The following addresses share the same remembered configuration entry.

- `https://example.org/customers`
- `https://example.org/orders`
- `https://example.org/accounts`

Connecting to a website also checks the following URL components.

- Path.
- Query string.
- Fragment.

Trailing path slashes are ignored.

For example, the following addresses identify different connection targets.

- `https://example.org/order?id=101`
- `https://example.org/order?id=202`

Query parameter order matters.

Unexpected redirects can prevent a connection.

Automatic restoration does not open a website tab. A manual connection reuses the originating tab when it matches or opens the configured page when required.

Builder exports include the complete detected URL.

Check exported configurations for private record identifiers, access tokens and other sensitive information before sharing them.

[Back to top](#configuration-guide)

## 3. Field Types

### Supported field types

| Type | Description |
|---|---|
| `text` | Standard text input |
| `email` | Email address |
| `tel` | Telephone number |
| `number` | Numeric input |
| `date` | Date selector |
| `time` | Time selector |
| `url` | Website address |
| `textarea` | Multiline text |
| `dropdown` | Selection list |
| `checkbox` | Boolean value |
| `constant` | Fixed value |
| `lookup` | CSV autocomplete |

### Common field properties

| Property | Purpose |
|---|---|
| `id` | Unique field identifier |
| `label` | Displayed field label |
| `type` | Field type |
| `required` | Requires a value during validation |
| `default` | Initial editable value |
| `placeholder` | Input hint |
| `description` | Additional information |
| `visible` | Controls field visibility |
| `readonly` | Prevents editing where supported |
| `disabled` | Disables the control |
| `min` | Minimum permitted value |
| `max` | Maximum permitted value |
| `step` | Permitted value increment |
| `min_length` | Minimum text length |
| `max_length` | Maximum text length |
| `pattern` | Input validation pattern |
| `rows` | Number of textarea rows |
| `caption` | Additional checkbox caption |
| `options` | Dropdown choices |
| `value` | Fixed constant value |

Properties apply where supported by the selected control type.

### Text field

```json
{
    "id": "first_name",
    "label": "First Name",
    "type": "text",
    "required": true,
    "placeholder": "Enter first name"
}
```

### Email field

```json
{
    "id": "email",
    "label": "Email Address",
    "type": "email",
    "required": true
}
```

### Telephone field

```json
{
    "id": "mobile",
    "label": "Mobile Number",
    "type": "tel",
    "placeholder": "021 123 4567"
}
```

Use a telephone or text field for numbers containing leading zeros, spaces or international prefixes.

### Numeric field

```json
{
    "id": "quantity",
    "label": "Quantity",
    "type": "number",
    "min": 1,
    "max": 100,
    "step": 1,
    "default": 1
}
```

### Date field

```json
{
    "id": "appointment_date",
    "label": "Appointment Date",
    "type": "date"
}
```

### Time field

```json
{
    "id": "appointment_time",
    "label": "Appointment Time",
    "type": "time",
    "default": "09:00"
}
```

### Multiline text

```json
{
    "id": "notes",
    "label": "Additional Notes",
    "type": "textarea",
    "rows": 5,
    "max_length": 500
}
```

### Default value

A default value provides an initial editable value when the form is loaded or reset.

```json
{
    "id": "city",
    "label": "City",
    "type": "text",
    "default": "Christchurch"
}
```

The user can replace the default before filling the website.

### Checkbox

Checkboxes use Boolean values.

```json
{
    "id": "send_copy",
    "label": "Email Options",
    "type": "checkbox",
    "caption": "Send me a copy",
    "default": false
}
```

Use `true` or `false` without quotation marks.

An unticked checkbox produces a Boolean `false` value.

An unticked checkbox is a valid value during population and can change an existing website checkbox.

### Visible constant

A constant supplies a fixed value.

```json
{
    "id": "company",
    "label": "Company",
    "type": "constant",
    "value": "Example Company",
    "visible": true
}
```

The fixed value is displayed in Form Filler.

### Hidden constant

A hidden constant supplies a fixed value without displaying the field.

```json
{
    "id": "country",
    "label": "Country",
    "type": "constant",
    "value": "New Zealand",
    "visible": false
}
```

Reference the constant in a mapping using its field ID.

```json
{
    "value": "{country}",
    "targets": ["#country"]
}
```

Hidden constants remain readable in the JSON configuration.

Do not use them to store passwords, access tokens or other confidential credentials.

### Dropdown

Dropdown options can contain simple strings.

```json
{
    "id": "priority",
    "label": "Priority",
    "type": "dropdown",
    "options": [
        "Low",
        "Normal",
        "High"
    ],
    "default": "Normal"
}
```

When a website uses different displayed labels and underlying values, define each option as an object.

```json
{
    "id": "country",
    "label": "Country",
    "type": "dropdown",
    "options": [
        {
            "value": "NZ",
            "label": "New Zealand"
        },
        {
            "value": "AU",
            "label": "Australia"
        },
        {
            "value": "GB",
            "label": "United Kingdom"
        }
    ],
    "default": "NZ"
}
```

The `label` is displayed to the user.

The `value` is supplied to the mapping.

The default must match an available option value.

### Automatically detected dropdown options

Config Builder reads supported native website dropdown options and preserves their values and labels.

Empty and disabled options are excluded.

The mapping editor accepts one option per line.

```text
NZ=New Zealand
AU=Australia
GB=United Kingdom
```

Config Builder converts these entries into JSON option objects.

Each option requires a unique value.

When sharing a dropdown across multiple destinations, every configured option value must be supported by the destinations with detected options.

### Field validation

The following field demonstrates a four-digit postcode requirement.

```json
{
    "id": "postcode",
    "label": "Postcode",
    "type": "text",
    "required": true,
    "min_length": 4,
    "max_length": 4,
    "pattern": "[0-9]{4}",
    "placeholder": "8011"
}
```

Use a text field for postcodes that may begin with zero.

Include a `validate` action in the workflow when field validation is required.

[Back to top](#configuration-guide)

## 4. Field Mappings

Mappings connect Form Filler values to website destinations.

Place mapping objects inside the form's `mappings` array.

### Mapping properties

| Property | Purpose |
|---|---|
| `value` | Field placeholder, combined template or fixed text |
| `targets` | Array of website CSS selectors |
| `group` | Optional mapping group |

Every referenced field must exist within the same Form Filler form.

A single placeholder preserves the field value's type.

Combined placeholders produce trimmed text.

### Single destination

```json
{
    "value": "{email}",
    "targets": ["#email"]
}
```

This mapping supplies the value of the `email` field to the website element identified by `#email`.

### Multiple destinations

One mapping can populate several website destinations.

```json
{
    "value": "{email}",
    "targets": [
        "#email",
        "#confirmEmail"
    ]
}
```

The user enters the email address once.

Both website fields receive the same value.

### Shared fields

Config Builder supports multiple website destinations referencing the same Form Filler field.

The field is defined once.

```json
{
    "id": "email",
    "label": "Email Address",
    "type": "email",
    "required": true
}
```

Each included website row can then generate a separate mapping.

```json
[
    {
        "value": "{email}",
        "targets": ["#email"]
    },
    {
        "value": "{email}",
        "targets": ["#confirmEmail"]
    },
    {
        "value": "{email}",
        "targets": ["#billingEmail"]
    }
]
```

All three mappings reference the same field ID.

This allows individual website destinations to retain their own selectors and mapping groups.

### Field type compatibility

Config Builder supports sharing between compatible field types.

This accommodates websites that use different HTML input types for equivalent information.

The following field types are mutually compatible.

| Field type | Compatible source types |
|---|---|
| `text` | `text`, `email`, `tel`, `url`, `textarea` |
| `email` | `text`, `email`, `tel`, `url`, `textarea` |
| `tel` | `text`, `email`, `tel`, `url`, `textarea` |
| `url` | `text`, `email`, `tel`, `url`, `textarea` |
| `textarea` | `text`, `email`, `tel`, `url`, `textarea` |

The following field types require matching source types.

| Field type | Compatible source types |
|---|---|
| `number` | `number` |
| `date` | `date` |
| `time` | `time` |
| `checkbox` | `checkbox` |
| `dropdown` | `dropdown` with compatible options |

Lookup and constant fields cannot be directly linked through the sharing dropdown.

### Mixed field types

A website may define a contact email address using an HTML email input and an accounts email address using a standard text input.

Both destinations can reference the same Form Filler email field.

| Website destination | Website type | Form Filler type | Mapping value |
|---|---|---|---|
| Contact Email | `email` | `email` | `{email}` |
| Accounts Email | `text` | `email` | `{email}` |
| Accounts Email CC | `text` | `email` | `{email}` |

The selected source field determines the exported field type, input control and validation behaviour.

The original website control type remains available for reference during configuration.

Each website destination retains its own CSS selector and optional mapping group.

### Shared field validation

Config Builder applies the following rules when linking fields.

- Both fields must belong to the same Form Filler draft.
- Field types must be compatible.
- Conflicting default values are rejected.
- An existing default value is retained when the other field has no default.
- Required status is retained when either field is required.
- Shared dropdown options must be supported by the destination.
- Independent fields retain unique field identifiers.
- Excluded destinations are omitted from the generated mappings.

Separating a shared field creates an independent copy of its current settings with a unique field ID.

Field sharing requires no additional JSON properties or changes to the configuration file format.

### Sharing across mapping groups

A shared field can supply information to different website sections.

```json
[
    {
        "group": "customer",
        "value": "{email}",
        "targets": ["#customerEmail"]
    },
    {
        "group": "billing",
        "value": "{email}",
        "targets": ["#billingEmail"]
    }
]
```

The workflow can populate each group separately when the corresponding website section becomes available.

### Separating shared fields

Selecting **New Form Filler field** in Config Builder creates an independent source field for the selected destination.

The exported configuration then contains separate field definitions.

```json
[
    {
        "id": "customer_email",
        "label": "Customer Email",
        "type": "email"
    },
    {
        "id": "billing_email",
        "label": "Billing Email",
        "type": "email"
    }
]
```

The corresponding mappings reference their individual field IDs.

```json
[
    {
        "value": "{customer_email}",
        "targets": ["#customerEmail"]
    },
    {
        "value": "{billing_email}",
        "targets": ["#billingEmail"]
    }
]
```

### Combined values

Multiple field values can be combined into a single website destination.

```json
{
    "value": "{first_name} {last_name}",
    "targets": ["#fullName"]
}
```

Another example combines address information.

```json
{
    "value": "{street}, {suburb}, {city} {postcode}",
    "targets": ["#fullAddress"]
}
```

Literal punctuation remains part of the resulting value even when individual fields are empty.

### Fixed mapping values

A mapping can supply literal text directly.

```json
{
    "value": "New Zealand",
    "targets": ["#country"]
}
```

This approach requires no corresponding input field.

Use a constant field when the fixed value needs to be reused, displayed or managed through the field configuration.

### Mapping groups

The optional `group` property assigns a mapping to a named group.

Groups allow workflows to populate particular website sections independently.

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

To populate only the details group, add the following object to a button's `steps` array.

```json
{
    "action": "populate",
    "group": "details"
}
```

Omitting `group` processes all mappings.

Group names are case-sensitive and must match at least one mapping.

The relevant website section must be available when its mapping group is populated.

### Finding CSS selectors

Start with **Config Builder → Detect Fields → Edit** to inspect the suggested selector.

Where possible, use stable website identifiers.

To identify a selector manually, follow these steps.

1. Open the target website.
2. Right-click the required field.
3. Select **Inspect**.
4. Identify the element's HTML attributes.
5. Construct a unique CSS selector.

| Attribute | Selector example |
|---|---|
| ID | `#email` |
| Name | `input[name='email']` |
| Data attribute | `[data-testid='email']` |
| Class | `.email-field` |
| ID prefix | `input[id^='customer-']` |
| Form and field | `#customerForm input[name='email']` |

Each destination selector should identify exactly one website element.

Selectors based on field position are more likely to require updating when a website layout changes.

### Destination conflicts

Avoid assigning the same website destination to multiple independent fields.

Config Builder rejects duplicate included destination selectors.

During population, conflicting values for the same destination can cause the workflow to fail.

Use shared fields or combined values where appropriate.

[Back to top](#configuration-guide)

## 5. CSV Lookups

For the visual builder walkthrough, see [Use a CSV lookup](USER_GUIDE.md#use-a-csv-lookup).

Lookup fields provide autocomplete suggestions using local CSV files.

Selecting a record can populate several Form Filler fields simultaneously.

### Example CSV file

The following records demonstrate the structure of `christchurchStreets.csv`.

```csv
Street,Suburb,City,Postcode
Abberfield Lane,St Albans,Christchurch,8014
Abberley Crescent,St Albans,Christchurch,8014
```

The first row contains the column headings.

### Lookup field

Add the following field to a section's `fields` array.

```json
{
    "id": "address",
    "label": "Street Address",
    "type": "lookup",
    "source": "christchurchStreets.csv",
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

The destination fields `suburb`, `city` and `postcode` must also exist in the same form.

### Destination fields

```json
[
    {
        "id": "suburb",
        "label": "Suburb",
        "type": "text"
    },
    {
        "id": "city",
        "label": "City",
        "type": "text"
    },
    {
        "id": "postcode",
        "label": "Postcode",
        "type": "text"
    }
]
```

### Lookup properties

| Property | Purpose |
|---|---|
| `source` | CSV filename or relative path |
| `search_fields` | CSV columns to search |
| `display` | Suggestion display format |
| `populate` | CSV column to Form Filler field mapping |
| `minimum_characters` | Minimum characters before searching |
| `maximum_results` | Maximum number of suggestions |
| `case_sensitive` | Enables case-sensitive searching |
| `allow_free_text` | Allows manual entry |
| `auto_select` | Automatically selects a single result |
| `ignore_leading_number` | Ignores leading house numbers during searching |
| `preserve_leading_number` | Retains the entered house number |

### Search fields

The `search_fields` array specifies which CSV columns are searched.

```json
{
    "search_fields": [
        "Street",
        "Suburb",
        "Postcode"
    ]
}
```

### Display format

The `display` property determines how suggestions appear.

```json
{
    "display": "{Street}, {Suburb}, {City}, {Postcode}"
}
```

The placeholders in a lookup display reference CSV column headings.

Mapping placeholders elsewhere in the configuration reference Form Filler field IDs.

### Populate settings

The `populate` object connects CSV column headings to Form Filler field IDs.

```json
{
    "populate": {
        "Street": "address",
        "Suburb": "suburb",
        "City": "city",
        "Postcode": "postcode"
    }
}
```

| CSV column | Form Filler field ID |
|---|---|
| Street | `address` |
| Suburb | `suburb` |
| City | `city` |
| Postcode | `postcode` |

Config Builder validates that lookup destination fields are included in the exported configuration.

### House-number handling

The following settings support address searching with a house number.

```json
{
    "ignore_leading_number": true,
    "preserve_leading_number": true
}
```

For example, entering `123 Riccarton Road` allows the lookup to search for the street while retaining the entered house number.

### Shared lookup settings

A top-level `lookup` object can supply common lookup behaviour.

```json
{
    "lookup": {
        "minimum_characters": 3,
        "maximum_results": 10,
        "case_sensitive": false
    }
}
```

Individual field settings take precedence over shared settings.

The default search starts after three characters, returns up to ten suggestions and ignores case.

### Selecting and updating CSV files

1. Click **Select Lookup Folder**.
2. Select the folder containing the required CSV files.
3. Ensure the configured filenames and relative paths match.
4. Check that the CSV column headings match the lookup configuration.

Use paths relative to the selected folder.

```json
{
    "source": "addresses/Streets.csv"
}
```

This refers to a CSV file inside an `addresses` subfolder.

Absolute paths and parent-directory traversal are rejected.

The selected folder must contain the required CSV files for every form in the configuration.

Missing, duplicate or zero-byte required files are rejected.

Unrelated files are ignored.

Reloading JSON for the same website origin can reuse compatible loaded CSV files.

Switching website origins clears the active lookups.

If no form requires a lookup, the Lookup Folder control is hidden.

After editing an original CSV file, select its folder again to refresh the loaded copy.

[Back to top](#configuration-guide)

## 6. Workflow Buttons

Workflow buttons execute configured actions in sequence.

Place button definitions inside the form's `buttons` array.

### Button properties

| Property | Purpose |
|---|---|
| `label` | Displayed button text |
| `style` | Optional button appearance |
| `confirm` | Request confirmation before starting |
| `confirm_message` | Custom confirmation message |
| `steps` | Ordered workflow actions |

### Supported actions

| Action | Purpose | Additional properties |
|---|---|---|
| `validate` | Validate form fields | None |
| `populate` | Fill website fields | Optional `group` |
| `clear` | Reset local form values | None |
| `confirm` | Request confirmation | `message` |
| `click` | Click a website element | `selector` |
| `select` | Select a website dropdown option | `selector`, `value` |
| `read` | Read a website value | `selector`, `store_as`, optional `attribute` |
| `wait_for` | Wait for a visible element | `selector`, `timeout` |
| `wait_until_gone` | Wait for an element to disappear | `selector`, `timeout` |
| `navigate` | Navigate within the website | `url` |
| `focus_tab` | Activate the target browser tab | None |
| `open_tab` | Open and connect a new browser tab | None |

Workflow timeouts are specified in milliseconds.

### Clear button

```json
{
    "label": "Clear",
    "style": "secondary",
    "steps": [
        {
            "action": "clear"
        }
    ]
}
```

This resets the local Form Filler values.

Website fields already populated remain unchanged.

### Standard Fill Form button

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

This is the standard filling sequence generated by Config Builder.

The workflow validates the local form, populates the website and focuses its browser tab.

### Confirmation

A button can request confirmation before running.

```json
{
    "label": "Populate Customer",
    "confirm": true,
    "confirm_message": "Populate the current customer record?",
    "steps": [
        {
            "action": "validate"
        },
        {
            "action": "populate"
        }
    ]
}
```

A confirmation can also be placed between individual workflow actions.

```json
{
    "action": "confirm",
    "message": "Continue with the next step?"
}
```

Cancelling stops the workflow.

### Opening a new browser tab

An `open_tab` step opens the configured website address in a fresh background tab.

Grant website access through **Connect** first.

```json
{
    "label": "Open New Tab",
    "style": "secondary",
    "steps": [
        {
            "action": "open_tab"
        }
    ]
}
```

The previous browser tab remains open.

Subsequent workflow actions target the new tab.

Add `focus_tab` after `open_tab` to bring the new tab to the foreground.

The following button opens a fresh website tab and clears the local form after the connection succeeds.

```json
{
    "label": "New Customer",
    "style": "secondary",
    "steps": [
        {
            "action": "open_tab"
        },
        {
            "action": "clear"
        },
        {
            "action": "focus_tab"
        }
    ]
}
```

Place `open_tab` before actions requiring the new website connection.

A failed `open_tab` stops the workflow.

The action uses the configured website URL and browser connection timeout.

### Navigation

Use `navigate` to change the page in the connected browser tab.

```json
{
    "action": "navigate",
    "url": "/orders?id={order_id}"
}
```

Define the `order_id` field in the form.

Relative URLs resolve against the current website page.

Navigation must remain within the configured website origin.

The workflow waits for the destination to load and checks the resulting URL.

Unexpected redirects can disconnect the target.

### Clicking a website element

```json
{
    "action": "click",
    "selector": "#customer-details-tab"
}
```

The selector must identify the intended website element.

Review the effect of the website button before automating it.

### Waiting for an element

Dynamic websites may require additional time to display fields after an interaction.

```json
{
    "action": "wait_for",
    "selector": "#customerName",
    "timeout": 10000
}
```

This waits up to ten seconds for the element to become visible.

### Waiting for an element to disappear

```json
{
    "action": "wait_until_gone",
    "selector": ".loading-spinner",
    "timeout": 15000
}
```

This can be used when a website displays a loading indicator during processing.

### Reading a website value

```json
{
    "action": "read",
    "selector": "#customerReference",
    "store_as": "customer_reference"
}
```

The retrieved value is stored as a workflow variable for subsequent actions.

An optional attribute can be specified.

```json
{
    "action": "read",
    "selector": "#customerRecord",
    "attribute": "data-customer-id",
    "store_as": "customer_id"
}
```

### Standard website dropdowns

For a native HTML `select` control, the requested value can be an option's underlying value or displayed text.

```json
{
    "action": "select",
    "selector": "#priority",
    "value": "Normal"
}
```

A field placeholder can also supply the selection.

```json
{
    "action": "select",
    "selector": "#country",
    "value": "{country}"
}
```

If more than one enabled option matches, the action fails.

### Searchable website dropdowns

Some websites use searchable text inputs with dynamically generated option lists.

For a compatible input with `role="combobox"`, configure the search input, available options and displayed selected value.

```json
{
    "action": "select",
    "selector": "#organisation[role='combobox']",
    "option_selector": "#organisation-menu [role='option']",
    "selected_selector": "#organisation-container .selected-value",
    "value": "Example Organisation",
    "timeout": 10000
}
```

| Property | Purpose |
|---|---|
| `selector` | Unique searchable dropdown input |
| `option_selector` | Candidate options within the relevant dropdown menu |
| `selected_selector` | Element displaying the selected value |
| `value` | Exact option text or field placeholder |
| `timeout` | Optional time limit in milliseconds |

If the requested value is already displayed, no additional selection is required.

Otherwise, WebFormFiller performs the following actions.

1. Focuses the search input.
2. Enters the requested value.
3. Waits for an exact visible and enabled option.
4. Selects the matching option.
5. Verifies the displayed selection.

Option text matching is case-sensitive.

Multiple exact matching options cause an error.

Keep the option selector limited to the relevant dropdown menu.

The selected-value selector must identify at most one visible element.

Avoid mapping directly to hidden inputs used internally by custom dropdowns.

### Multi-tab forms

Website tabs are sections within a website. Browser tabs are separate pages managed by Firefox.

Config Builder can detect supported website tabs and organise their fields.

Additional workflow actions may be required to activate each website tab during population.

Use `click` and `wait_for` before populating the relevant mapping group.

The following example uses the `details` and `billing` groups defined in Section 4.

```json
{
    "label": "Fill Form",
    "steps": [
        {
            "action": "validate"
        },
        {
            "action": "focus_tab"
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
        }
    ]
}
```

This example performs the following sequence.

1. Validates the local form.
2. Activates the website browser tab.
3. Opens the Details section.
4. Populates the details group.
5. Opens the Billing section.
6. Populates the billing group.
7. Returns to Details for review.

The example assumes switching website sections leaves the URL unchanged.

Adapt the selectors to the actual website.

Test with fictional information and verify that both sections retain their values after switching.

### Fill and submit

**The following example can submit website information.**

Test the population workflow independently before enabling submission.

```json
{
    "label": "Fill and Submit",
    "steps": [
        {
            "action": "validate"
        },
        {
            "action": "populate"
        },
        {
            "action": "focus_tab"
        },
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

Always verify the submit button selector.

Keep `stop_on_error` enabled for workflows containing submission actions.

Omit the submit action when manual review and submission are preferred.

[Back to top](#configuration-guide)

## 7. Workflow settings

Workflow settings can be defined at website or form level.

Form-level settings override the corresponding website settings.

### Default settings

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
| `default_timeout` | `10000` | Default action timeout in milliseconds |
| `stop_on_error` | `true` | Stop the workflow when an action fails |
| `overwrite_existing` | `true` | Allow existing website values to be replaced |
| `skip_empty_values` | `true` | Skip mappings containing empty values |

Failed validation and failed `open_tab` actions always stop execution.

### Website-level settings

Add the `workflow` object alongside the website's `url` and `forms` properties.

These settings apply to every form unless overridden.

### Form-level settings

Add the `workflow` object inside an individual form to override selected website settings.

```json
{
    "workflow": {
        "overwrite_existing": false
    }
}
```

Other workflow settings continue to use the applicable shared or default values.

### Action timeout

An individual workflow action can override the default timeout where supported.

```json
{
    "action": "wait_for",
    "selector": "#customerName",
    "timeout": 20000
}
```

This action waits up to twenty seconds.

Workflow action timeouts are independent of the automatic locking preference.

### Empty values and overwriting

| `overwrite_existing` | `skip_empty_values` | Empty mapping | Different non-empty value in an occupied field |
|---|---|---|---|
| `true` | `true` | Skip | Replace |
| `true` | `false` | Send empty value | Replace |
| `false` | `true` | Skip | Report a conflict |
| `false` | `false` | Skip | Report a conflict |

The default behaviour preserves an existing website value when its mapped input is blank.

Empty values include the following.

- `null`
- An undefined value on a known field.
- An empty string.
- Whitespace-only text.

Numeric `0` and Boolean `false` are valid values.

The check applies to the final resolved mapping value.

For example, the following template still supplies the first name when the last name is blank.

```json
{
    "value": "{first_name} {last_name}",
    "targets": ["#fullName"]
}
```

Literal separators can leave a non-empty result even when the referenced fields are empty.

If every mapping is skipped, the workflow reports **No fields available to populate.**

### Prevent overwriting existing information

```json
{
    "workflow": {
        "overwrite_existing": false,
        "skip_empty_values": true
    }
}
```

A conflicting website value can prevent the entire population step from completing.

### Allow empty values to clear website fields

```json
{
    "workflow": {
        "overwrite_existing": true,
        "skip_empty_values": false
    }
}
```

Use this combination only when empty Form Filler values should deliberately clear supported website destinations.

[Back to top](#configuration-guide)

## 8. Inspecting a configuration

WebFormFiller provides several ways to inspect configuration information.

| Control | Purpose |
|---|---|
| Detected Fields | Review and configure website destinations |
| Generated mapping | Review the current builder draft |
| Preview JSON | Inspect the generated configuration before export |
| View Config | Inspect the loaded JSON configuration |
| Config Overview | Review loaded mappings, lookups and workflow actions |
| Help | Open offline documentation |
| Theme | Switch between light and dark mode |

### Generated mapping

Use the generated mapping during configuration creation.

It shows how individual Form Filler fields connect to website fields across detected forms and website tabs.

### Preview JSON

Use Preview JSON to examine the generated file before exporting.

Check the following information.

- Website address.
- Form name.
- Field identifiers.
- Shared field references.
- Default values.
- Constants.
- Dropdown options.
- CSV filenames.
- Destination selectors.
- Mapping groups.
- Workflow buttons.

### View Config

View Config displays the JSON currently loaded into Form Filler.

It is useful when checking the contents of an existing configuration.

### Config Overview

Config Overview provides a readable summary of the loaded configuration.

Use it to review mappings, lookup settings and workflow actions without manually reading the complete JSON file.

View Config and Config Overview preserve entered Form Filler values.

### Offline documentation

Both documentation guides are included in the extension.

- [User Guide](USER_GUIDE.md)
- [Configuration Guide](CONFIGURATION.md)

External websites and example downloads require an internet connection.

[Back to top](#configuration-guide)

## 9. Complete Examples

The project contains complete example configurations and a sample CSV database.

Use GitHub's **Download raw file** button to save a local copy.

### Standard form

[roboFormNoLookupConfig.json](https://github.com/nigelgalbraith/WebFormFiller/blob/main/config-sample/roboFormNoLookupConfig.json)

Demonstrates the following features.

- Standard input fields.
- Required fields.
- Default values.
- Hidden constants.
- Website mappings.
- Workflow buttons.
- Opening a new browser tab.

### Christchurch address lookup

[roboFormChristchurchConfig.json](https://github.com/nigelgalbraith/WebFormFiller/blob/main/config-sample/roboFormChristchurchConfig.json)

Demonstrates the following additional features.

- CSV autocomplete.
- Multiple search columns.
- Suggestion formatting.
- House-number handling.
- Automatic population of related fields.

### Christchurch street database

[christchurchStreets.csv](https://github.com/nigelgalbraith/WebFormFiller/blob/main/lookups-sample/christchurchStreets.csv)

The sample database contains the following columns.

| Column | Contents |
|---|---|
| Street | Street name |
| Suburb | Suburb name |
| City | City name |
| Postcode | Postal code |

### Test the examples

1. Open the [RoboForm test page](https://www.roboform.com/filling-test-all-fields).
2. Launch WebFormFiller.
3. Load the required JSON configuration.
4. Select the CSV folder if using the Christchurch example.
5. Enter fictional customer information.
6. Click **Fill Form**.
7. Review the website fields.

For the address lookup example, try entering `123 Riccarton Road`.

Configurations and lookup files can be customised without rebuilding or reinstalling the extension.

[Back to top](#configuration-guide)

## 10. Configuration validation

WebFormFiller checks configuration structure when loading JSON files.

Config Builder performs additional checks before generating an export.

### Website validation

The website configuration requires the following.

- A valid website address.
- A supported HTTP or HTTPS protocol.
- A forms array containing at least one form.
- Unique form identifiers.

### Form validation

Each form requires the following.

- A valid form identifier.
- At least one section.
- A fields array within each section.
- Unique field identifiers.
- A mappings array.
- At least one workflow button.

### Field validation

Check that each field contains a valid identifier and supported type.

Config Builder also checks applicable field settings.

| Field type | Additional requirements |
|---|---|
| `dropdown` | Valid options and compatible destination values |
| `lookup` | CSV source and valid destination references |
| `constant` | Appropriate fixed value configuration |
| `checkbox` | Boolean default where supplied |

### Mapping validation

Each mapping requires the following.

- A non-empty mapping value or field template.
- At least one destination selector.
- Valid CSS selector syntax.
- Existing field references.

Config Builder also rejects conflicting included destination selectors.

Selector syntax validation does not guarantee that the website element currently exists.

The destination is checked during website interaction.

### Workflow validation

Each workflow button requires the following.

- A displayed label.
- A non-empty steps array.
- An action name for each step.

Additional action-specific requirements are checked during workflow execution.

### JSON formatting

Configuration files must contain valid JSON.

- Use double quotation marks for property names and string values.
- Use `true` and `false` for Boolean values.
- Use square brackets for arrays.
- Use curly brackets for objects.
- Separate properties with commas.
- Avoid trailing commas.
- Do not include JavaScript comments.
- Save the file using UTF-8 encoding.

### Testing edited configurations

1. Keep a backup of the original JSON file.
2. Save the edited configuration.
3. Return to Form Filler.
4. Click **Load Configuration**.
5. Select the edited file.
6. Review Config Overview.
7. Test using fictional information.
8. Verify every website destination before using real information.

Loading another configuration for a remembered website can update its saved copy.

[Back to top](#configuration-guide)

## 11. Storage and automatic locking

Website configurations describe form behaviour.

Password management, remembered storage and automatic locking are managed separately by the extension.

### Remembered configurations

When **Remember Config** is enabled, WebFormFiller stores encrypted copies of the configuration and referenced CSV files within the current Firefox profile.

One remembered entry is maintained per website origin.

The following information is included where applicable.

- Configuration filename.
- JSON configuration.
- Referenced CSV filenames.
- Relative CSV paths.
- CSV contents.

The website origin remains visible so the extension can locate saved entries before unlocking.

Original files remain unchanged.

### Updating remembered configurations

Loading a replacement configuration for the same remembered website can update its encrypted copy.

If required CSV files are unavailable, the previous saved entry remains until a valid lookup folder is selected.

Saving a configuration without lookups removes previous stored CSV copies for that origin.

### Automatic locking preferences

Automatic locking is configured through **Configuration Lock → Auto-lock**.

| Option | Stored value |
|---|---:|
| 5 minutes | `5` |
| 15 minutes | `15` |
| 30 minutes | `30` |
| 1 hour | `60` |
| On browser restart | `0` |

The default value is `0`.

This disables inactivity-based locking while retaining manual locking and browser restart locking.

The preference is stored locally using the following storage key.

```text
webformfiller:autoLockMinutes
```

The selected preference applies across WebFormFiller tabs and browser sessions.

The last activity timestamp is maintained in browser session storage.

### Automatic locking behaviour

When the selected inactivity timeout expires, WebFormFiller performs the following actions.

- Removes the unlocked session encryption key.
- Locks remembered settings.
- Clears loaded configurations across open Form Filler tabs.
- Clears loaded CSV lookups.
- Clears active Form Filler entries.

Encrypted remembered configurations remain available after unlocking.

Automatic locking does not clear separate Config Builder drafts, original files or information already placed on websites.

### Configuration independence

The automatic locking preference is managed through the application interface.

It is excluded from exported website JSON configurations.

Changing the following workflow property affects website interaction timeouts only.

```json
{
    "workflow": {
        "default_timeout": 10000
    }
}
```

| Setting | Unit | Purpose |
|---|---|---|
| `default_timeout` | Milliseconds | Workflow action timeout |
| `timeout` | Milliseconds | Individual workflow action timeout |
| Auto-lock | Minutes | Remembered storage inactivity timeout |

A website configuration cannot change the user's automatic locking preference through these workflow settings.

### Password recovery

Password and recovery settings apply across all remembered websites in the current Firefox profile.

See the following sections of the User Guide.

- [Remember a website](USER_GUIDE.md#remember-a-website)
- [Automatic locking](USER_GUIDE.md#automatic-locking)
- [Manage your password](USER_GUIDE.md#manage-your-password)

### Configuration privacy

Exported JSON files remain unencrypted.

Keep private configurations, customer information, CSV databases and recovery keys outside public repositories.

Review website URLs, default values, constants and workflow actions before sharing a configuration.

[Back to top](#configuration-guide)

## 12. Troubleshooting

### Configuration errors

| Problem | Possible cause |
|---|---|
| Invalid JSON | Missing quotation marks, incorrect brackets or trailing commas |
| Duplicate form ID | Multiple forms share the same identifier |
| Duplicate field ID | Independent fields share the same identifier |
| Unknown field reference | A mapping references a missing field |
| Missing mapping targets | A mapping has no destination selectors |
| Invalid CSS selector | Incorrect selector syntax |
| Unsupported field type | An unrecognised field type was specified |
| Missing dropdown options | A dropdown has no valid options |
| Invalid default option | The configured default does not match an available option |
| Missing lookup source | The lookup field has no valid CSV source |

### Mapping problems

| Problem | What to check |
|---|---|
| A destination receives the wrong value | Check its mapping placeholder |
| Two fields change together | Check whether they share a source field |
| A shared dropdown fails validation | Check the available values on every destination |
| A field cannot be located | Inspect the website selector |
| Multiple elements match | Use a more specific selector |
| A hidden website section fails to populate | Activate the section before populating its mapping group |
| No fields available to populate | Check included mappings and empty-value settings |
| Existing website information causes a conflict | Review `overwrite_existing` |

### Lookup problems

| Problem | What to check |
|---|---|
| Missing CSV file | Check the filename and relative path |
| Missing CSV column | Check the CSV headings |
| No suggestions | Check search fields and minimum characters |
| Incorrect destination field | Check the `populate` object |
| Excluded destination field | Include the referenced field in Config Builder |
| Old lookup information | Select the CSV folder again |

### Workflow problems

| Problem | What to check |
|---|---|
| Action timeout | Check the selector and website loading time |
| Website tab disconnected | Check the configured URL and website permissions |
| Mapping group unavailable | Check the group name and letter case |
| Dropdown selection fails | Check option values and selectors |
| Workflow stops during validation | Complete required fields and correct invalid values |
| Navigation fails | Check that the destination remains within the configured origin |
| Automatic locking interrupts work | Review the application Auto-lock preference |

### Website limitations

- Website layout changes may require updated selectors.
- Some dynamic forms require the website browser tab to be active.
- Fields loaded after detection may require another scan.
- Embedded iframe and shadow DOM fields are unsupported.
- Custom searchable dropdowns require compatible selectors.
- Website tabs may require explicit navigation actions.
- Website access remains subject to browser permissions and website restrictions.

For further assistance, record the WebFormFiller version, Firefox version, exact error message and steps required to reproduce the issue.

Remove private information before sharing configuration examples or screenshots.

Never share your master password or recovery key.

[Back to top](#configuration-guide)