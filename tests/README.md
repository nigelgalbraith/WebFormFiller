# WebFormFiller Regression Tests

**Version 1.1.3 · 73 automated tests**

The regression test suite verifies the main functionality of WebFormFiller and helps identify problems introduced during development.

Tests use the extension's own application modules with simulated browser functionality, synthetic records and in-memory storage.

No real websites, customer information or Firefox profiles are accessed.

## Requirements

- Node.js 24 or newer.
- No additional npm packages.
- No external testing framework.
- No internet connection required once Node.js is installed.

The supplied test runners can install Node.js when required. Initial installation may require internet access.

## Running the tests

Run the tests from the project root containing `manifest.json`.

| Platform | Command |
|---|---|
| Windows | Double-click `Run-Tests.bat` |
| Windows PowerShell | `node --test` |
| Linux | `sh Run-Tests.sh` |
| macOS | `sh Run-Tests.sh` |
| All supported platforms | `node --test` |

A successful run returns exit code `0`.

A nonzero exit code indicates a failed test or execution error.

## Test coverage

| Test file | Tests | Coverage |
|---|---:|---|
| `background.test.mjs` | 10 | Background alarms and automatic locking |
| `forms.test.mjs` | 23 | Config Builder, field compatibility, validation and configuration loading |
| `guides.test.mjs` | 9 | Documentation, version consistency and JSON examples |
| `mappings.test.mjs` | 6 | Field mappings and value resolution |
| `navigation.test.mjs` | 6 | Application navigation and page registration |
| `samples.test.mjs` | 6 | Example configurations and CSV files |
| `storage.test.mjs` | 13 | Encryption, storage, recovery and inactivity timeouts |
| **Total** | **73** | |

## Background processing

**File — `background.test.mjs`**

Tests the automatic locking behaviour managed by the extension's background script.

- Browser restart locking mode.
- Initial alarm scheduling.
- Activity-based alarm rescheduling.
- Timeout preference changes.
- Alarm cancellation.
- Automatic session expiry.
- Handling outdated alarms.
- Handling early alarms.
- Manual locking.
- Ignoring unrelated storage and alarm events.
- Retrying failed alarm checks.

The tests use simulated browser alarms and a controlled clock to verify behaviour without waiting for actual inactivity periods.

## Config Builder and forms

**File — `forms.test.mjs`**

Tests configuration generation, field management and configuration loading.

### Field detection

- Unique form and field identifiers.
- Empty detection results.
- Fields requiring review.
- Unsupported website addresses.
- Combined website forms.
- Website tab information.
- Standalone website fields.

### Shared fields and compatibility

- Shared Form Filler fields.
- Separating shared fields.
- Shared mapping groups.
- Excluding the original shared destination.
- Conflicting default values.
- Incompatible field types.
- Mixed-type field sharing.
- Bidirectional text-based field compatibility.
- Preservation of the selected source field type.
- Preservation of original website field types.
- Email sharing across email and text destinations.
- JSON export and reloading of shared fields.

The compatibility tests cover all 25 source and destination combinations between the following field types.

| Field type | Compatible field types |
|---|---|
| `text` | Text, email, telephone, URL and textarea |
| `email` | Text, email, telephone, URL and textarea |
| `tel` | Text, email, telephone, URL and textarea |
| `url` | Text, email, telephone, URL and textarea |
| `textarea` | Text, email, telephone, URL and textarea |

Additional tests verify that text fields cannot share directly with incompatible controls.

- Number.
- Date.
- Time.
- Checkbox.
- Dropdown.
- Lookup.
- Constant.

The email mapping test verifies that a single email field can supply both an email website input and a standard text website input while retaining the email source type.

### Dropdowns and default values

- Dropdown option validation.
- Missing dropdown options.
- Duplicate dropdown values.
- Dropdown default values.
- Shared dropdown compatibility.
- Preservation of dropdown labels and underlying values.
- Hidden constants.
- Boolean checkbox defaults.
- Preservation of draft settings during export.

### Configuration validation

- Duplicate website destinations.
- Excluded lookup destinations.
- JSON export and loading.
- Invalid configuration handling.
- CSV replacement validation.
- Workflow validation before execution.

