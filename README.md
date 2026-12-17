# Habeas Copilot - U.S. Criminal Law & Habeas Corpus Assistant

Habeas Copilot is an AI legal assistant for **U.S. criminal law** and **federal habeas corpus** practice under **28 U.S.C. § 2254**. It explains charges, drafts a § 2254 petition, analyzes court records, and shows the deadlines that end cases.

It uses **your own API key**. You pick one of three providers in the app: Google Gemini, OpenRouter or NVIDIA NIM. Keys stay in the browser and go only to the provider you choose.

## Key Features

*   **English and Spanish** interface and AI answers.
*   **Legal Chat**: answers on charges, bail, appeals, exhaustion, procedural default and the § 2244(d) one-year deadline.
*   **§ 2254 Petition Builder**: collects the facts step by step and drafts a petition with caption, custody statement, exhaustion, timeliness and separate grounds under § 2254(d)(1). Exports to PDF.
*   **Charge Finder**: maps a described incident to federal and state offences, felony or misdemeanor, punishment and defences.
*   **Document Analyzer**: reads PDFs and images of indictments, plea transcripts, appellate opinions and prison records.
*   **Case Summary**: summarizes a record and lists the strongest habeas grounds.
*   **Federal Timeline**: arrest to direct appeal, state post-conviction review and § 2254, with the rule or statute for each deadline.
*   **Know Your Rights and Legal Dictionary**: Fourth, Fifth, Sixth, Eighth and Fourteenth Amendment rights, and plain definitions of habeas terms.
*   **Due Process Sim**: practice a traffic stop, Miranda questioning, a plea offer or a revocation hearing.
*   **BYOK Settings**: add, replace or remove a key per provider and pick the model.

## AI Providers (BYOK)

| Provider | Environment variable | Where to get a key |
| --- | --- | --- |
| Google Gemini | `GEMINI_API_KEY` | https://aistudio.google.com/app/apikey |
| OpenRouter | `OPENROUTER_API_KEY` | https://openrouter.ai/keys |
| NVIDIA NIM | `NVIDIA_API_KEY` | https://build.nvidia.com/settings/api-keys |

Set a key in the app under **Keys** (saved in `localStorage`), or set the environment variable at build time to ship a default key. The app uses the provider you mark as active. OpenRouter and NVIDIA use their OpenAI-compatible `/chat/completions` endpoints.

## Tech Stack

*   React 19 + TypeScript, Vite 6
*   Tailwind CSS 4 (mobile first, dark)
*   `@google/genai` for Gemini, plain `fetch` for OpenRouter and NVIDIA NIM
*   Firebase Auth for sign-in
*   jsPDF for petition and letter export
*   Capacitor 9 for the Android WebView shell

## Project Structure

```text
.
├── App.tsx                   # Routing and shared views
├── types.ts                  # View, Language, AgentAction, petition and provider types
├── services/
│   ├── providers.ts          # BYOK keys, model choice, Gemini/OpenRouter/NVIDIA calls
│   └── ai.ts                 # U.S. criminal and § 2254 prompts and tasks
├── views/
│   ├── Home.tsx              # Dashboard
│   ├── Chat.tsx              # Intake agent with voice
│   ├── PetitionGenerator.tsx # § 2254 petition builder
│   ├── DemandLetter.tsx      # Demand, records and preservation letters
│   ├── LawFinder.tsx         # Charge finder
│   ├── DocumentAnalyzer.tsx  # PDF and image analysis
│   ├── Timeline.tsx          # Federal and state procedure timelines
│   ├── CaseSim.tsx           # Due process simulator
│   └── Settings.tsx          # AI provider settings
├── android/                  # Capacitor Android project (arm64)
└── .github/workflows/android-arm64.yml
```

## Run Locally

```bash
npm ci
npm run dev        # http://localhost:3000
npm run lint       # tsc --noEmit
npm run build
```

## Build the arm64 APK

The workflow `.github/workflows/android-arm64.yml` builds a debug APK for `arm64-v8a` on every push to `main`, on pull requests, and on manual dispatch. Download it from the run's Artifacts as `habeas-copilot-arm64-apk`.

Local build needs JDK 21 and the Android SDK:

```bash
npm run android:apk
```

See [BUILD.md](BUILD.md) for details, the output path and the WebView sign-in limitation.

## Legal Disclaimer

Habeas Copilot gives legal information, not legal advice. It is not a lawyer. Deadlines under 28 U.S.C. § 2244(d) are strict and can end a case. A licensed attorney must review every document before you file it.
