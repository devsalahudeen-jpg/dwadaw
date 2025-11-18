'use client';

import { useAuth } from '../lib/authContext';
import { useRouter } from 'next/navigation';
import { signOut } from 'firebase/auth';
import { getAuth_, getDb } from '../lib/firebase';
import { useState, useEffect } from 'react';
import { collection, query, getDocs, updateDoc, doc } from 'firebase/firestore';
import { QRCodeCanvas } from 'qrcode.react';

export default function AdminPanel() {
  const { user, isAdmin, loading } = useAuth();
  const router = useRouter();
  const [members, setMembers] = useState([]);
  const [membersLoading, setMembersLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedMember, setSelectedMember] = useState(null);

  useEffect(() => {
    if (isAdmin) {
      fetchMembers();
    }
  }, [isAdmin]);

  const fetchMembers = async () => {
    try {
      const db = getDb();
      if (!db) return;

      const q = query(collection(db, 'users'));
      const querySnapshot = await getDocs(q);
      const membersList = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      setMembers(membersList);
      setMembersLoading(false);
    } catch (error) {
      console.error('Error fetching members:', error);
      setMembersLoading(false);
    }
  };

  const toggleAdmin = async (memberId, currentStatus) => {
    try {
      const db = getDb();
      if (!db) return;

      const userRef = doc(db, 'users', memberId);
      await updateDoc(userRef, { isAdmin: !currentStatus });

      setMembers(
        members.map((m) =>
          m.id === memberId ? { ...m, isAdmin: !currentStatus } : m
        )
      );
    } catch (error) {
      console.error('Error updating member:', error);
    }
  };

  const openShareModal = (member) => {
    setSelectedMember(member);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedMember(null);
  };

  const handleLogout = async () => {
    const auth = getAuth_();
    if (!auth) return;

    await signOut(auth);
    document.cookie = 'authToken=; path=/; max-age=0';
    router.push('/auth/signin');
  };

  if (loading)
    return (
      <div className="flex justify-center items-center h-screen">Loading...</div>
    );
  if (!isAdmin)
    return (
      <div className="flex justify-center items-center h-screen">
        Access Denied
      </div>
    );

  return (
    <div className="min-h-screen bg-gray-100">
      <nav className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between">
          <h1 className="text-2xl font-bold">Admin Panel</h1>
          <div className="flex items-center gap-4">
            <span className="text-gray-700">{user?.email}</span>
            <button
              onClick={handleLogout}
              className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
            >
              Logout
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <h2 className="text-2xl font-bold mb-6">Members List</h2>

        {membersLoading ? (
          <div className="flex justify-center">Loading members...</div>
        ) : (
          <div className="bg-white shadow-md rounded-lg overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-semibold">
                    Name
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold">
                    Email
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold">
                    Role
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {members.map((member) => (
                  <tr key={member.id} className="border-b hover:bg-gray-50">
                    <td className="px-6 py-4">{member.name}</td>
                    <td className="px-6 py-4">{member.email}</td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-3 py-1 rounded-full text-sm font-semibold ${
                          member.isAdmin
                            ? 'bg-red-100 text-red-800'
                            : 'bg-green-100 text-green-800'
                        }`}
                      >
                        {member.isAdmin ? 'Admin' : 'Member'}
                      </span>
                    </td>
                    <td className="px-6 py-4 flex gap-2">
                      <button
                        onClick={() => openShareModal(member)}
                        className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded text-sm"
                      >
                        Share
                      </button>
                      <button
                        onClick={() => toggleAdmin(member.id, member.isAdmin)}
                        className={`px-4 py-2 rounded text-white text-sm ${
                          member.isAdmin
                            ? 'bg-yellow-600 hover:bg-yellow-700'
                            : 'bg-blue-600 hover:bg-blue-700'
                        }`}
                      >
                        {member.isAdmin ? 'Remove Admin' : 'Make Admin'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-6 p-4 bg-blue-50 rounded-lg">
          <p className="text-sm text-gray-600">Total Members: {members.length}</p>
          <p className="text-sm text-gray-600">
            Admins: {members.filter((m) => m.isAdmin).length}
          </p>
        </div>
      </div>

      {showModal && selectedMember && (
        <ShareModal member={selectedMember} onClose={closeModal} />
      )}
    </div>
  );
}

function ShareModal({ member, onClose }) {
  const memberLink = `${
    typeof window !== 'undefined' ? window.location.origin : ''
  }${member.memberLink || ''}`;

  const shareOptions = [
    {
      name: 'Copy Link',
      icon: '📋',
      action: () => {
        navigator.clipboard.writeText(memberLink);
        alert('Link copied to clipboard!');
      },
    },
    {
      name: 'WhatsApp',
      icon: '💬',
      action: () => {
        const text = `Check out this member profile: ${memberLink}`;
        window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
      },
    },
    {
      name: 'SMS',
      icon: '📱',
      action: () => {
        const text = `Check out this member profile: ${memberLink}`;
        window.open(`sms:?body=${encodeURIComponent(text)}`);
      },
    },
    {
      name: 'Messenger',
      icon: '👥',
      action: () => {
        window.open(
          `https://www.facebook.com/dialog/send?link=${encodeURIComponent(
            memberLink
          )}&app_id=YOUR_APP_ID&redirect_uri=https://example.com`,
          '_blank'
        );
      },
    },
    {
      name: 'Snapchat',
      icon: '👻',
      action: () => {
        alert('Share this link on Snapchat: ' + memberLink);
      },
    },
  ];

  const downloadQRCode = () => {
    const qrCanvas = document.querySelector('canvas');
    if (!qrCanvas) return;
    const link = document.createElement('a');
    link.href = qrCanvas.toDataURL();
    link.download = `${member.name}-qr-code.png`;
    link.click();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-2xl max-w-md w-full mx-4">
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-6 flex justify-between items-center">
          <h2 className="text-2xl font-bold">Share Member Profile</h2>
          <button
            onClick={onClose}
            className="text-2xl hover:bg-white hover:bg-opacity-20 w-8 h-8 flex items-center justify-center rounded"
          >
            ×
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="bg-gray-50 p-4 rounded-lg">
            <p className="text-sm text-gray-600 mb-2">Member:</p>
            <p className="font-bold text-lg">{member.name}</p>
            <p className="text-sm text-gray-500">{member.email}</p>
          </div>

          <div>
            <p className="text-sm text-gray-600 mb-2 font-semibold">Profile Link:</p>
            <div className="bg-gray-100 p-3 rounded break-all text-sm font-mono">
              {memberLink}
            </div>
          </div>

          <div className="flex flex-col items-center">
            <p className="text-sm text-gray-600 mb-3 font-semibold">QR Code</p>
            <div className="bg-white p-4 border-2 border-gray-200 rounded-lg">
              <QRCodeCanvas value={memberLink} size={150} level="H" includeMargin />
            </div>
            <button
              onClick={downloadQRCode}
              className="mt-3 text-blue-600 hover:underline text-sm"
            >
              Download QR Code
            </button>
          </div>

          <div>
            <p className="text-sm text-gray-600 mb-3 font-semibold">Share Via:</p>
            <div className="grid grid-cols-3 gap-3">
              {shareOptions.map((option, idx) => (
                <button
                  key={idx}
                  onClick={option.action}
                  className="flex flex-col items-center justify-center p-4 bg-gray-100 hover:bg-gray-200 rounded-lg transition"
                >
                  <span className="text-3xl mb-1">{option.icon}</span>
                  <span className="text-xs text-center font-medium text-gray-700">
                    {option.name}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-full bg-gray-300 hover:bg-gray-400 text-gray-800 font-semibold py-2 rounded-lg transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
