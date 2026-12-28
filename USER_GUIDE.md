# WebFormFiller user guide

**Version 1.1.1 · Firefox desktop**

WebFormFiller lets you enter details in a separate Firefox tab and fill a website form when you’re ready. It’s free and requires no WebFormFiller account. If a website requires sign-in, you’ll still need to sign in there.

| What would you like to do? | Start here |
|---|---|
| Install the extension | [Install WebFormFiller](#install-webformfiller) |
| See how it works with sample data | [Try your first form](#try-your-first-form) |
| Set up a website yourself | [Build a configuration](#build-a-configuration) |
| Use a JSON file you already have | [Fill a form](#fill-a-form) |
| Find an address as you type | [Use a CSV lookup](#use-a-csv-lookup) |
| Stop loading files every time | [Remember a website](#remember-a-website) |
| Get back into a locked configuration | [Manage your password](#manage-your-password) |
| Fix a connection or mapping problem | [Troubleshooting](#troubleshooting) |

Click **Help** to open this guide in a separate tab without interrupting your current form or draft. Use the navigation buttons to switch between the **User Guide** and [Configuration Guide](CONFIGURATION.md).

Both guides work offline. Sample downloads and external websites require an internet connection.

## Install WebFormFiller

1. On [GitHub Releases](https://github.com/nigelgalbraith/WebFormFiller/releases), look under **Assets** for the signed `.xpi` file for your release.
2. In Firefox, enter `about:addons` in the address bar.
3. Open the gear menu, choose **Install Add-on From File…** and select the downloaded file.
4. Confirm installation. Open a website, then choose **Web Form Filler** from Firefox’s Extensions menu.

If the release only lists source archives or an unsigned ZIP, see the [temporary installation instructions](https://github.com/nigelgalbraith/WebFormFiller#temporary-installation). Temporary installations are removed when Firefox restarts.

[Back to top](#webformfiller-user-guide)

## Try your first form

Use fictional information for this exercise. Websites can read the values you put into their fields before you submit the form.

1. Download [roboFormNoLookupConfig.json](https://github.com/nigelgalbraith/WebFormFiller/blob/main/config-sample/roboFormNoLookupConfig.json) using GitHub’s **Download raw file** button. If you have the source folder, use the copy in `config-sample`.
2. Open the [RoboForm test page](https://www.roboform.com/filling-test-all-fields). With that tab active, launch **Web Form Filler**. Keep both tabs open.
3. Click **Load Configuration** and choose the JSON file. If **Connect** appears, click it and approve access to the test website.
4. Under **Customer Details**, enter `Alex` for **First Name** and `Example` for **Last Name**. Leave **Remember Config** unticked for this test.
5. Click **Fill Form**. Firefox should switch to the test page. Look for Alex and Example in the corresponding fields.

The sample also supplies Christchurch as the default city and New Zealand as a fixed country. **Fill Form** in this sample does not submit the page. Return to WebFormFiller and press **Clear** to reset the extension form. Values already placed on the website remain there.

[Back to top](#webformfiller-user-guide)

## Build a configuration

A **configuration** is a JSON file that describes which fields to show and where their values go. A **mapping** connects one of your fields to one or more website fields. Config Builder can create both for you.

### Choose a page

1. Open the exact form you want to fill. Wait for the page to finish loading and expand any sections you want to include.
2. Launch WebFormFiller and click **Config Builder**. Switching between the builder and filler reloads the extension tab. Finish any unsaved work first.
3. Under **Website Tab**, select the page. Check the address beneath the list. **Refresh Tabs** updates the list for the current Firefox window.
4. Click **Detect Fields**. Approve access if Firefox asks. Detection reads the page’s field descriptions and selectors. It does not fill or submit the form.

### Pick the fields

For a first attempt, click **Deselect All** and tick just two text fields, such as first name and last name. Click **Select Recommended** to add suggested fields later. It keeps any fields you selected manually.

**Needs review** means the field starts unticked. Checkboxes, dropdowns, radio buttons and fields identified by their position can need extra setup. Leave anything you’re unsure about unticked.

Click **Edit** on a row to change its mapping. For a first-name field, use these settings.

| Setting | Example | What it does |
|---|---|---|
| Form name | Customer Details | Names the whole form |
| Field label | First Name | Sets the text you see in Form Filler |
| Field ID | `first_name` | Identifies the field within this form |
| Field type | `text` | Lets you type a name |
| Required | Ticked | Checks for a value before filling |
| CSS selectors | Keep the detected selector | Identifies the destination on the website |

Tick **Include in configuration**, then click **Save Mapping**. This updates the draft. You still need to export it.

### Export and use your file

1. Check the address under **Configuration**. Changing the selected tab alone does not change an existing draft.
2. Click **Preview JSON**. Check the website address, field names and any fixed values.
3. Click **Export JSON**. Verify the file is in your downloads before leaving the builder. Firefox may still show an unsaved-edits warning because the extension cannot confirm that the download finished.
4. Click **Form Filler**, then **Load Configuration** and choose the file you just exported. Follow [Fill a form](#fill-a-form).

> **Keep the export private.** JSON exports are plain text. They include the full website address, including any query string and fragment, along with defaults and fixed values. Check for private record IDs or access tokens before sharing a file. The export does not include the contents of your CSV files.

A new scan can replace your draft. If you’ve edited it, you’ll be asked first. Accepting an empty scan clears the previous fields and preview. Cancelling keeps your existing work.

### Common mapping choices

| If you want to… | Choose… |
|---|---|
| Start with Christchurch but allow changes | Set **Default value** to `Christchurch` |
| Always use New Zealand | Choose `constant` and set **Fixed value** to `New Zealand`. Hiding it only affects the form display |
| Offer a list of countries | Choose `dropdown`. Enter one option per line, such as `NZ=New Zealand`. Use `NZ` for the default if that is the website’s value |
| Fill an email and confirmation field together | Put both destination selectors on separate lines in one mapping. Exclude the duplicate mapping |
| Keep several forms on one website | Include fields from each detected form. Give the forms recognisable names |
| Fill only part of one form | Assign a mapping group and use it in a custom workflow. The generated **Fill Form** button fills all included mappings |

Config Builder creates new configurations. To modify an existing JSON file while preserving custom sections or workflows, keep a backup and use the [Configuration Guide](CONFIGURATION.md).

[Back to top](#webformfiller-user-guide)

## Fill a form

1. Open the intended website page, then launch WebFormFiller from that tab.
2. If no configuration is restored, click **Load Configuration** and select your JSON. Use **View Config** to inspect the file or **Config Overview** to review its actions.
3. Click **Connect** if shown. Confirm the correct website and record before granting access. A manual connection can open the configured page in a new tab if the original page does not match.
4. If **Lookup Folder** appears and the CSV files are missing, click **Select Lookup Folder**. Choose the folder containing the required files.
5. Choose the form if there is more than one. Enter your details, click **Fill Form** and review the website fields.

Builder-generated workflows validate the form, fill the mapped fields and focus the website tab. Custom workflows can also click buttons, including **Submit**. Review unfamiliar files before running them.

By default, non-empty values can replace existing website values. Empty text is skipped. Zero and an unticked checkbox can still change a website field.

[Back to top](#webformfiller-user-guide)

## Use a CSV lookup

A lookup searches a local spreadsheet saved as CSV. Selecting a suggestion can fill several fields at once.

### Try the Christchurch example

1. Download [roboFormChristchurchConfig.json](https://github.com/nigelgalbraith/WebFormFiller/blob/main/config-sample/roboFormChristchurchConfig.json) and [christchurchStreets.csv](https://github.com/nigelgalbraith/WebFormFiller/blob/main/lookups-sample/christchurchStreets.csv). Keep the CSV filename unchanged and put it in a dedicated folder.
2. Launch WebFormFiller from the [test page](https://www.roboform.com/filling-test-all-fields), load the new JSON and click **Select Lookup Folder**. Select the folder containing the CSV file.
3. Type `123 Riccarton Road` into **Street Address**. Use the arrow keys and Enter to choose a suggestion, or click one. Press Escape to close the list.
4. Check the suburb, city and postcode. The sample keeps the house number. Riccarton Road has several entries, so check the postcode before filling.

### Set up your own lookup

In Config Builder, give four fields in the same form the IDs `address`, `suburb`, `city` and `postcode`. Include all four. Edit the address field and choose `lookup`.

| Setting | Example |
|---|---|
| CSV filename | `christchurchStreets.csv` |
| Search columns | `Street, Suburb` |
| Display format | `{Street}, {Suburb}, {City}, {Postcode}` |

Enter these four lines in **CSV mappings**. The left side matches the CSV header and the right side matches your field ID.

```text
Street=address
Suburb=suburb
City=city
Postcode=postcode
```

Save the mapping and export the JSON. Load the JSON and CSV folder in Form Filler. To reproduce the sample’s house-number handling, see the [advanced lookup settings](CONFIGURATION.md#5-csv-lookups).

[Back to top](#webformfiller-user-guide)

## Remember a website

Manual loading works without a master password. To reuse a configuration and its CSV files after restarting Firefox, follow these steps.

1. Load the JSON and any required CSV folder in **Form Filler**. Confirm the form works.
2. Tick **Remember Config**. On first use, create and confirm a master password of at least 12 characters.
3. Choose **Copy key** or **Save as TXT**. Save the recovery key somewhere private, verify you can retrieve it and click **I have saved my key**.
4. Look for **Saved to encrypted storage**. Next time, open the website and launch WebFormFiller. Unlock if prompted and look for **Restored from encrypted storage**.

| What you save | Where it goes |
|---|---|
| Builder draft | The open builder page until you leave or replace it |
| Exported JSON | A plain-text file in your download location |
| Remembered JSON and referenced CSV copies | Encrypted local storage in this Firefox profile. The website origin remains visible |
| Recovery key saved as TXT | A separate plain-text download. Store it securely outside the project folder |

**One remembered entry covers the same protocol, hostname and port.** For example, `https://example.org/customers` and `https://example.org/orders` share a saved entry. Loading another configuration for that site while remembering is enabled can replace the previous copy. Keep separate backups.

- **Refresh a CSV:** Select its folder again after editing the original. Check the saved status.
- **Forget one website:** Unlock it and untick **Remember Config**. Your original files remain untouched.
- **Lock now:** Finish open work, then click **Lock**. Confirming clears loaded forms in open Form Filler tabs. Close any separate builder drafts containing private information.

Closing only the extension tab leaves the Firefox session unlocked. After restarting Firefox, unlock again to use remembered settings.

[Back to top](#webformfiller-user-guide)

## Manage your password

One master password and recovery key cover the remembered websites in this Firefox profile. Keep your original files backed up. A recovery key cannot restore a deleted profile or deleted settings.

| Situation | What to do |
|---|---|
| You know your password and want to change it | Unlock, choose **Manage Password**, enter the current password and confirm the new one. The existing recovery key remains valid |
| You lost the key but know the password | Choose **Manage Password → Replace recovery key**. Save the new key. The old key stops working |
| You forgot the password but have the key | Choose **Forgot password? → Use recovery key**. Enter the key and a new password. Save the replacement recovery key |
| You lost both | Check your backups before resetting. **Reset without key** permanently deletes all remembered sites and stored CSV copies in this profile |

To start again after losing both, choose **Forgot password? → Reset without key**, type `RESET` and click **Delete all saved settings**. Reload the original JSON and CSV files afterwards.

[Back to top](#webformfiller-user-guide)

## Troubleshooting

| What you see | What to check |
|---|---|
| My website is missing from the list | Open it in the same Firefox window and click **Refresh Tabs**. Select an HTTP or HTTPS page |
| No supported fields found | Wait for the form to load and expand hidden sections. Detection skips password, disabled, read-only and hidden controls. Fields inside iframes or shadow DOM are unsupported |
| The form selector or lookup folder is missing | The selector appears only for multiple forms. The folder control appears only for configurations that use lookups |
| My configuration restored but the page is disconnected | Check the path, query and fragment. A configuration for `/order?id=101` will not automatically connect to `/order?id=202`. Check the record before using **Connect** |
| No lookup suggestions | Check the CSV filename, headers and folder. Try three or more characters and reselect the folder after changing the file |
| No fields available to populate | Enter a value in an included field. Blank text is skipped by default |
| A field goes to the wrong place | Stop filling. Check the selected form, address and selector. Detect the fields again if the website layout changed |

For technical help, include the WebFormFiller version, Firefox version, exact error and steps to reproduce it. Remove customer information, private URLs and credentials from screenshots. Never send your master password or recovery key.

[Back to top](#webformfiller-user-guide)
