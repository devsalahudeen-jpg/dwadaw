'use client';

import { useAuth } from '../lib/authContext';
import { useRouter } from 'next/navigation';
import { signOut } from 'firebase/auth';
import { getAuth_, getDb } from '../lib/firebase';
import { useState, useEffect } from 'react';
import { doc, getDoc, onSnapshot, collection, query, where } from 'firebase/firestore';
import { QRCodeCanvas } from 'qrcode.react';

// ----------------------
// Notification Modal
// ----------------------
function NotificationModal({ notification, onClose }) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-2xl p-8 max-w-md w-full mx-4 animate-bounce">
        <div className="text-center">
          <div className="text-6xl mb-4">🎉</div>
          <h2 className="text-2xl font-bold mb-4">New Referral!</h2>
          
          <div className="bg-green-50 border-2 border-green-200 rounded-lg p-4 mb-4">
            <p className="text-sm text-gray-600 mb-1">Someone signed up using your link:</p>
            <p className="text-lg font-bold text-gray-800">{notification.newUserName}</p>
            <p className="text-sm text-gray-600">{notification.newUserEmail}</p>
          </div>

          <div className="bg-purple-50 border-2 border-purple-200 rounded-lg p-4 mb-6">
            <p className="text-sm text-gray-600 mb-1">Link Used:</p>
            <p className="font-bold text-purple-600">{notification.referralCodeName}</p>
          </div>

          <div className="bg-yellow-50 border-2 border-yellow-300 rounded-lg p-4 mb-6">
            <p className="text-lg font-bold text-yellow-700">💰 You will earn 10%</p>
            <p className="text-sm text-gray-600">on all purchases made by this user</p>
          </div>

          <button
            onClick={onClose}
            className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white px-4 py-3 rounded-lg font-bold"
          >
            Awesome! 🚀
          </button>
        </div>
      </div>
    </div>
  );
}

// ----------------------
// QR Code Modal Component
// ----------------------
function QRCodeModal({ link, onClose }) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-2xl p-8 max-w-sm w-full mx-4">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold">{link.name}</h2>
          <button onClick={onClose} className="text-2xl hover:text-gray-500">×</button>
        </div>

        <div className="flex flex-col items-center space-y-4">
          <div className="bg-white p-4 border-2 border-gray-200 rounded-lg">
            <QRCodeCanvas value={link.fullLink} size={200} level="H" includeMargin />
          </div>

          <div className="w-full bg-gray-100 p-3 rounded text-center">
            <p className="text-sm text-gray-600 mb-1">Referral Code:</p>
            <code className="font-bold text-lg">{link.referralCode}</code>
          </div>

          <button
            onClick={() => {
              const qrCanvas = document.querySelector('canvas');
              const linkElem = document.createElement('a');
              linkElem.href = qrCanvas.toDataURL();
              linkElem.download = `${link.name}-qr-code.png`;
              linkElem.click();
            }}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded font-semibold"
          >
            Download QR Code
          </button>

          <button
            onClick={onClose}
            className="w-full bg-gray-300 hover:bg-gray-400 text-gray-800 px-4 py-2 rounded font-semibold"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

