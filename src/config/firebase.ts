import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyBtoGaTQ2lCKrPfzqAFM8_WWyVma8FARf8",
  authDomain: "dc-bot-seller.firebaseapp.com",
  projectId: "dc-bot-seller",
  storageBucket: "dc-bot-seller.firebasestorage.app",
  messagingSenderId: "744111157006",
  appId: "1:744111157006:web:bef7bc0879ff6dc95b715f",
  measurementId: "G-CQTKVHPXQP"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firestore and Auth
export const db = getFirestore(app);
export const auth = getAuth(app);

export default app;
