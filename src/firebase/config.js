import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: "AIzaSyBMCAo4ZUMqxagc49y57h86TBewbCmlvZ8",
  authDomain: "ecowaste-82107.firebaseapp.com",
  projectId: "ecowaste-82107",
  storageBucket: "ecowaste-82107.firebasestorage.app",
  messagingSenderId: "235588748623",
  appId: "1:235588748623:web:0f997491ef54029a73713a"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);



