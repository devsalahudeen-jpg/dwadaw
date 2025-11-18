'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { getAuth_, getDb } from './firebase';
import { setPersistence, browserLocalPersistence } from 'firebase/auth';

// Define the shape of your auth context
interface AuthContextType {
  user: { uid: string; email: string | null; name: string } | null;
  isAdmin: boolean;
  loading: boolean;
}

// Provide a default value (null) and type it
const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<{ uid: string; email: string | null; name: string } | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const auth = getAuth_();
    const db = getDb();

    if (!auth || !db) {
      setLoading(false);
      return;
    }

    setPersistence(auth, browserLocalPersistence)
      .then(() => {
        const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
          try {
            if (firebaseUser) {
              const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
              const userData = userDoc.data();

              setUser({
                uid: firebaseUser.uid,
                email: firebaseUser.email,
                name: userData?.name || '',
              });
              setIsAdmin(userData?.isAdmin || false);
            } else {
              setUser(null);
              setIsAdmin(false);
            }
          } catch (error) {
            console.error('Auth state error:', error);
            setUser(null);
            setIsAdmin(false);
          } finally {
            setLoading(false);
          }
        });

        return () => unsubscribe();
      })
      .catch((error) => {
        console.error('Persistence error:', error);
        setLoading(false);
      });
  }, []);

  return (
    <AuthContext.Provider value={{ user, isAdmin, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}