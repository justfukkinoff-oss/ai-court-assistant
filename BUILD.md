# Android build (arm64 APK)

The app is a Vite + React web app. Capacitor wraps the built web app in an Android WebView, so the APK ships the `dist/` folder and a small native shell.

## GitHub Actions

Workflow: `.github/workflows/android-arm64.yml` ("Build arm64 APK").

It runs on every push to `main`, on pull requests, and on manual dispatch from the Actions tab.

Steps:

1. Install Node 24, JDK 21 and the Android SDK.
2. `npm ci`.
3. `npm run build` — writes the web app to `dist/`.
4. `npx cap sync android` — copies `dist/` into `android/app/src/main/assets/public`.
5. `./gradlew assembleDebug -PreactNativeArchitectures=arm64-v8a --no-daemon` in `android/`.
6. Upload the APK as the artifact `habeas-copilot-arm64-apk`.

Download the APK from the run summary page, under Artifacts.

The APK is a **debug build and is not signed with a release key**. Android accepts it for side-loading. The Play Store needs a release keystore, and you must keep that keystore out of the repository.

## Local build

You need JDK 21 and the Android SDK (platform 37, build-tools for API 37).

```bash
npm ci
npm run android:sync   # builds the web app and syncs it into android/
npm run android:apk    # builds the arm64 debug APK
```

Output: `android/app/build/outputs/apk/debug/app-debug.apk`

If `ANDROID_HOME` is not set, add a `local.properties` file in `android/` with `sdk.dir=/path/to/Android/Sdk`. That file is git-ignored.

## arm64 only

`android/app/build.gradle` sets `ndk { abiFilters 'arm64-v8a' }` in `defaultConfig`, and the Gradle command also passes `-PreactNativeArchitectures=arm64-v8a`.

This app has no native libraries of its own, so the APK runs on any device through the WebView. The arm64 filter keeps any future native plugin libraries limited to 64-bit ARM.

## Known limitation

The app uses Firebase Google sign-in through a popup. Android WebView often blocks Google sign-in popups (`disallowed_useragent`). Test the APK on a real arm64 phone. If sign-in fails there, the fix is a native Google sign-in plugin or an email sign-in method — that change is outside this workflow.
