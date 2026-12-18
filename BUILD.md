# Android build

Habeas Copilot is a native Kotlin + Jetpack Compose app in `android/`. It does not use a WebView, Capacitor, Node or a website.

## GitHub Actions

Workflow: `.github/workflows/android-arm64.yml` ("Build arm64 APK").

It runs on every push to `main`, on pull requests, and on manual dispatch from the Actions tab.

Steps:

1. Install JDK 21 and the Android SDK.
2. Install Android platform 37.1.
3. Run `./gradlew assembleDebug --no-daemon` in `android/`.
4. Show the APK and check for native libraries.
5. Upload the APK as the artifact `habeas-copilot-arm64-apk`.

Download the APK from the run summary page, under Artifacts.

The app is pure Kotlin/Java and has no native `.so` libraries. The same APK runs on arm64-v8a and other Android ABIs. The artifact name keeps the arm64 label from the original request.

The APK is a **debug build and is not signed with a release key**. Android accepts it for side-loading. The Play Store needs a release keystore, and you must keep that keystore out of the repository.

## Local build

You need JDK 21 and the Android SDK with platform 37.1 (`platforms;android-37.1`).

```bash
cd android
chmod +x gradlew     # Linux/macOS only
./gradlew assembleDebug
```

Output: `android/app/build/outputs/apk/debug/app-debug.apk`

If `ANDROID_HOME` is not set, add `android/local.properties` with `sdk.dir=/path/to/Android/Sdk`. That file is ignored by git.

## No sign-in

The app has no sign-in step. It opens directly to the home screen. API keys are stored in private app storage on the device and are sent only to the provider you configured.

## Preferences first

Profile, memory and reply language are saved with a synchronous commit to private app storage on every change. Provider Save writes the key and auth header with the same synchronous commit before it calls the provider to test the key and fetch all models.
