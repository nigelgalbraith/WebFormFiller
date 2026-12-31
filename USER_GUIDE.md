# WebFormFiller user guide

**Version 1.1.3 · Firefox desktop**

WebFormFiller lets you enter details in a separate Firefox tab and fill a website form when you are ready.

It is free and requires no WebFormFiller account. If a website requires sign-in, you will still need to sign in there.

## Getting started

| What would you like to do? | Start here |
|---|---|
| Install the extension | [Install WebFormFiller](#install-webformfiller) |
| Try the supplied example | [Try your first form](#try-your-first-form) |
| Create your own configuration | [Build a configuration](#build-a-configuration) |
| Enter a value once and use it several times | [Share a field](#share-a-field) |
| Set default and fixed values | [Defaults and constants](#defaults-and-constants) |
| Configure dropdown options | [Dropdown fields](#dropdown-fields) |
| Use an existing JSON file | [Fill a form](#fill-a-form) |
| Find an address as you type | [Use a CSV lookup](#use-a-csv-lookup) |
| Stop loading files every time | [Remember a website](#remember-a-website) |
| Automatically lock remembered settings | [Automatic locking](#automatic-locking) |
| Change or recover your password | [Manage your password](#manage-your-password) |
| Fix a problem | [Troubleshooting](#troubleshooting) |

Click **Help** to open the documentation in a separate tab without interrupting your current form or configuration draft.

Use the navigation buttons to switch between the **User Guide** and [Configuration Guide](CONFIGURATION.md).

Both guides work offline. Sample downloads and external websites require an internet connection.

## Install WebFormFiller

1. Open [GitHub Releases](https://github.com/nigelgalbraith/WebFormFiller/releases).
2. Look under **Assets** for the signed `.xpi` file.
3. Download the file.
4. Enter `about:addons` in the Firefox address bar.
5. Open the gear menu.
6. Choose **Install Add-on From File…**.
7. Select the downloaded file and confirm installation.

Open a website and choose **Web Form Filler** from Firefox's Extensions menu.

If the release only contains source archives or an unsigned ZIP, see the [temporary installation instructions](https://github.com/nigelgalbraith/WebFormFiller#temporary-installation).

Temporary installations are removed when Firefox restarts.

[Back to top](#webformfiller-user-guide)

## Try your first form

Use fictional information for this exercise.

Websites can read values placed into their fields before you submit the form.

### Load the example

1. Download [roboFormNoLookupConfig.json](https://github.com/nigelgalbraith/WebFormFiller/blob/main/config-sample/roboFormNoLookupConfig.json) using GitHub's **Download raw file** button.
2. Open the [RoboForm test page](https://www.roboform.com/filling-test-all-fields).
3. With the website tab active, launch **Web Form Filler**.
4. Keep both tabs open.
5. Click **Load Configuration**.
6. Select the downloaded JSON file.
7. Click **Connect** if prompted and approve website access.

If you already have the project source folder, the example configuration is available in `config-sample`.

### Enter some details

Under **Customer Details**, enter the following information.

| Field | Example |
|---|---|
| First Name | Alex |
| Last Name | Example |
| City | Christchurch |

Leave **Remember Config** unticked for this exercise.

Click **Fill Form**.

Firefox should switch to the test website. Check that the corresponding website fields contain your information.

The example configuration supplies Christchurch as the default city and New Zealand as a fixed country.

The example's **Fill Form** button does not submit the website form.

### Clear the form

Return to WebFormFiller and click **Clear**.

This resets the WebFormFiller form to its initial values.

Information already placed on the website remains there.

[Back to top](#webformfiller-user-guide)

## Build a configuration

Config Builder allows you to create a reusable configuration without writing JSON.

Before starting, it helps to understand a few terms.

| Term | Meaning |
|---|---|
| Configuration | A JSON file containing your form settings |
| Website field | A destination on the website |
| Form Filler field | A field where you enter information in WebFormFiller |
| Mapping | A connection between a Form Filler field and a website destination |
| Selector | The information used to locate a website field |
| Draft | Your current configuration before exporting |
| Constant | A fixed value supplied automatically |
| Lookup | A field that searches information stored in a CSV file |

### Choose a page

1. Open the website you want to configure.
2. Navigate to the exact form you want to fill.
3. Wait for the page to finish loading.
4. Expand any sections containing fields you want to include.
5. Launch WebFormFiller.
6. Click **Config Builder**.
7. Select the website under **Website Tab**.
8. Check the displayed website address.
9. Click **Detect Fields**.
10. Approve website access if prompted.

The website list contains tabs from the current Firefox window.

Click **Refresh Tabs** if you have opened or navigated a website since opening Config Builder.

Switching between Form Filler and Config Builder reloads the extension page. Finish any unsaved work before switching.

### Detect additional website tabs

Some websites organise information into tabs within the website itself.

For example, a customer management website might contain the following tabs.

- Customer Details
- Contact Information
- Billing Address
- Delivery Address

Where supported, Config Builder can offer to scan additional website tabs.

Accepting the scan allows WebFormFiller to switch between these tabs, inspect their fields and restore the original selection afterwards.

Switching website tabs can affect unsaved website information.

Cancel the additional scan if you want to inspect only the fields already loaded.

### Understand the detected fields

Config Builder organises detected fields according to the website's structure.

Depending on the website, you may see the following groups.

- Website tabs.
- Nested website tabs.
- Website forms.
- IDs outside forms.

Fields outside forms are controls that exist on the website without belonging to a standard website form.

Click a group heading to expand or collapse it.

| Button | Purpose |
|---|---|
| Expand all | Open all detected groups |
| Collapse all | Close all detected groups |
| Select Recommended | Include recommended fields |
| Deselect All | Exclude every detected field |

Collapsing a group does not change which fields are included.

### Choose your fields

For your first configuration, start with a small number of fields.

1. Click **Deselect All**.
2. Expand the required website form.
3. Tick **Include** beside the first-name field.
4. Tick **Include** beside the last-name field.
5. Review the generated mapping.

You can add more fields later.

**Select Recommended** adds suggested fields while keeping fields you have manually selected.

### Fields requiring review

Some fields are marked **Needs review** and initially excluded.

These can include the following.

- Checkboxes.
- Radio buttons.
- Dropdowns with missing options.
- Fields identified by their position on the page.
- Fields whose type requires confirmation.
- Fields detected in inactive website sections.

Click **Edit** to review their settings before including them.

Leave any field you are unsure about unticked.

### Understand the field settings

Each detected website field has a row containing its configuration settings.

| Column | What it does |
|---|---|
| Include | Adds the website destination to your configuration |
| Website ID | Identifies the website field |
| Type | Shows the detected website control type |
| Form Filler field | Selects where the website receives its value from |
| Default | Sets the initial value |
| Required | Requires a value before filling |
| Constant | Supplies a fixed value |
| Visible | Shows or hides a constant in Form Filler |
| Edit | Opens additional settings |

Some controls are available only for compatible field types.

[Back to top](#webformfiller-user-guide)

## Share a field

A shared field allows you to enter information once and use it in several places on a website.

For example, a website may request an email address and then ask you to confirm it.

Without sharing, you would enter the email address twice.

With sharing, both website fields receive the same value.

| Website field | Form Filler field |
|---|---|
| Email | Email Address |
| Confirm Email | Email Address |

### Connect two website fields

1. Detect the website fields.
2. Include both email fields.
3. Locate the first email field.
4. Check its Form Filler field name.
5. Open the **Form Filler field** dropdown on the confirmation row.
6. Select the existing email field.
7. Check the generated mapping.

Both website destinations should now appear under the same Form Filler field.

### Share fields across website tabs

Shared fields can also be used across different website forms and tabs.

For example, a customer name might be required in several locations.

| Website tab | Website field | Form Filler field |
|---|---|---|
| Customer Details | Name | Customer Name |
| Billing | Account Name | Customer Name |
| Delivery | Recipient | Customer Name |

You enter the customer name once.

All three destinations receive that value when the relevant website fields are available for filling.

Some websites require additional workflow steps to open hidden tabs before filling their fields.

### Separate a shared field

If a website destination needs its own value again, follow these steps.

1. Locate the website destination.
2. Open its **Form Filler field** dropdown.
3. Select **New Form Filler field**.
4. Edit the new field settings if required.
5. Review the generated mapping.

The destination now has an independent Form Filler field.

### Compatible field types

Some websites use different input types for the same information.

For example, a website might use an email field for contact information and a standard text field for accounts information.

WebFormFiller allows both destinations to share the same email address.

| Website field | Website type | Form Filler field |
|---|---|---|
| Contact Email | Email | Email Address |
| Accounts Email | Text | Email Address |
| Accounts Email CC | Text | Email Address |

You enter the email address once. All three destinations receive the same value.

The following text-based field types can share information with each other.

- Text.
- Email.
- Telephone.
- URL.
- Textarea.

Other field types have additional restrictions.

| Field type | Sharing restriction |
|---|---|
| Number | Other number fields |
| Date | Other date fields |
| Time | Other time fields |
| Checkbox | Other checkboxes |
| Dropdown | Dropdowns with compatible options |
| Lookup | Independent field |
| Constant | Independent field |

### Choosing the correct source field

The selected Form Filler field determines how information is entered and validated.

For example, when sharing an email address between an email field and a text field, select the email field as the source to retain email validation.

The original website type remains visible in the Type column.

### Important sharing behaviour

- Fields with identical labels remain independent until you link them.
- Only compatible fields appear as sharing choices.
- Conflicting default values must be resolved before sharing.
- Shared dropdowns require compatible options.
- Changes to a shared field's label, type or default affect every destination using that field.
- Website selectors remain associated with their individual destinations.
- Excluding one destination allows the remaining destinations to continue using the shared field.
- Selecting **New Form Filler field** separates a shared destination into an independent field.

[Back to top](#webformfiller-user-guide)

## Defaults and constants

Default values and constants reduce repeated typing.

### Default values

A default value appears when the form is loaded or reset.

You can change it before filling the website.

For example, you may complete most forms for customers living in Christchurch.

Set the **Default** value for City to `Christchurch`.

The city will already be entered when you open the form. You can replace it whenever required.

### Required fields

Tick **Required** when a field must contain a value before filling.

For example, you may require a first name and last name while leaving the mobile number optional.

If a required value is missing, WebFormFiller will ask you to complete it before continuing with a workflow that performs validation.

### Constants

A constant supplies the same fixed value each time.

For example, a business may always use the same company name or country.

1. Locate the required field.
2. Enable **Constant**.
3. Enter the fixed value.
4. Choose whether the value should be visible.
5. Review the generated mapping.

### Visible and hidden constants

| Setting | Behaviour |
|---|---|
| Visible enabled | Display the fixed value in Form Filler |
| Visible disabled | Supply the fixed value without displaying it in Form Filler |

A hidden constant remains part of the configuration.

**Never use hidden constants to store passwords or other secrets.**

Anyone who can read the exported JSON can read the fixed value.

### Choosing the correct setting

| Requirement | Setting |
|---|---|
| Start with Christchurch but allow changes | Default |
| Always use New Zealand | Constant |
| Always use a company name and display it | Visible constant |
| Supply a fixed reference without displaying it | Hidden constant |
| Require a customer name | Required |
| Use the same email address twice | Shared field |

[Back to top](#webformfiller-user-guide)

## Dropdown fields

Dropdowns allow you to choose from a list of available values.

### Automatically detected options

Config Builder can read options from supported website dropdowns.

For example, a country dropdown may contain the following information.

| Displayed option | Website value |
|---|---|
| New Zealand | NZ |
| Australia | AU |
| United Kingdom | GB |

The displayed option is what you see.

The website value is what the website expects to receive.

Config Builder preserves this relationship when detecting supported options.

Empty and disabled options are excluded.

### Choose a default option

1. Locate the dropdown field.
2. Review its available options.
3. Open the **Default** dropdown.
4. Choose the preferred option.
5. Include the field.

Choose **No default** if you want to select a value each time.

### Enter options manually

If the website options cannot be detected, click **Edit** and choose the `dropdown` field type.

Enter one option per line.

```text
New Zealand
Australia
United Kingdom
```

When the website uses different underlying values, enter each value and label separated by an equals sign.

```text
NZ=New Zealand
AU=Australia
GB=United Kingdom
```

In this example, the default value for New Zealand is `NZ`.

Each underlying value must be unique.

Click **Save Mapping** when finished.

### Searchable website dropdowns

Some websites use custom searchable controls instead of standard dropdowns.

These may require additional configuration.

See the [Configuration Guide](CONFIGURATION.md) for searchable dropdown settings.

[Back to top](#webformfiller-user-guide)

## Edit a mapping

Click **Edit** beside a detected website field to open the mapping editor.

The settings available depend on the selected field type.

### Basic settings

| Setting | Example | Purpose |
|---|---|---|
| Form name | Customer Details | Names the generated form |
| Field label | First Name | Sets the displayed field name |
| Field ID | `first_name` | Identifies the field within the configuration |
| Field type | `text` | Determines the control used to enter information |
| Required | Enabled | Checks for a value before filling |
| Default value | Alex | Supplies an initial value |

Changing the form name changes the name of the generated Form Filler form.

### Advanced field settings

Open **Advanced field settings** when additional configuration is required.

Depending on the field type, you can configure the following.

- Checkbox defaults.
- Fixed values.
- Constant visibility.
- Dropdown options.
- CSV lookup settings.
- Mapping groups.
- Website CSS selectors.
- Field inclusion.

### Field identifiers

Each independent Form Filler field requires a unique identifier.

Use short, meaningful identifiers.

| Field label | Suggested ID |
|---|---|
| First Name | `first_name` |
| Last Name | `last_name` |
| Street Address | `street_address` |
| Postcode | `postcode` |

The field label is displayed to the person completing the form.

The field ID is used internally by mappings and lookups.

### Website selectors

A CSS selector identifies a destination on the website.

Config Builder generates selectors automatically where possible.

Keep the detected selector unless you need to correct it.

When entering multiple destinations manually, place one selector on each line.

```text
#email
#confirm_email
```

For ordinary shared fields, using the **Form Filler field** dropdown is usually easier.

The same website destination cannot be assigned to conflicting included mappings.

### Mapping groups

A mapping group allows a custom workflow to fill a particular set of destinations.

For example, you could create separate groups for billing and delivery information.

The standard generated **Fill Form** button fills all included mappings.

See the [Configuration Guide](CONFIGURATION.md) for workflows that use mapping groups.

### Save your changes

Click **Save Mapping** to apply the changes to your draft.

Click **Cancel** to leave the mapping unchanged.

Saving a mapping does not export your configuration.

[Back to top](#webformfiller-user-guide)

## Review the generated mapping

The **Generated mapping** section shows how your Form Filler fields connect to the website.

It updates automatically whenever you include, exclude, edit, share or separate fields.

| Column | Meaning |
|---|---|
| Form Filler field | The source of the information |
| Website ID | The website destination |
| Website form | The website form containing the destination |
| Tab | The website tab containing the destination |

For example, a shared email address might appear as follows.

| Form Filler field | Website ID | Website form | Tab |
|---|---|---|---|
| Email Address | email | Customer | Details |
| Email Address | confirm_email | Customer | Details |
| Email Address | billing_email | Billing | Accounts |

This configuration allows one email address to populate three destinations.

Before exporting, check the following.

- Every required website destination is included.
- Shared fields point to the correct destinations.
- Independent fields have separate source fields.
- Default values are correct.
- Constants contain the intended values.
- Unwanted fields are excluded.

The generated mapping is read-only.

Return to **Detected Fields** or the mapping editor to make changes.

[Back to top](#webformfiller-user-guide)

## Export a configuration

### Preview the JSON

1. Review the generated mapping.
2. Check the website address.
3. Click **Preview JSON**.
4. Correct any reported errors.
5. Review the generated configuration.

You do not need to understand every line of JSON to use Config Builder.

Check that the website address, field names, defaults and fixed values are correct.

Changing the draft clears the previous JSON preview.

Click **Preview JSON** again to see the latest version.

### Export your file

1. Click **Export JSON**.
2. Check that the file has appeared in your download location.
3. Move it to a suitable folder if required.
4. Click **Form Filler**.
5. Click **Load Configuration**.
6. Select the exported JSON file.

Firefox may still display an unsaved-edits warning when leaving Config Builder because the extension cannot confirm that the download finished.

Check that your file has been saved before continuing.

### Protect your exported files

Exported JSON files are plain text.

They can contain the following information.

- The full website address.
- Website record identifiers.
- Query strings and fragments.
- Field names.
- Website selectors.
- Default values.
- Constants.
- CSV filenames and mappings.

Check exported files for private information before sharing them.

CSV file contents are stored separately from the exported JSON.

### Creating another configuration

Detecting fields again can replace your existing draft.

If you have made changes, Config Builder asks for confirmation before replacing it.

Cancelling keeps the existing draft.

Config Builder creates a single Form Filler form from the selected website destinations, even when those destinations belong to several website forms.

Existing JSON configurations containing multiple Form Filler forms remain supported.

Config Builder currently creates new configurations. To modify an existing JSON file while preserving custom sections or workflows, keep a backup and use the [Configuration Guide](CONFIGURATION.md).

[Back to top](#webformfiller-user-guide)

## Fill a form

### Load your configuration

1. Open the intended website page.
2. Launch WebFormFiller from that tab.
3. If no configuration is restored, click **Load Configuration**.
4. Select your JSON file.
5. Click **Connect** if prompted.
6. Approve access to the correct website.
7. Select the required CSV folder if requested.

If the configuration contains multiple forms, select the required form.

A single form is selected automatically.

### Check the configuration

Use **View Config** to inspect the loaded JSON.

Use **Config Overview** to review its fields, mappings, lookups and workflow actions.

Both controls preserve your entered form values.

### Enter your information

Complete the required fields and any optional fields you want to use.

Check default values before continuing.

Click **Fill Form** and review the populated website fields.

Builder-generated workflows perform the following actions.

1. Validate the form.
2. Populate the mapped website fields.
3. Focus the website tab.

The generated workflow does not submit the website.

Custom configurations may contain additional actions, including clicking website buttons or submitting forms.

Review unfamiliar configurations before running them.

### Existing website values

By default, non-empty Form Filler values can replace existing website information.

Empty text values are skipped.

Zero and an unticked checkbox can still change website values.

These behaviours can be adjusted using workflow settings in the [Configuration Guide](CONFIGURATION.md).

### Website connections

WebFormFiller checks the configured website address before connecting.

The website path, query string and fragment must match.

For example, a configuration for `/order?id=101` will not automatically connect to `/order?id=202`.

A manual connection can open the configured page in a new tab.

Always check that you are working with the correct customer or record.

[Back to top](#webformfiller-user-guide)

## Use a CSV lookup

A lookup searches information stored in a local CSV file.

Selecting a suggestion can complete several fields automatically.

### Try the Christchurch example

1. Download [roboFormChristchurchConfig.json](https://github.com/nigelgalbraith/WebFormFiller/blob/main/config-sample/roboFormChristchurchConfig.json).
2. Download [christchurchStreets.csv](https://github.com/nigelgalbraith/WebFormFiller/blob/main/lookups-sample/christchurchStreets.csv).
3. Keep the CSV filename unchanged.
4. Place the CSV file in a dedicated folder.
5. Open the [RoboForm test page](https://www.roboform.com/filling-test-all-fields).
6. Launch WebFormFiller.
7. Load the Christchurch JSON configuration.
8. Click **Select Lookup Folder**.
9. Select the folder containing the CSV file.
10. Type `123 Riccarton Road` into **Street Address**.

Choose a suggestion using the mouse or keyboard.

| Key | Action |
|---|---|
| Down Arrow | Move to the next suggestion |
| Up Arrow | Move to the previous suggestion |
| Enter | Select the highlighted suggestion |
| Escape | Close the suggestion list |

Check the suburb, city and postcode.

The Christchurch example preserves the house number.

Riccarton Road has several entries, so check the selected postcode before filling.

### Set up your own lookup

In Config Builder, create or edit four included fields using the following identifiers.

| Field label | Field ID |
|---|---|
| Street Address | `address` |
| Suburb | `suburb` |
| City | `city` |
| Postcode | `postcode` |

Edit the Street Address field and choose the `lookup` field type.

Enter the following settings.

| Setting | Example |
|---|---|
| CSV filename | `christchurchStreets.csv` |
| Search columns | `Street, Suburb` |
| Display format | `{Street}, {Suburb}, {City}, {Postcode}` |

Enter these four lines under **CSV mappings**.

```text
Street=address
Suburb=suburb
City=city
Postcode=postcode
```

The left side matches the CSV column heading.

The right side matches the Form Filler field ID.

Click **Save Mapping** and export your configuration.

Load the JSON and CSV folder in Form Filler.

To reproduce the example's house-number handling, see the [advanced lookup settings](CONFIGURATION.md#5-csv-lookups).

### Update a CSV file

After editing an original CSV file, select its folder again.

This refreshes the loaded information and updates remembered copies where applicable.

The selected folder must contain all required CSV files referenced by the configuration.

[Back to top](#webformfiller-user-guide)

## Remember a website

You can load configurations manually without creating a master password.

Remembering a website allows WebFormFiller to restore its configuration and associated CSV files automatically.

### Save a configuration

1. Load the JSON configuration.
2. Select any required CSV folder.
3. Confirm that the form works.
4. Tick **Remember Config**.
5. Create and confirm a master password of at least 12 characters.
6. Choose **Copy key** or **Save as TXT**.
7. Store the recovery key somewhere private.
8. Verify that you can retrieve the complete key.
9. Click **I have saved my key**.
10. Look for **Saved to encrypted storage**.

The master password setup is required only when creating your first remembered configuration.

### Return to a remembered website

1. Open the website.
2. Launch WebFormFiller.
3. Enter your master password if prompted.
4. Look for **Restored from encrypted storage**.

Your saved configuration and associated CSV copies should become available.

### Understand what is saved

| Information | Storage location |
|---|---|
| Builder draft | The open Config Builder page |
| Exported JSON | A plain-text file in your download location |
| Remembered configuration | Encrypted local storage in your Firefox profile |
| Remembered CSV copies | Encrypted local storage in your Firefox profile |
| Recovery key saved as TXT | A separate plain-text download |
| Automatic locking preference | Local extension settings |

Website origins remain visible so WebFormFiller can locate remembered configurations.

Information you type into the active form is not saved as a history of previous entries.

### Multiple configurations for one website

WebFormFiller remembers one configuration for each website origin.

An origin consists of the protocol, hostname and port.

For example, these two pages share one remembered entry.

- `https://example.org/customers`
- `https://example.org/orders`

Loading another configuration for the same website while remembering is enabled can replace the previous saved copy.

Keep separate JSON backups if you regularly switch between configurations.

### Forget a website

1. Open the remembered website.
2. Launch WebFormFiller.
3. Unlock the configuration if required.
4. Untick **Remember Config**.

The remembered configuration and associated stored CSV copies are removed.

Your original JSON and CSV files remain unchanged.

[Back to top](#webformfiller-user-guide)

## Automatic locking

Automatic locking protects remembered configurations when WebFormFiller has been inactive for a selected period.

This is particularly useful on shared computers or when you regularly leave your workstation unattended.

### Choose a timeout

1. Open WebFormFiller.
2. Unlock remembered settings if required.
3. Locate **Configuration Lock**.
4. Open the **Auto-lock** dropdown.
5. Choose your preferred timeout.

| Option | When WebFormFiller locks |
|---|---|
| 5 minutes | After 5 minutes of inactivity |
| 15 minutes | After 15 minutes of inactivity |
| 30 minutes | After 30 minutes of inactivity |
| 1 hour | After 1 hour of inactivity |
| On browser restart | When Firefox restarts or you manually lock storage |

The default setting is **On browser restart**.

Your selection is saved automatically.

The same preference applies across WebFormFiller tabs and remains available after restarting Firefox.

### What counts as activity?

Activity within a visible WebFormFiller page restarts the inactivity timer.

Examples include the following.

- Typing into a field.
- Moving the mouse pointer.
- Clicking a button.
- Changing a selection.
- Scrolling through the page.
- Editing a configuration.
- Interacting with the Help page.

Browsing other websites does not restart the WebFormFiller inactivity timer.

Closing the extension tab does not cancel an active inactivity timeout.

### What happens when WebFormFiller locks?

When the selected timeout expires, WebFormFiller automatically locks remembered settings.

The following information is cleared from active Form Filler tabs.

- Loaded configurations.
- Loaded CSV lookups.
- Entered form values.
- The unlocked session encryption key.

**Unsaved form entries will be lost.**

The following information is preserved.

- Encrypted remembered configurations.
- Encrypted remembered CSV copies.
- Original JSON and CSV files.
- Automatic locking preferences.
- Separate Config Builder drafts.
- Information already placed on websites.

Automatic locking does not sign you out of the website or clear information already entered into it.

### Unlock WebFormFiller

1. Click **Unlock**.
2. Enter your master password.
3. Confirm the password.

Remembered configurations can then be restored.

Manually loaded files may need to be selected again.

### Lock immediately

You can lock WebFormFiller without waiting for the inactivity timeout.

1. Finish any unsaved form entries.
2. Click **Lock**.
3. Confirm the warning.

This locks remembered settings across open Form Filler tabs.

Close any separate Config Builder drafts containing private information before leaving your computer.

[Back to top](#webformfiller-user-guide)

## Manage your password

One master password and recovery key cover all remembered websites in the current Firefox profile.

Keep your original configurations and CSV files backed up.

A recovery key cannot restore deleted settings or a lost Firefox profile.

### Keep your recovery key safe

The recovery key is displayed only when issued.

WebFormFiller cannot display it again later.

| Option | Behaviour |
|---|---|
| Copy key | Copies the recovery key to the clipboard |
| Save as TXT | Downloads the recovery key as a text file |
| I have saved my key | Confirms that you have stored the key |

The downloaded file is named `WebFormFiller-Recovery-Key.txt`.

The recovery key file is unencrypted.

Store it somewhere private and verify that the complete key has been saved.

If you copy the key to the clipboard, clear the clipboard after storing it securely.

Anyone with your recovery key and access to your encrypted settings can reset the password and access the saved information.

### Change your master password

1. Unlock WebFormFiller.
2. Click **Manage Password**.
3. Choose **Change password**.
4. Enter your current password.
5. Enter your new password.
6. Confirm the new password.

The new password must contain at least 12 characters.

Your remembered configurations and existing recovery key remain valid.

### Replace a lost recovery key

If you still know your master password, you can generate a replacement recovery key.

1. Unlock WebFormFiller.
2. Click **Manage Password**.
3. Choose **Replace recovery key**.
4. Enter your current password.
5. Click **Replace key**.
6. Save and verify the new recovery key.

The previous recovery key stops working immediately.

### Forgotten master password

If you have your recovery key, follow these steps.

1. Click **Forgot password?**
2. Choose **Use recovery key**.
3. Enter your recovery key.
4. Enter and confirm a new master password.
5. Click **Recover**.
6. Save the replacement recovery key.

Your remembered configurations and CSV copies are preserved.

### Lost password and recovery key

If you have lost both your password and recovery key, you will need to reset remembered settings.

**Reset permanently deletes all remembered configurations, stored CSV copies, password settings and automatic locking preferences in the current Firefox profile.**

Check that you have your original JSON and CSV files before continuing.

1. Click **Forgot password?**
2. Choose **Reset without key**.
3. Type `RESET`.
4. Click **Delete all saved settings**.
5. Reload your original configuration and CSV files.
6. Tick **Remember Config** to create new password settings.

Your original files remain unchanged.

[Back to top](#webformfiller-user-guide)

## Troubleshooting

### Config Builder

| Problem | What to check |
|---|---|
| My website is missing from the list | Open it in the same Firefox window and click **Refresh Tabs** |
| No supported fields are found | Wait for the website to finish loading and expand hidden sections |
| Some fields are missing | Password, disabled, read-only and hidden controls are excluded from normal detection |
| Fields inside another website tab are missing | Open the required website tab or allow the additional tab scan where supported |
| A field is marked Needs review | Click **Edit** and check its type, options and selector |
| A dropdown has no options | Open the mapping editor and enter the required options manually |
| I cannot share two fields | Check that their types and dropdown options are compatible |
| Two fields change together | Check whether they share a Form Filler field |
| I want a shared field to become independent | Select **New Form Filler field** |
| A field appears in the wrong location | Check its website selector and generated mapping |
| The JSON preview disappeared | Changes clear the previous preview. Click **Preview JSON** again |
| I cannot export my configuration | Check that at least one field is included and resolve any reported validation errors |

Fields inside embedded iframes or shadow DOM are currently unsupported.

### Form Filler

| Problem | What to check |
|---|---|
| The form selector is missing | It appears only when the configuration contains multiple forms |
| The lookup folder is missing | It appears only when the configuration requires CSV lookups |
| My configuration restored but the page is disconnected | Check the website path, query string and fragment |
| A different website record opens | Check the full address stored in the configuration |
| No fields available to populate | Enter a value in an included field. Empty text is skipped by default |
| A website field remains empty | Check that the field is available and its website section is open |
| A field receives the wrong value | Check the selected form, shared fields and website selectors |
| Clear did not remove information from the website | Clear resets the WebFormFiller form only |

### CSV lookups

| Problem | What to check |
|---|---|
| No suggestions appear | Check the CSV filename, column headings and selected folder |
| A lookup returns old information | Select the CSV folder again after editing the original file |
| A required CSV file is missing | Check that the selected folder contains all files referenced by the configuration |
| A lookup fills the wrong field | Check the CSV column names and destination field IDs |
| Suggestions are incomplete | Try entering three or more characters and check the configured search columns |

### Remembered configurations and locking

| Problem | What to check |
|---|---|
| My configuration is locked | Click **Unlock** and enter your master password |
| My form cleared unexpectedly | Check the selected automatic locking timeout |
| WebFormFiller locked while I was browsing | Activity on other websites does not restart the inactivity timer |
| Closing WebFormFiller did not lock it immediately | Click **Lock** before closing or select an inactivity timeout |
| Another configuration replaced my saved configuration | Configurations on the same website origin share one remembered entry |
| My updated CSV information was not saved | Select the lookup folder again and check the saved status |
| I forgot my password | Use your recovery key |
| I lost my recovery key | Generate a replacement while you still know your password |

### Reporting a problem

When requesting technical assistance, include the following information.

- WebFormFiller version.
- Firefox version.
- The exact error message.
- The steps needed to reproduce the problem.
- A screenshot where appropriate.

Remove customer information, private website addresses and credentials from screenshots and example files.

**Never send your master password or recovery key.**

[Back to top](#webformfiller-user-guide)

## Further information

- [Configuration Guide](CONFIGURATION.md)
- [Project repository](https://github.com/nigelgalbraith/WebFormFiller)
- [GitHub Releases](https://github.com/nigelgalbraith/WebFormFiller/releases)

[Back to top](#webformfiller-user-guide)