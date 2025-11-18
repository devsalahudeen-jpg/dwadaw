'use client';
export const dynamic = "force-dynamic";

import { Suspense } from 'react';
import SignUpForm from './signup-form';

export default function SignUp() {
  return (
    <Suspense fallback={<div className="flex justify-center items-center h-screen">Loading...</div>}>
      <SignUpForm />
    </Suspense>
  );
}