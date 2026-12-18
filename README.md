# Habeas Copilot

A native Android app for U.S. criminal law and federal habeas corpus practice under 28 U.S.C. § 2254.

The app is built with Kotlin and Jetpack Compose. It has no WebView, no website build and no server. The UI runs natively on the Android device, and the device calls AI providers directly over HTTPS with the user's own keys (BYOK).

## Features

- **Legal Chat**: U.S. criminal and habeas intake agent with action shortcuts to the tools.
- **§ 2254 Petition**: form and drafting for a 28 U.S.C. § 2254 petition. Save drafts on the device, copy, share, or share as PDF.
- **Demand Letter**: demand, records, preservation and bail letters. Copy, share, or share as PDF.
- **Case Summary**: summarize a charging document, transcript, appellate opinion or § 2254 record. Checks the § 2244(d) deadline and habeas grounds.
- **Charge Finder**: describe facts to find possible federal and state offences, punishment, defences and habeas issues.
- **Document Analyzer**: pick a PDF or image. PDF text is extracted on the device; images go to a vision-capable model.
- **Federal Timeline**: arrest to direct appeal, state post-conviction review and § 2254 deadlines.
- **Know Your Rights** and **Legal Dictionary**: constitutional rights and 20 core U.S. criminal and habeas terms.
- **Due Process Sim**: practice a traffic stop, Miranda questioning, plea offer, sentencing or revocation hearing.
- **Profile & Memory**: name, state, role, notes and reply language are saved to private app storage first, before any key save or network call. The AI uses them when relevant.
- **PDF export and share**: petition and demand-letter drafts can be shared as text or as a PDF through the Android share sheet.

## AI providers

Built-in providers:

- OpenAI
- Google Gemini
- Anthropic Claude
- OpenRouter
- Groq
- NVIDIA NIM
- DeepSeek
- xAI Grok
- Mistral AI

Add as many **custom providers** as needed. Custom providers use the OpenAI style (base URL, models path, chat path, auth header and scheme).

Each provider supports:

- API key stored in private app storage on the device.
- Editable auth header name and prefix/scheme (`Bearer `, `Token `, no prefix, or any custom value). The final header is shown before you save.
- **Save key & test key**: saves the key and header to the device first, then calls the provider's models endpoint and loads **all** available models. The count and any error are shown.
- **Searchable multi-select model dropdown**: choose any number of models from the full fetched list. A separate picker chooses the primary chat model.
- **Test chat**: sends a small request to the selected model and shows the reply or error.
- **Advanced endpoints**: models path and method, chat path and method, extra headers, and per-task endpoints for embeddings, images, audio transcription and custom paths. Each task has an on/off switch, path or full URL, method (GET/POST/PUT/PATCH/DELETE), request format (OpenAI JSON, raw JSON template, multipart form, form URL encoded, query params, no body), a model picker, an optional body template (`{{model}}`, `{{prompt}}`, `{{input}}`) and a test button.

## Build

The APK is built by GitHub Actions on every push to `main` (`.github/workflows/android-arm64.yml`). Download it from the run's Artifacts as `habeas-copilot-arm64-apk`.

Local build needs JDK 21 and the Android SDK with platform 37.1:

```bash
cd android
./gradlew assembleDebug
```

Output: `android/app/build/outputs/apk/debug/app-debug.apk`.

See [BUILD.md](BUILD.md) for details.

## Project structure

```text
android/
  app/src/main/java/com/habeascopilot/app/
    MainActivity.kt
    data/           # models, built-in providers, local storage, app state
    network/        # OkHttp client, auth headers, model fetch, chat adapters, endpoint tests
    ai/             # legal prompts and task functions
    ui/             # theme, shared components, dialogs, screens
    util/           # file picking, PDF text extraction, sharing, PDF export
  app/src/main/res/
.github/workflows/android-arm64.yml
```

## Legal disclaimer

Habeas Copilot gives legal information, not legal advice. It is not a lawyer. Deadlines under 28 U.S.C. § 2244(d) are strict and can end a case. A licensed attorney must review every document before you file it.