// ----------------------
// MemberArea Component
// ----------------------
export default function MemberArea() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [memberData, setMemberData] = useState(null);
  const [dataLoading, setDataLoading] = useState(true);
  const [referralLink, setReferralLink] = useState(null);
  const [showQRModal, setShowQRModal] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showNotification, setShowNotification] = useState(false);
  const [currentNotification, setCurrentNotification] = useState(null);

  useEffect(() => {
    if (user?.uid) {
      fetchMemberData();
      setupNotificationListener();
    }
  }, [user?.uid]);

  const setupNotificationListener = () => {
    if (!user?.uid) return;

    const db = getDb();
    if (!db) return;

    const notificationsRef = collection(db, 'notifications');
    const q = query(notificationsRef, where('referrerUid', '==', user.uid));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      snapshot.docChanges().forEach((change) => {
        if (change.type === 'added') {
          const notif = change.doc.data();
          if (!notif.read) {
            setCurrentNotification(notif);
            setShowNotification(true);
          }
        }
      });
    });

    return unsubscribe;
  };

  const fetchMemberData = async () => {
    try {
      const db = getDb();
      
      if (!db) {
        setDataLoading(false);
        return;
      }

      const userDoc = await getDoc(doc(db, 'users', user.uid));
      if (userDoc.exists()) {
        const data = userDoc.data();
        setMemberData(data);
        
        // Get the first (and only) referral link
        if (data.referralLinks && data.referralLinks.length > 0) {
          setReferralLink(data.referralLinks[0]);
        }
      }
      setDataLoading(false);
    } catch (error) {
      console.error('Error fetching member data:', error);
      setDataLoading(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const shareViaWhatsApp = () => {
    if (!referralLink) return;
    const text = `Check out this exclusive offer: ${referralLink.fullLink}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  const handleLogout = async () => {
    const auth = getAuth_();
    if (auth) {
      await signOut(auth);
    }
    document.cookie = 'authToken=; path=/; max-age=0';
    router.push('/auth/signin');
  };

  if (loading || dataLoading) {
    return <div className="flex justify-center items-center h-screen">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Navigation */}
      <nav className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Member Dashboard</h1>
            <p className="text-sm text-gray-600">Welcome, {user?.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 font-semibold"
          >
            Logout
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 py-8">
        {referralLink && (
          <>
            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
              
              <div className="bg-white rounded-lg shadow p-6">
                <p className="text-gray-600 text-sm font-semibold mb-2">Total Referrals</p>
                <p className="text-4xl font-bold text-green-600">
                  {(referralLink.referredUsers || []).length}
                </p>
              </div>
              <div className="bg-white rounded-lg shadow p-6">
                <p className="text-gray-600 text-sm font-semibold mb-2">Commission Earned (10%)</p>
                <p className="text-4xl font-bold text-purple-600">
                  ${(referralLink.commissions || 0).toFixed(2)}
                </p>
              </div>
            </div>

            {/* Referral Link Card */}
            <div className="bg-white rounded-lg shadow-lg overflow-hidden mb-8">
              <div className="px-6 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white">
                <h2 className="text-2xl font-bold">Your Referral Link</h2>
                <p className="text-sm text-blue-100">Share this link and earn 10% commission on every purchase</p>
              </div>

              <div className="p-8">
                <div className="space-y-6">
                  {/* Link Display */}
                  <div className="bg-gray-50 border-2 border-gray-200 rounded-lg p-4">
                    <p className="text-sm text-gray-600 mb-2 font-semibold">Full Link:</p>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={referralLink.fullLink}
                        readOnly
                        className="flex-1 px-3 py-2 bg-white border rounded text-sm font-mono"
                      />
                      <button
                        onClick={() => copyToClipboard(referralLink.fullLink)}
                        className={`px-4 py-2 rounded font-semibold transition-all ${
                          copied
                            ? 'bg-green-600 hover:bg-green-700 text-white'
                            : 'bg-blue-600 hover:bg-blue-700 text-white'
                        }`}
                      >
                        {copied ? '✓ Copied' : 'Copy'}
                      </button>
                    </div>
                  </div>

                  {/* Referral Code */}
                  <div className="bg-purple-50 border-2 border-purple-200 rounded-lg p-4 text-center">
                    <p className="text-sm text-gray-600 mb-1 font-semibold">Referral Code:</p>
                    <code className="text-2xl font-bold text-purple-600">{referralLink.referralCode}</code>
                  </div>

                  {/* Action Buttons */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <button
                      onClick={() => setShowQRModal(true)}
                      className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-3 rounded font-semibold"
                    >
                      📱 QR Code
                    </button>
                    <button
                      onClick={shareViaWhatsApp}
                      className="bg-green-600 hover:bg-green-700 text-white px-4 py-3 rounded font-semibold"
                    >
                      💬 Share on WhatsApp
                    </button>
                    <button
                      onClick={() => copyToClipboard(referralLink.fullLink)}
                      className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-3 rounded font-semibold"
                    >
                      {copied ? '✓ Copied' : '📋 Copy Link'}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Referred Users */}
            {referralLink.referredUsers && referralLink.referredUsers.length > 0 && (
              <div className="bg-white rounded-lg shadow-lg overflow-hidden">
                <div className="px-6 py-4 bg-gradient-to-r from-green-600 to-emerald-600 text-white">
                  <h2 className="text-xl font-bold">Users You Referred ({referralLink.referredUsers.length})</h2>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-100">
                      <tr>
                        <th className="px-6 py-3 text-left text-sm font-semibold">Name</th>
                        <th className="px-6 py-3 text-left text-sm font-semibold">Email</th>
                        <th className="px-6 py-3 text-left text-sm font-semibold">Status</th>
                        <th className="px-6 py-3 text-left text-sm font-semibold">Signup Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {referralLink.referredUsers.map((user, idx) => (
                        <tr key={idx} className="border-b hover:bg-gray-50">
                          <td className="px-6 py-4 font-semibold">{user.name}</td>
                          <td className="px-6 py-4">{user.email}</td>
                          <td className="px-6 py-4">
                            <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-semibold">
                              {user.status}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            {new Date(user.signupDate.toDate?.() || user.signupDate).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Modals */}
      {showQRModal && referralLink && (
        <QRCodeModal link={referralLink} onClose={() => setShowQRModal(false)} />
      )}

      {showNotification && currentNotification && (
        <NotificationModal
          notification={currentNotification}
          onClose={() => setShowNotification(false)}
        />
      )}
    </div>
  );
}