## Documentation

**File — `guides.test.mjs`**

Tests the offline documentation and associated configuration examples.

- User Guide rendering.
- Configuration Guide rendering.
- Markdown headings and tables.
- Internal documentation links.
- External HTTPS links.
- Unsupported link schemes.
- HTML handling.
- Documentation version consistency.
- README release heading and distribution filename.
- JSON example syntax.
- Loading the complete working configuration example.
- Preservation of JSON examples during Markdown rendering.

The expected version is read directly from `manifest.json`.

Changing the extension version requires the corresponding documentation version references to be updated.

## Field mappings

**File — `mappings.test.mjs`**

Tests the conversion of Form Filler values into website population instructions.

- Preservation of original value types.
- Combined field placeholders.
- Whitespace handling.
- Unknown field references.
- Inherited property rejection.
- Empty value handling.
- Existing website value protection.
- Duplicate destination handling.
- Conflicting mapping detection.

## Application navigation

**File — `navigation.test.mjs`**

Tests application page registration and navigation behaviour.

- Registered page initialisers.
- Navigation route validation.
- Opening Help from Form Filler.
- Opening Help from Config Builder.
- Switching between offline guides.
- Documentation anchor handling.
- Mobile menu keyboard controls.
- Event listener cleanup.

## Sample configurations

**File — `samples.test.mjs`**

Tests the supplied example configurations and lookup data.

- Standard configuration loading.
- Configuration loading without CSV files.
- Christchurch address lookup configuration.
- CSV filename consistency.
- Required CSV column headings.
- Sample data availability.
- Documentation sample filenames.
- Documentation sample paths.

The sample files are stored in the following directories.

| Directory | Contents |
|---|---|
| `config-sample/` | Example JSON configurations |
| `lookups-sample/` | Example CSV lookup data |

## Storage and encryption

**File — `storage.test.mjs`**

Tests encrypted configuration storage, password recovery and automatic locking.

- Minimum password requirements.
- Encrypted JSON storage.
- Encrypted CSV storage.
- Browser session restoration.
- Incorrect password handling.
- Website origin isolation.
- Removing remembered configurations.
- Recovery key replacement.
- Storage reset confirmation.
- Preservation of unrelated preferences.
- Default automatic locking behaviour.
- Supported inactivity timeouts.
- Invalid timeout rejection.
- Timeout preference persistence.
- Activity-based deadline extension.
- Automatic session expiry.
- Blocking access to expired sessions.
- Manual locking.
- Invalid activity timestamp handling.

The tests use synthetic passwords, temporary encryption keys and in-memory storage.

No persistent Firefox storage is modified.

## Automatic locking tests

Automatic locking is tested using a simulated clock.

This allows the test suite to verify inactivity periods without waiting for real time to pass.

| Setting | Stored value |
|---|---:|
| 5 minutes | 5 |
| 15 minutes | 15 |
| 30 minutes | 30 |
| 1 hour | 60 |
| On browser restart | 0 |

The default setting is **On browser restart**.

Storage tests verify session expiry and preference management.

Background tests verify alarm scheduling, rescheduling, cancellation and error recovery.

## Running an individual test file

Individual test files can be executed from the project root.

| Test area | Command |
|---|---|
| Background | `node --test tests/background.test.mjs` |
| Forms | `node --test tests/forms.test.mjs` |
| Documentation | `node --test tests/guides.test.mjs` |
| Mappings | `node --test tests/mappings.test.mjs` |
| Navigation | `node --test tests/navigation.test.mjs` |
| Samples | `node --test tests/samples.test.mjs` |
| Storage | `node --test tests/storage.test.mjs` |

Run the complete test suite before publishing a release.

## GitHub Actions

The automated workflow is located in `.github/workflows/tests.yml`.

The workflow runs on Ubuntu using Node.js 24.

Tests are triggered by the following events.

- Repository pushes.
- Pull requests.
- Manual workflow execution.

The workflow runs the same `node --test` command used during local development.

### Viewing test results

