import { initializeApp, type FirebaseApp } from "firebase/app";
import {
  browserLocalPersistence,
  connectAuthEmulator,
  indexedDBLocalPersistence,
  initializeAuth,
  type Dependencies,
} from "firebase/auth";

export const isEmulatorMode = import.meta.env.MODE === "emulators";

// "demo-" projects don't exist online, so emulator mode can never reach real data.
const config = isEmulatorMode
  ? {
      apiKey: "demo",
      authDomain: "localhost",
      projectId: "demo-cashcompass",
    }
  : {
      apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
      authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
      appId: import.meta.env.VITE_FIREBASE_APP_ID,
    };

if (Object.values(config).some((value) => !value)) {
  throw new Error(
    "Firebase settings are missing. Copy .env.example to .env.local and fill it in.",
  );
}

export function createAuth(app: FirebaseApp, dependencies: Dependencies) {
  const auth = initializeAuth(app, dependencies);
  if (isEmulatorMode)
    connectAuthEmulator(auth, "http://127.0.0.1:9099", {
      disableWarnings: true,
    });
  return auth;
}

export const app = initializeApp(config);
export const auth = createAuth(app, {
  persistence: [indexedDBLocalPersistence, browserLocalPersistence],
});
