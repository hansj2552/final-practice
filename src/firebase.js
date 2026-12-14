import { initializeApp } from "firebase/app";
import { getDatabase } from "firebase/database";

const firebaseConfig = {
  apiKey: "AIzaSyDz1v0Duzh7-T2MduYl3l1vNUUYrIqZOYg",
  authDomain: "my-website-db48e.firebaseapp.com",
  databaseURL: "https://my-website-db48e-default-rtdb.firebaseio.com",
  projectId: "my-website-db48e",
  storageBucket: "my-website-db48e.firebasestorage.app",
  messagingSenderId: "722356712806",
  appId: "1:722356712806:web:90353081a1a531be2404a7",
  measurementId: "G-2H2Q2H4335"
};

const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);