1. Open the GitHub repository.
2. Select **Actions**.
3. Select **WebFormFiller tests**.
4. Open the required workflow run.
5. Review the test results and any reported failures.

GitHub Actions must be enabled for the repository.

Ensure the hidden `.github` directory is included when committing the project.

## Manual Firefox testing

Automated tests simulate browser functionality.

The following behaviour should also be checked using Firefox.

### Application interface

- Extension initialisation.
- Page navigation.
- Light and dark themes.
- Responsive layouts.
- Dropdown alignment.
- Collapsible panes.
- Dialog positioning.
- Offline documentation.

### Config Builder

- Website tab selection.
- Website permission requests.
- Field detection on real websites.
- Nested website tab detection.
- Standalone field detection.
- Dropdown option detection.
- Shared field selection.
- Mixed-type field sharing.
- Compatible field dropdown filtering.
- Separating shared fields.
- Preservation of original website types.
- Default values and constants.
- Advanced mapping editor.
- Generated mapping overview.
- JSON preview.
- JSON file downloads.

### Mixed-type field sharing

Use a website containing an email input and a standard text input intended to receive the same email address.

1. Detect both website fields.
2. Include both destinations.
3. Select the email field as the shared Form Filler source.
4. Confirm that the original website types remain visible.
5. Check the generated mapping.
6. Export the JSON configuration.
7. Load the configuration in Form Filler.
8. Confirm that only one email input is displayed.
9. Enter an invalid email address and check validation.
10. Enter a valid fictional email address.
11. Populate the website.
12. Confirm that both destinations receive the same value.
13. Return to Config Builder and separate the shared fields.
14. Confirm that independent fields can be configured again.

### Form Filler

- Website connections.
- Real CSS selector matching.
- Website field population.
- CSV folder selection.
- Lookup suggestions.
- Keyboard navigation.
- Website dropdown interactions.
- Dynamic website controls.
- Multi-tab workflows.
- Website navigation.

### Storage and automatic locking

- Master password creation.
- Recovery key downloads.
- Password changes.
- Password recovery.
- Remembered configuration restoration.
- Automatic locking across multiple open tabs.
- Activity detection.
- Locking while application tabs are closed.
- Browser restart behaviour.
- Manual locking.
- Timeout preference persistence.

Use fictional information and a separate Firefox test profile when testing password recovery or storage reset.

## Adding new tests

Place additional regression tests inside the `tests/` directory.

Use the `.test.mjs` filename extension.

Follow the existing project conventions.

- Group related tests together.
- Use descriptive test names.
- Keep test fixtures separate from application data.
- Use shared constants where appropriate.
- Keep tests independent.
- Reset simulated storage between tests.
- Use controlled clocks for timeout testing.
- Test successful operations and expected failures.
- Avoid dependencies on external websites.
- Update this document when test coverage changes.

New test files are automatically discovered by `node --test`.

The existing Windows, Linux and GitHub Actions test runners require no changes when additional test files are added.

## Release checklist

Before publishing a new extension version, complete the following checks.

- [ ] Update the version in `manifest.json`.
- [ ] Update `README.md`.
- [ ] Update `USER_GUIDE.md`.
- [ ] Update `CONFIGURATION.md`.
- [ ] Update the regression test documentation.
- [ ] Add regression tests for new functionality.
- [ ] Run the complete automated test suite.
- [ ] Confirm all automated tests pass.
- [ ] Complete manual Firefox testing.
- [ ] Build the distribution package.
- [ ] Verify the distribution package contents.
- [ ] Confirm GitHub Actions passes.

## Distribution

Regression tests are development files.

The Firefox add-on packaging utility excludes the following developer resources.

- `tests/`
- `.github/`
- `Run-Tests.bat`
- `Run-Tests.sh`

Changes limited to regression tests do not require rebuilding the extension distribution package.

Changes to application code or packaged documentation require a new distribution build.

## Version 1.1.3 test results

| Result | Count |
|---|---:|
| Total tests | 73 |
| Passed | 73 |
| Failed | 0 |
| Skipped | 0 |
| Cancelled | 0 |

These results represent the automated regression suite verified during development of version 1.1.3.