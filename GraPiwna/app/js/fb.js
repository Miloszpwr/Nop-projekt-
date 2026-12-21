// =====================================================================
//  fb.js – cienka warstwa nad Firebase Realtime Database + anonimowe logowanie.
//  Tryb DEMO (bez Firebase, w jednej przeglądarce): adres z ?demo=1
//  albo przycisk „Tryb demo” na ekranie błędu konfiguracji. Dane trzymane
//  są wtedy w localStorage i synchronizowane między kartami przeglądarki.
// =====================================================================
import { firebaseConfig } from "./firebase-config.js";

const FB = "https://www.gstatic.com/firebasejs/10.12.2";
const params = new URLSearchParams(location.search);
if (params.get("demo") === "1") localStorage.setItem("grapiwna.demo", "1");
if (params.get("demo") === "0") localStorage.removeItem("grapiwna.demo");
export const DEMO = localStorage.getItem("grapiwna.demo") === "1";

let impl = null;
let uid = null;
let offset = 0;

export function configOk() {
  return !!(firebaseConfig && firebaseConfig.apiKey && !firebaseConfig.apiKey.startsWith("WKLEJ")
    && firebaseConfig.databaseURL && !firebaseConfig.databaseURL.includes("TWOJ-PROJEKT"));
}

/** Łączy z bazą i loguje anonimowo. Ten sam identyfikator (uid) zostaje po odświeżeniu strony. */
export async function connect() {
  if (DEMO) {
    impl = await import("./fake-db.js");
    uid = impl.demoUid();
    return uid;
  }
  if (!configOk()) throw new Error("CONFIG");
  const [{ initializeApp }, A, D] = await Promise.all([
    import(`${FB}/firebase-app.js`), import(`${FB}/firebase-auth.js`), import(`${FB}/firebase-database.js`),
  ]);
  const app = initializeApp(firebaseConfig);
  const auth = A.getAuth(app);
  const db = D.getDatabase(app);
  const user = await new Promise((resolve, reject) => {
    const unsub = A.onAuthStateChanged(auth, u => {
      if (u) { unsub(); resolve(u); }
      else A.signInAnonymously(auth).catch(e => { unsub(); reject(e); });
    });
  });
  uid = user.uid;
  impl = { ...D, ref: path => D.ref(db, path) };
  D.onValue(D.ref(db, ".info/serverTimeOffset"), s => { offset = s.val() || 0; });
  return uid;
}

export const getUid = () => uid;
export const r = path => impl.ref(path);
/** Czas serwera (ms) – wspólny zegar dla wszystkich urządzeń. */
export const serverNow = () => Date.now() + offset;

export const onValue = (...a) => impl.onValue(...a);
export const get = (...a) => impl.get(...a);
export const set = (...a) => impl.set(...a);
export const update = (...a) => impl.update(...a);
export const remove = (...a) => impl.remove(...a);
export const runTransaction = (...a) => impl.runTransaction(...a);
export const onDisconnect = (...a) => impl.onDisconnect(...a);
export const serverTimestamp = () => impl.serverTimestamp();

/** Wywołuje cb(true/false) przy każdej zmianie połączenia z bazą. */
export function onConnection(cb) {
  return impl.onValue(impl.ref(".info/connected"), s => cb(s.val() === true));
}
