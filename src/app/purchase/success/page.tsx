'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Suspense } from 'react';

interface PurchasePhoto {
  id: string;
  title?: string;
  storage_path: string;
  photo_url: string;
}

interface Purchase {
  id: string;
  stripe_session_id: string;
  customer_email: string;
  total_amount_cents: number;
  purchased_at: string;
  photos: PurchasePhoto[];
}

function SuccessContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get('session_id');

  const [purchase, setPurchase] = useState<Purchase | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!sessionId) {
      setError('No session ID found');
      setLoading(false);
      return;
    }

    const fetchPurchase = async () => {
      try {
        const response = await fetch(`/api/purchases/${sessionId}`);
        const data = await response.json();

        if (data.success && data.purchase) {
          setPurchase(data.purchase);
        } else {
          setError(data.error || 'Failed to retrieve purchase details');
        }
      } catch (err) {
        console.error('Error fetching purchase:', err);
        setError('Failed to load purchase details');
      } finally {
        setLoading(false);
      }
    };

    // Small delay to allow webhook to process
    const timer = setTimeout(fetchPurchase, 2000);
    return () => clearTimeout(timer);
  }, [sessionId]);

  if (loading) {
    return (
      <main className="min-h-screen bg-wave-black text-white flex items-center justify-center py-16">
        <div className="text-center">
          <div className="mb-4 text-4xl">⏳</div>
          <p className="text-gray-400">Processing your purchase...</p>
        </div>
      </main>
    );
  }

  if (error || !purchase) {
    return (
      <main className="min-h-screen bg-wave-black text-white flex items-center justify-center py-16">
        <div className="max-w-md w-full px-4">
          <div className="bg-red-500/10 border border-red-500 rounded-lg p-8 text-center">
            <div className="mb-4 text-4xl">❌</div>
            <h1 className="text-2xl font-bold mb-4 text-red-400">Purchase Error</h1>
            <p className="text-gray-300 mb-6">{error || 'Could not retrieve purchase details'}</p>
            <Link
              href="/"
              className="inline-block bg-wave-gold text-wave-black px-6 py-2 rounded-lg font-bold hover:bg-yellow-500 transition"
            >
              Return Home
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-wave-black text-white py-16">
      <div className="max-w-2xl mx-auto px-4">
        {/* Success Header */}
        <div className="mb-12 text-center">
          <div className="mb-4 text-6xl">✅</div>
          <h1 className="text-4xl font-bold mb-2 text-wave-gold">Purchase Complete!</h1>
          <p className="text-gray-400">Your photos are ready to download</p>
        </div>

        {/* Purchase Details */}
        <div className="bg-wave-gold/10 border border-wave-gold rounded-lg p-8 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div>
              <h3 className="text-sm font-semibold text-gray-400 mb-1">Email</h3>
              <p className="text-lg text-wave-gold break-all">{purchase.customer_email}</p>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-gray-400 mb-1">Total</h3>
              <p className="text-lg text-wave-gold">${(purchase.total_amount_cents / 100).toFixed(2)}</p>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-gray-400 mb-1">Purchase Date</h3>
              <p className="text-lg text-wave-gold">
                {new Date(purchase.purchased_at).toLocaleDateString()}
              </p>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-gray-400 mb-1">Transaction ID</h3>
              <p className="text-xs text-gray-400 font-mono break-all">{purchase.stripe_session_id.slice(0, 20)}...</p>
            </div>
          </div>
        </div>

        {/* Download Section */}
        <div className="bg-gray-900 border border-gray-700 rounded-lg p-8 mb-8">
          <h2 className="text-2xl font-bold mb-6 text-wave-gold">📥 Download Your Photos</h2>

          {purchase.photos && purchase.photos.length > 0 ? (
            <div className="space-y-3">
              {purchase.photos.map((photo) => (
                <div
                  key={photo.id}
                  className="flex items-center justify-between p-4 bg-wave-black rounded-lg border border-gray-700 hover:border-wave-gold transition group"
                >
                  <div className="flex-1">
                    <h3 className="font-semibold text-wave-gold group-hover:text-yellow-400">
                      {photo.title || 'Photo'}
                    </h3>
                    <p className="text-xs text-gray-400 mt-1 break-all">{photo.storage_path}</p>
                  </div>
                  <a
                    href={`/api/downloads/${photo.id}?sessionId=${purchase.stripe_session_id}`}
                    download
                    className="ml-4 bg-wave-gold text-wave-black px-6 py-2 rounded-lg font-bold hover:bg-yellow-500 transition whitespace-nowrap"
                  >
                    ⬇️ Download
                  </a>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-gray-400">Photos are being processed. Please refresh in a moment.</p>
            </div>
          )}
        </div>

        {/* Info Box */}
        <div className="bg-blue-500/10 border border-blue-500 rounded-lg p-6 mb-8">
          <h3 className="font-bold text-blue-200 mb-2">ℹ️ Download Info</h3>
          <ul className="text-sm text-gray-300 space-y-1">
            <li>✓ Downloads never expire</li>
            <li>✓ Full resolution original photos (no watermark)</li>
            <li>✓ You can download as many times as you need</li>
            <li>✓ Confirmation sent to your email</li>
          </ul>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4">
          <Link
            href="/"
            className="text-center bg-wave-gold text-wave-black px-6 py-3 rounded-lg font-bold hover:bg-yellow-500 transition"
          >
            Back to Home
          </Link>
          <a
            href={`mailto:support@wavemedia.com`}
            className="text-center bg-gray-700 text-white px-6 py-3 rounded-lg font-bold hover:bg-gray-600 transition"
          >
            Contact Support
          </a>
        </div>
      </div>
    </main>
  );
}

export default function PurchaseSuccessPage() {
  return (
    <Suspense fallback={
      <main className="min-h-screen bg-wave-black text-white flex items-center justify-center">
        <div className="text-center">
          <div className="mb-4 text-4xl">⏳</div>
          <p className="text-gray-400">Loading...</p>
        </div>
      </main>
    }>
      <SuccessContent />
    </Suspense>
  );
}

