'use client';

import { useAuth } from './lib/authContext';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function Home() {
  const { user, isAdmin, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (user) {
        router.push(isAdmin ? '/admin' : '/member');
      } else {
        router.push('/auth/signin');
      }
    }
  }, [user, isAdmin, loading, router]);

  return <div className="flex justify-center items-center h-screen">Redirecting...</div>;
}
