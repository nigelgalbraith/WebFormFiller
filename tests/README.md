# WebFormFiller regression tests

Extract the test pack into the project root alongside manifest.json. Include the hidden .github folder when committing to Git.

Use Node.js 24. No npm install is needed. Run `node --test` from the project root, double-click Run-Tests.bat on Windows, or run `sh Run-Tests.sh` on Linux or macOS. A nonzero exit code means the run failed.

The workflow in .github/workflows/tests.yml runs the same command on Ubuntu on pushes, pull requests and manual dispatch. Once committed and pushed, open GitHub Actions and select WebFormFiller tests. The repository must allow Actions.

Tests use synthetic records, in-memory storage and simulated browser elements. They exercise the extension's own encryption, configuration and navigation code. No sites or Firefox profiles are accessed. Test real CSS selectors, permissions, file downloads and tab behaviour separately in Firefox.

The Firefox add-on builder excludes these developer files.
