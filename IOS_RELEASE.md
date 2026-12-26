# Crittergrid iOS release

This repo builds the iOS app on Codemagic and uploads it to TestFlight. A Mac is not required.

`ios/App` uses Swift Package Manager. There is no CocoaPods `Podfile` or `App.xcworkspace`. The Codemagic workflow builds `ios/App/App.xcodeproj` with scheme `App`.

## App Store Connect

1. Create the app record in App Store Connect.
2. Set the bundle ID to `com.mrdakota.crittergrid`.
3. Set the Privacy Policy URL to `https://animal-sudoku.mrdakota.workers.dev/privacy.html`.
4. Copy the numeric Apple ID from App Information. This is `APP_STORE_APPLE_ID`, not the bundle ID.
5. Create an App Store Connect API key with App Manager access.

## Codemagic

1. Add this repository in Codemagic and select the branch that contains `codemagic.yaml`.
2. Create an App Store Connect integration named `codemagic`. If you use a different name, update `integrations.app_store_connect` in `codemagic.yaml` to match.
3. Upload or let Codemagic create an Apple Distribution certificate and an App Store provisioning profile for `com.mrdakota.crittergrid`.
4. Replace `APP_STORE_APPLE_ID: "0000000000"` in `codemagic.yaml` with the numeric Apple ID from App Store Connect.
5. Start the **Crittergrid iOS Release** workflow.

The workflow installs dependencies, builds the web app, syncs Capacitor, signs the iOS project, increments `CFBundleVersion` from the latest TestFlight build number, builds an IPA, and submits that build to TestFlight. It does not submit the app for App Store review.

If the TestFlight build number cannot be read, the workflow falls back to Codemagic's `BUILD_NUMBER` so a later upload does not reuse an earlier `CFBundleVersion`.
