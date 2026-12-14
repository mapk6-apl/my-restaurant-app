import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, } from 'firebase/auth'; 
import { doc, setDoc, getDoc } from 'firebase/firestore'; 
import { auth, db } from './firebase'; 
import { User, UserRole } from '../types/restaurant';

// Registers a new user with Firebase Auth and saves their profile & role in Firestore.
export const registerUser = async (
  email: string,
  pass: string,
  name: string,
  role: UserRole = 'customer'
): Promise<User> => {

  // 1. Create account in Firebase Authentication
  const userCredential = await createUserWithEmailAndPassword(auth, email, pass);
  const uid = userCredential.user.uid;

  const userData: User = {
    id: uid,
    email,
    name,
    role,
  };

    // 2. Persist user document record in Firestore 'users' collection
  await setDoc(doc(db, 'users', uid), {
    ...userData,
    createdAt: new Date().toISOString(),
  });

  return userData;
};

// Logs in an existing user and fetches their profile & role from Firestore.
export const loginUser = async (
  email: string,
  pass: string
): Promise<User> => {
  // 1. Authenticate credentials with Firebase Auth
  const userCredential = await signInWithEmailAndPassword(auth, email, pass);
  const uid = userCredential.user.uid;

    // 2. Fetch role & profile details from Firestore
  const userProfile = await getUserProfile(uid);

  if (!userProfile) {
    throw new Error('User record not found in Firestore.');
  }

  return userProfile;
};

// Fetches user profile document (including role) from Firestore by UID.
export const getUserProfile = async (uid: string): Promise<User | null> => {
  const userDocRef = doc(db, 'users', uid);
  const userSnap = await getDoc(userDocRef);

  if (userSnap.exists()) {
    const data = userSnap.data();
    return {
      id: uid,
      email: data.email,
      name: data.name,
      role: data.role as UserRole,
    };
  }

  return null;
};

// Signs out the active user session.
export const logoutUser = async (): Promise<void> => {
  await signOut(auth);
};


