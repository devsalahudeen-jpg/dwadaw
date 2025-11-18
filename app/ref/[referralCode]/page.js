'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function ReferralLandingPage() {
  const params = useParams();
  const router = useRouter();
  const { referralCode } = params;

  useEffect(() => {
    router.push(`/auth/signup?ref=${referralCode}`);
  }, [referralCode, router]);

  return (
    <div className="flex justify-center items-center h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="text-center">
        <h1 className="text-3xl font-bold mb-4">Loading referral link...</h1>
        <p className="text-gray-600">Redirecting you to sign up...</p>
      </div>
    </div>
  );
}