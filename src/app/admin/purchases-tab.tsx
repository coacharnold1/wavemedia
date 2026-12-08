'use client';

import { useState, useEffect } from 'react';

interface Purchase {
  id: string;
  stripe_session_id: string;
  customer_email: string;
  total_amount_cents: number;
  status: string;
  purchased_at: string;
  photo_count: number;
}

interface PurchasesTabProps {
  adminPassword: string;
}

export default function PurchasesTab({ adminPassword }: PurchasesTabProps) {
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [filterStatus, setFilterStatus] = useState<'all' | 'completed' | 'refunded'>('all');
  const [searchEmail, setSearchEmail] = useState('');

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 4000);
  };

  useEffect(() => {
    loadPurchases();
  }, []);

  const loadPurchases = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/admin/purchases', {
        headers: {
          'Authorization': `Bearer ${adminPassword}`,
        },
      });

      const data = await response.json();

      if (data.success && Array.isArray(data.purchases)) {
        setPurchases(data.purchases);
      } else {
        showMessage('error', '❌ Failed to load purchases');
      }
    } catch (error) {
      showMessage('error', '❌ Error loading purchases');
    } finally {
      setLoading(false);
    }
  };

  // Filter purchases
  const filteredPurchases = purchases.filter((p) => {
    const statusMatch = filterStatus === 'all' || p.status === filterStatus;
    const emailMatch = p.customer_email.toLowerCase().includes(searchEmail.toLowerCase());
    return statusMatch && emailMatch;
  });

  const totalRevenue = filteredPurchases.reduce((sum, p) => sum + p.total_amount_cents, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-wave-gold">💳 Purchase History</h2>
        <button
          onClick={loadPurchases}
          disabled={loading}
          className="bg-wave-gold text-wave-black px-4 py-2 rounded-lg font-bold hover:bg-yellow-500 disabled:bg-gray-600 transition"
        >
          🔄 Refresh
        </button>
      </div>

      {/* Message */}
      {message && (
        <div
          className={`p-4 rounded-lg ${
            message.type === 'success'
              ? 'bg-green-500/20 text-green-200 border border-green-500'
              : 'bg-red-500/20 text-red-200 border border-red-500'
          }`}
        >
          {message.text}
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-wave-gold/10 border border-wave-gold rounded-lg p-4">
          <p className="text-sm text-gray-400 mb-1">Total Purchases</p>
          <p className="text-3xl font-bold text-wave-gold">{filteredPurchases.length}</p>
        </div>
        <div className="bg-wave-gold/10 border border-wave-gold rounded-lg p-4">
          <p className="text-sm text-gray-400 mb-1">Revenue</p>
          <p className="text-3xl font-bold text-wave-gold">${(totalRevenue / 100).toFixed(2)}</p>
        </div>
        <div className="bg-blue-500/10 border border-blue-500 rounded-lg p-4">
          <p className="text-sm text-gray-400 mb-1">Avg Order Value</p>
          <p className="text-3xl font-bold text-blue-300">
            ${filteredPurchases.length > 0 ? ((totalRevenue / filteredPurchases.length) / 100).toFixed(2) : '0.00'}
          </p>
        </div>
        <div className="bg-purple-500/10 border border-purple-500 rounded-lg p-4">
          <p className="text-sm text-gray-400 mb-1">Photos Sold</p>
          <p className="text-3xl font-bold text-purple-300">{filteredPurchases.reduce((sum, p) => sum + p.photo_count, 0)}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-gray-900 border border-gray-700 rounded-lg p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold mb-2 text-gray-300">Search by Email</label>
            <input
              type="text"
              value={searchEmail}
              onChange={(e) => setSearchEmail(e.target.value)}
              placeholder="customer@example.com"
              className="w-full px-3 py-2 bg-wave-black border border-gray-600 rounded-lg text-white focus:border-wave-gold outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-2 text-gray-300">Status</label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as any)}
              className="w-full px-3 py-2 bg-wave-black border border-gray-600 rounded-lg text-white focus:border-wave-gold outline-none"
            >
              <option value="all">All</option>
              <option value="completed">Completed</option>
              <option value="refunded">Refunded</option>
            </select>
          </div>
        </div>
      </div>

      {/* Purchases Table */}
      {loading ? (
        <div className="text-center py-12">
          <p className="text-gray-400">Loading purchases...</p>
        </div>
      ) : filteredPurchases.length === 0 ? (
        <div className="text-center py-12 bg-gray-900 border border-gray-700 rounded-lg">
          <p className="text-gray-400">No purchases yet</p>
        </div>
      ) : (
        <div className="bg-gray-900 border border-gray-700 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-700 bg-gray-800">
                  <th className="px-6 py-3 text-left text-sm font-semibold text-wave-gold">Date</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-wave-gold">Customer Email</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-wave-gold">Photos</th>
                  <th className="px-6 py-3 text-right text-sm font-semibold text-wave-gold">Amount</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-wave-gold">Status</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-wave-gold">Session ID</th>
                </tr>
              </thead>
              <tbody>
                {filteredPurchases.map((purchase) => (
                  <tr key={purchase.id} className="border-b border-gray-700 hover:bg-gray-800 transition">
                    <td className="px-6 py-3 text-sm text-gray-300">
                      {new Date(purchase.purchased_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-3 text-sm text-gray-300 break-all">{purchase.customer_email}</td>
                    <td className="px-6 py-3 text-sm text-gray-300">{purchase.photo_count}</td>
                    <td className="px-6 py-3 text-sm text-wave-gold font-semibold text-right">
                      ${(purchase.total_amount_cents / 100).toFixed(2)}
                    </td>
                    <td className="px-6 py-3 text-sm">
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${
                          purchase.status === 'completed'
                            ? 'bg-green-500/20 text-green-200'
                            : 'bg-orange-500/20 text-orange-200'
                        }`}
                      >
                        {purchase.status.charAt(0).toUpperCase() + purchase.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-xs text-gray-400 font-mono break-all">
                      {purchase.stripe_session_id.slice(0, 15)}...
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Summary */}
      {filteredPurchases.length > 0 && (
        <div className="bg-wave-gold/10 border border-wave-gold rounded-lg p-4">
          <p className="text-sm text-gray-400">
            Showing {filteredPurchases.length} purchase{filteredPurchases.length !== 1 ? 'es' : ''} •{' '}
            <span className="text-wave-gold font-bold">${(totalRevenue / 100).toFixed(2)}</span> total revenue
          </p>
        </div>
      )}
    </div>
  );
}
