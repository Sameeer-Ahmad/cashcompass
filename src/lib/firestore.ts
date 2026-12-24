import { connectFirestoreEmulator, getFirestore } from "firebase/firestore";
import { app, isEmulatorMode } from "@/lib/firebase";

export const db = getFirestore(app);

if (isEmulatorMode) {
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
}
