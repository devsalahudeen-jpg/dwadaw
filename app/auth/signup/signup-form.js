'use client';
export const dynamic = "force-dynamic";

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc, collection, getDocs } from 'firebase/firestore';
import { getAuth_, getDb } from '../../lib/firebase';

function generateStaticId() {
  return Math.random().toString(36).substring(2, 15) +
         Math.random().toString(36).substring(2, 15);
}

export default function SignUpForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [referralCode, setReferralCode] = useState('');
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const refCode = searchParams.get('ref');
    if (refCode) setReferralCode(refCode);
  }, [searchParams]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    // 🔥 Initialize Firebase services safely
    const auth = getAuth_();
    const db = getDb();

    if (!auth || !db) {
      setError('Authentication service not available');
      setLoading(false);
      return;
    }

    try {
      // 1️⃣ Create Firebase user
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const firebaseUser = userCredential.user;

      // 2️⃣ Generate IDs
      const orgStaticId = generateStaticId();
      const teamStaticId = generateStaticId();
      const userReferralCode = Math.random().toString(36).substring(2, 15);

      // 3️⃣ Create referral link object
      const referralLink = {
        id: userReferralCode,
        name: `${name}'s Referral Link`,
        referralCode: userReferralCode,
        memberUid: firebaseUser.uid,
        fullLink: `https://addendum.vercel.app/ref/${userReferralCode}`,
        createdAt: new Date(),
        referredUsers: [],
        commissions: 0,
      };

      // 4️⃣ Full profile link
      const fullProfileLink =
        `https://addendum.vercel.app/org/${orgStaticId}/team/${teamStaticId}/${firebaseUser.uid}`;

      // 5️⃣ Create user doc
      await setDoc(doc(db, 'users', firebaseUser.uid), {
        name,
        email,
        isAdmin: false,
        createdAt: new Date(),
        orgStaticId,
        teamStaticId,
        memberLink: fullProfileLink,
        referralCode: referralCode || null,
        referredBy: referralCode || null,
        referralLinks: [referralLink],
      });

      // 6️⃣ Record referral
      if (referralCode) {
        await recordReferral(referralCode, firebaseUser.uid, name, email, db);
      }

      router.push('/auth/signin');
    } catch (err) {
      setError(err.message || 'Failed to sign up');
      setLoading(false);
    }
  };

  const recordReferral = async (refCode, newUserId, newUserName, newUserEmail, db) => {
    try {
      const usersRef = collection(db, 'users');
      const snapshot = await getDocs(usersRef);

      let referrerDoc = null;
      snapshot.forEach(docSnap => {
        const data = docSnap.data();
        if (data.referralLinks?.some(link => link.referralCode === refCode)) {
          referrerDoc = { id: docSnap.id, data };
        }
      });

      if (!referrerDoc) return;

      const { id: referrerUid, data: referrerData } = referrerDoc;

      const updatedLinks = referrerData.referralLinks.map(link => {
        if (link.referralCode === refCode) {
          return {
            ...link,
            referredUsers: [
              ...(link.referredUsers || []),
              {
                id: newUserId,
                name: newUserName,
                email: newUserEmail,
                signupDate: new Date(),
                status: 'active'
              }
            ],
            clicks: (link.clicks || 0) + 1
          };
        }
        return link;
      });

      await setDoc(
        doc(db, 'users', referrerUid),
        { ...referrerData, referralLinks: updatedLinks },
        { merge: true }
      );

      await setDoc(doc(db, 'notifications', `${referrerUid}_${Date.now()}`), {
        referrerUid,
        type: 'new_referral',
        newUserName,
        newUserEmail,
        referralCodeName: referrerData.referralLinks.find(l => l.referralCode === refCode)?.name,
        timestamp: new Date(),
        read: false,
      });

    } catch (err) {
      console.error('Error recording referral:', err);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full space-y-8">
        <h2 className="text-3xl font-bold text-center">Sign Up</h2>

        {referralCode && (
          <div className="bg-green-100 text-green-700 p-3 rounded">
            ✓ You were referred by a link!
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {error && <div className="bg-red-100 text-red-700 p-3 rounded">{error}</div>}

          <input
            type="text"
            placeholder="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-4 py-2 border rounded-lg"
            required
          />
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-2 border rounded-lg"
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-2 border rounded-lg"
            required
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-2 rounded-lg"
          >
            {loading ? 'Signing up...' : 'Sign Up'}
          </button>
        </form>

        <p className="text-center">
          Already have an account?
          <Link href="/auth/signin" className="text-blue-600 hover:underline"> Sign In</Link>
        </p>
      </div>
    </div>
  );
}
