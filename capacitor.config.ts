import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.habeascopilot.app',
  appName: 'Habeas Copilot',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
    backgroundColor: '#0f172a',
  },
  plugins: {
    // Send fetch requests through the Android network stack so providers that
    // block browser CORS (NVIDIA) work in the app.
    CapacitorHttp: {
      enabled: true,
    },
  },
};

export default config;
