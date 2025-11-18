'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { getDb } from '../../../../../lib/firebase';

export default function MemberDetailsPage() {
  const params = useParams();
  const { orgId, teamId, memberId } = params;
  const [member, setMember] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchMemberDetails = async () => {
      try {
        const db = getDb();
        
        if (!db) {
          setError('Database not initialized');
          setLoading(false);
          return;
        }

        const userDoc = await getDoc(doc(db, 'users', memberId));
        
        if (userDoc.exists()) {
          const userData = userDoc.data();
          
          // Verify the IDs match
          if (userData.orgStaticId === orgId && userData.teamStaticId === teamId) {
            setMember({
              id: memberId,
              ...userData,
            });
          } else {
            setError('Invalid member link');
          }
        } else {
          setError('Member not found');
        }
      } catch (err) {
        setError('Failed to load member details');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    if (memberId) {
      fetchMemberDetails();
    }
  }, [memberId, orgId, teamId]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen bg-gray-50">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex justify-center items-center h-screen bg-gray-50">
        <div className="text-xl text-red-600">{error}</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="max-w-2xl mx-auto px-4 py-12">
        <div className="bg-white rounded-lg shadow-lg p-8">
          <div className="flex items-center justify-center mb-8">
            <div className="w-24 h-24 bg-gradient-to-br from-blue-400 to-indigo-600 rounded-full flex items-center justify-center text-white text-3xl font-bold">
              {member?.name?.charAt(0).toUpperCase()}
            </div>
          </div>

          <h1 className="text-4xl font-bold text-center mb-2">{member?.name}</h1>
          
          <div className="flex justify-center mb-8">
            <span className="px-4 py-2 bg-blue-100 text-blue-800 rounded-full text-sm font-semibold">
              {member?.isAdmin ? 'Administrator' : 'Member'}
            </span>
          </div>

          <div className="space-y-6 border-t pt-8">
            <div className="flex justify-between items-center">
              <span className="text-gray-600 font-semibold">Email</span>
              <span className="text-gray-900">{member?.email}</span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-gray-600 font-semibold">Member ID</span>
              <span className="text-gray-900 font-mono text-sm">{member?.id}</span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-gray-600 font-semibold">Organization ID</span>
              <span className="text-gray-900 font-mono text-sm">{orgId}</span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-gray-600 font-semibold">Team ID</span>
              <span className="text-gray-900 font-mono text-sm">{teamId}</span>
            </div>

            {member?.createdAt && (
              <div className="flex justify-between items-center">
                <span className="text-gray-600 font-semibold">Joined</span>
                <span className="text-gray-900">
                  {new Date(member.createdAt.toDate()).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </span>
              </div>
            )}
          </div>

          <div className="mt-8 p-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-600">
              <span className="font-semibold">Share URL:</span>
            </p>
            <div className="mt-2 p-2 bg-gray-100 rounded text-xs font-mono break-all">
              {`${typeof window !== 'undefined' ? window.location.origin : ''}/org/${orgId}/team/${teamId}/${memberId}`}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}