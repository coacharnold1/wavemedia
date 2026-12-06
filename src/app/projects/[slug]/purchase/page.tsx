'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams } from 'next/navigation';

interface CartItem {
  photoId: string;
  photoUrl: string;
  title?: string;
  price: number;
  quantity: number;
}

const PRICING = {
  single: 500, // $5 in cents
  package5: 2000, // $20 in cents
  package10: 3500, // $35 in cents
};

export default function ProjectPurchasePage() {
  const params = useParams();
  const slug = params.slug as string;

  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedPackage, setSelectedPackage] = useState<'single' | 'package5' | 'package10'>('single');
  const [selectedPhotos, setSelectedPhotos] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  // Photos will be passed from the gallery page via session storage or props
  const [photos] = useState<any[]>([]);
  const [pageLoading] = useState(false);
  // Page loading placeholder for future implementation
  const [error] = useState('');

  // Load photos when component mounts
  // Note: In a full implementation, you'd verify password first or get photos from props
  // For now, this is a placeholder - photos should be passed from the gallery page

  const handlePhotoSelect = (photoId: string) => {
    const newSelected = new Set(selectedPhotos);
    if (newSelected.has(photoId)) {
      newSelected.delete(photoId);
    } else {
      const maxPhotos = selectedPackage === 'single' ? 1 : selectedPackage === 'package5' ? 5 : 10;
      if (newSelected.size < maxPhotos) {
        newSelected.add(photoId);
      }
    }
    setSelectedPhotos(newSelected);
  };

  const handleAddToCart = () => {
    if (selectedPhotos.size === 0) {
      alert('Please select at least one photo');
      return;
    }

    const price = PRICING[selectedPackage];
    const selectedPhotoItems = photos.filter((photo) => selectedPhotos.has(photo.id));
    const packageLabel =
      selectedPackage === 'single'
        ? 'Single Photo'
        : selectedPackage === 'package5'
          ? '5 Photo Package'
          : '10 Photo Package';

    const cartItemId = `${selectedPackage}-${Date.now()}`;

    cart.push({
      photoId: cartItemId,
      photoUrl: selectedPhotoItems[0]?.photo_url || '',
      title: `${packageLabel} (${selectedPhotoItems.length} photos)`,
      price: price,
      quantity: 1,
    });

    setCart([...cart]);
    setSelectedPhotos(new Set());
    alert('Added to cart!');
  };

  const handleRemoveFromCart = (photoId: string) => {
    setCart(cart.filter((item) => item.photoId !== photoId));
  };

  const handleCheckout = async () => {
    if (cart.length === 0) {
      alert('Your cart is empty');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          items: cart.map((item) => ({
            photoSlug: item.photoId,
            photoTitle: item.title,
            quantity: item.quantity,
            price: item.price,
          })),
          customerEmail: '',
          projectSlug: slug,
        }),
      });

      const data = await response.json();

      if (data.sessionId) {
        window.location.href = `https://checkout.stripe.com/pay/${data.sessionId}`;
      } else {
        alert('Error: ' + (data.error || 'Failed to create checkout session'));
      }
    } catch (error) {
      console.error('Checkout error:', error);
      alert('Failed to proceed to checkout');
    } finally {
      setLoading(false);
    }
  };

  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const maxSelectablePhotos = selectedPackage === 'single' ? 1 : selectedPackage === 'package5' ? 5 : 10;

  return (
    <main className="min-h-screen bg-wave-black text-white py-16">
      <div className="max-w-6xl mx-auto px-4">
        <Link href={`/projects/${slug}`} className="text-wave-gold hover:text-wave-gold-light text-sm mb-6 inline-block">
          ← Back to Gallery
        </Link>

        <h1 className="text-4xl font-bold mb-4 text-wave-gold">Download Your Photos</h1>
        <p className="text-gray-300 mb-12">Select photos and choose your package</p>

        {error && (
          <div className="mb-8 p-4 bg-red-500/20 border border-red-500 rounded-lg text-red-200">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left: Photo Browser */}
          <div className="lg:col-span-2">
            {selectedPhotos.size > 0 && (
              <div className="mb-6 p-4 bg-wave-gold/20 border-2 border-wave-gold rounded-lg sticky top-24">
                <div className="flex justify-between items-center">
                  <span className="font-semibold">
                    {selectedPhotos.size} photo{selectedPhotos.size !== 1 ? 's' : ''} selected
                  </span>
                  <button
                    onClick={handleAddToCart}
                    className="bg-wave-gold text-wave-black px-6 py-2 rounded-lg font-bold hover:bg-yellow-500 transition"
                  >
                    Add to Cart
                  </button>
                </div>
              </div>
            )}

            <div className="mb-8">
              <h2 className="text-2xl font-bold mb-4">Select Package</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  { key: 'single' as const, label: 'Single Photo', price: '$5' },
                  { key: 'package5' as const, label: '5 Photos', price: '$20' },
                  { key: 'package10' as const, label: '10 Photos', price: '$35' },
                ].map((option) => (
                  <button
                    key={option.key}
                    onClick={() => {
                      setSelectedPackage(option.key);
                      setSelectedPhotos(new Set());
                    }}
                    className={`p-4 border-2 rounded-lg transition ${
                      selectedPackage === option.key ? 'border-wave-gold bg-wave-gold/10' : 'border-gray-600 hover:border-wave-gold'
                    }`}
                  >
                    <div className="font-bold">{option.label}</div>
                    <div className="text-wave-gold">{option.price}</div>
                  </button>
                ))}
              </div>
            </div>

            {pageLoading ? (
              <div className="text-center text-gray-400 py-16">
                <p>Loading photos...</p>
              </div>
            ) : photos.length === 0 ? (
              <div className="text-center text-gray-400 py-16">
                <p className="text-lg">No photos available yet</p>
              </div>
            ) : (
              <div>
                <h2 className="text-2xl font-bold mb-4">
                  Choose Photos ({selectedPhotos.size}/{maxSelectablePhotos})
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {photos.map((photo) => (
                    <div
                      key={photo.id}
                      onClick={() => handlePhotoSelect(photo.id)}
                      className={`cursor-pointer relative overflow-hidden rounded-lg transition transform hover:scale-105 ${
                        selectedPhotos.has(photo.id) ? 'ring-4 ring-wave-gold' : ''
                      }`}
                    >
                      <Image
                        src={photo.photo_url}
                        alt={photo.title || 'Photo'}
                        width={400}
                        height={300}
                        className="w-full h-64 object-cover"
                      />
                      <div className="absolute inset-0 bg-black/40 hover:bg-black/20 transition" />
                      {photo.title && (
                        <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black to-transparent">
                          <div className="font-semibold">{photo.title}</div>
                        </div>
                      )}
                      {selectedPhotos.has(photo.id) && (
                        <div className="absolute top-4 right-4 bg-wave-gold text-wave-black rounded-full w-8 h-8 flex items-center justify-center font-bold">
                          ✓
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <button
                  onClick={handleAddToCart}
                  disabled={selectedPhotos.size === 0}
                  className="mt-8 w-full bg-wave-gold text-wave-black px-6 py-3 rounded-lg font-bold hover:bg-yellow-500 disabled:bg-gray-600 disabled:cursor-not-allowed transition"
                >
                  Add to Cart
                </button>
              </div>
            )}
          </div>

          {/* Right: Cart Summary */}
          <div className="bg-wave-gold/10 border border-wave-gold rounded-lg p-6 h-fit sticky top-24">
            <h2 className="text-2xl font-bold mb-6 text-wave-gold">Cart Summary</h2>

            {cart.length === 0 ? (
              <p className="text-gray-400">Your cart is empty</p>
            ) : (
              <>
                <div className="space-y-4 mb-6 max-h-96 overflow-y-auto">
                  {cart.map((item) => (
                    <div key={item.photoId} className="flex justify-between items-start border-b border-gray-600 pb-4">
                      <div className="flex-1">
                        <div className="font-semibold text-sm">{item.title}</div>
                        <div className="text-wave-gold text-sm">${(item.price / 100).toFixed(2)}</div>
                        <div className="text-gray-400 text-xs mt-1">Qty: {item.quantity}</div>
                      </div>
                      <button onClick={() => handleRemoveFromCart(item.photoId)} className="text-red-400 hover:text-red-600 ml-4">
                        ✕
                      </button>
                    </div>
                  ))}
                </div>

                <div className="border-t border-wave-gold pt-4 mb-6">
                  <div className="flex justify-between mb-2">
                    <span>Subtotal:</span>
                    <span>${(cartTotal / 100).toFixed(2)}</span>
                  </div>
                  <div className="text-2xl font-bold text-wave-gold">Total: ${(cartTotal / 100).toFixed(2)}</div>
                </div>

                <button
                  onClick={handleCheckout}
                  disabled={loading}
                  className="w-full bg-wave-gold text-wave-black px-6 py-3 rounded-lg font-bold hover:bg-yellow-500 disabled:bg-gray-600 disabled:cursor-not-allowed transition"
                >
                  {loading ? 'Processing...' : 'Proceed to Checkout'}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
