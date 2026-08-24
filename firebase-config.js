import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyDB-Crs-3Z_t9UwJX9aRA3gXLWooEMlkGg",
  authDomain: "ekota345app.firebaseapp.com",
  databaseURL: "https://ekota345app-default-rtdb.firebaseio.com",
  projectId: "ekota345app",
  storageBucket: "ekota345app.firebasestorage.app",
  messagingSenderId: "1201070248",
  appId: "1:1201070248:web:86f37eb429f0a919faa29d",
  measurementId: "G-927MW770M5"
};

const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);