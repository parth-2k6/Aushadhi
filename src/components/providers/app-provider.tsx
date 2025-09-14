
"use client";

import { createContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { User as FirebaseUser, onAuthStateChanged, signInWithEmailAndPassword, signOut, createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { User, UserRole, Language, Translations } from '@/lib/types';
import { auth, db } from '@/lib/firebase';
import en from '@/lib/locales/en.json';
import hi from '@/lib/locales/hi.json';
import pa from '@/lib/locales/pa.json';
import { useRouter, usePathname } from 'next/navigation';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';


const translations: Record<Language, Translations> = { en, hi, pa };

interface AppContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, role: UserRole) => Promise<void>;
  logout: () => void;
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: string) => string;
  updateUserProfile: (details: { displayName: string; photoURL?: string; location?: string; paymentDetails?: string; qrCodeUrl?: string }) => Promise<void>;
}

export const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [language, setLanguage] = useState<Language>('en');
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();
  
  const handleUserUpdate = async (firebaseUser: FirebaseUser | null, role?: UserRole) => {
    if (firebaseUser) {
      const userDocRef = doc(db, "users", firebaseUser.uid);
      const userDoc = await getDoc(userDocRef);

      let appUser: User;

      if (userDoc.exists()) {
        appUser = userDoc.data() as User;
        // Ensure latest Firebase Auth data is present
        appUser.name = firebaseUser.displayName || appUser.name;
        appUser.photoURL = firebaseUser.photoURL || appUser.photoURL;
      } else {
        const storedRole = role || sessionStorage.getItem('aushadhi-pending-role') as UserRole;
        if (storedRole) {
            appUser = {
                id: firebaseUser.uid,
                name: firebaseUser.displayName || firebaseUser.email || 'User',
                email: firebaseUser.email,
                role: storedRole,
                status: 'Active',
                photoURL: firebaseUser.photoURL || undefined,
            };
            await setDoc(userDocRef, { ...appUser, createdAt: serverTimestamp() });
        } else {
          await signOut(auth);
          return;
        }
      }
      
      setUser(appUser);
      localStorage.setItem('aushadhi-user', JSON.stringify(appUser));
      sessionStorage.removeItem('aushadhi-pending-role');
      
    } else {
      setUser(null);
      localStorage.removeItem('aushadhi-user');
    }
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      await handleUserUpdate(firebaseUser);
      setIsLoading(false);
    });
    
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const storedLang = localStorage.getItem('aushadhi-lang');
    if (storedLang && ['en', 'hi', 'pa'].includes(storedLang)) {
      setLanguage(storedLang as Language);
    }
  }, []);

  const login = async (email: string, password: string) => {
    try {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const userDoc = await getDoc(doc(db, "users", userCredential.user.uid));
        if (!userDoc.exists()) {
            throw new Error("User data not found in database.");
        }
    } catch (error: any) {
        if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
            throw new Error("Invalid email or password.");
        }
        else {
            throw new Error(error.message || 'Failed to login.');
        }
    }
  };

  const signup = async (email: string, password: string, role: UserRole) => {
    try {
        sessionStorage.setItem('aushadhi-pending-role', role);
        await createUserWithEmailAndPassword(auth, email, password);
    } catch (error: any) {
        sessionStorage.removeItem('aushadhi-pending-role');
        if (error.code === 'auth/email-already-in-use') {
            throw new Error('This email is already in use. Please login.');
        }
        throw new Error(error.message || 'Failed to create user.');
    }
  };

  const logout = async () => {
    await signOut(auth);
    router.push('/');
  };

  const updateUserProfile = async (details: { displayName: string; photoURL?: string; location?: string; paymentDetails?: string; qrCodeUrl?: string }) => {
    const firebaseUser = auth.currentUser;
    if (firebaseUser) {
        await updateProfile(firebaseUser, { 
            displayName: details.displayName,
            photoURL: details.photoURL,
        });
        
        const userDocRef = doc(db, "users", firebaseUser.uid);
        await setDoc(userDocRef, { name: details.displayName, photoURL: details.photoURL }, { merge: true });

        if (user?.role === 'pharmacy') {
          const pharmacyDocRef = doc(db, "pharmacies", firebaseUser.uid);
          const pharmacyData: {name: string, location?: string, paymentDetails?: string, qrCodeUrl?: string} = { name: details.displayName };
          if(details.location) pharmacyData.location = details.location;
          if(details.paymentDetails) pharmacyData.paymentDetails = details.paymentDetails;
          if(details.qrCodeUrl) pharmacyData.qrCodeUrl = details.qrCodeUrl;
          await setDoc(pharmacyDocRef, pharmacyData, { merge: true });
        }
        if (user?.role === 'doctor') {
            const doctorDocRef = doc(db, "doctors", firebaseUser.uid);
            await setDoc(doctorDocRef, { name: details.displayName, photoURL: details.photoURL }, { merge: true });
        }

        await handleUserUpdate(firebaseUser);
    } else {
        throw new Error("No user is signed in to update.");
    }
  };

  const handleSetLanguage = (lang: Language) => {
    localStorage.setItem('aushadhi-lang', lang);
    setLanguage(lang);
  };

  const t = useCallback((key: string): string => {
    const keys = key.split('.');
    let result: any = translations[language];
    for (const k of keys) {
      result = result?.[k];
      if (result === undefined) {
        return key;
      }
    }
    return result || key;
  }, [language]);

  useEffect(() => {
    if (isLoading) return;
  
    const isAuthPage = pathname === '/';
    const isPublicPage = pathname.startsWith('/symptom-checker');
    const isProfileSetupPage = pathname === '/profile-setup';
    const isMyProfilePage = pathname === '/my-profile';
  
    if (user) {
      const isProfileIncomplete = !user.name || user.name === user.email || user.name === 'User';
      
      if (isProfileIncomplete && !isProfileSetupPage) {
        router.push('/profile-setup');
      } else if (!isProfileIncomplete && (isAuthPage || isProfileSetupPage)) {
        router.push(`/${user.role}/dashboard`);
      }
    } else {
      if (!isAuthPage && !isPublicPage && !isProfileSetupPage && !isMyProfilePage) {
        router.push('/');
      }
    }
  }, [user, pathname, router, isLoading]);
  
  const value = {
    user,
    login,
    signup,
    logout,
    language,
    setLanguage: handleSetLanguage,
    t,
    updateUserProfile
  };

  if (isLoading && !pathname.startsWith('/symptom-checker') && pathname !== '/' && !pathname.startsWith('/profile-setup') && pathname !== '/my-profile') {
    return null; 
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
