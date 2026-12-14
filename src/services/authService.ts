import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, } from 'firebase/auth'; 
import { doc, setDoc, getDoc } from 'firebase/firestore'; 
import { auth, db } from './firebase'; 
import { User, UserRole } from '../types/restaurant';