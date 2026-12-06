"use client";

import { useState } from "react";
import { portfolioItems } from "@/lib/portfolio";
import Image from "next/image";

interface CartItem {
  photoSlug: string;
  photoTitle: string;
  price: number;
  quantity: number;
  photos?: string[]; // Array of actual photo slugs
}

const PRICING = {
  single: 500, // $5 in cents
  package5: 2000, // $20 in cents
  package10: 3500, // $35 in cents
};

export default function PurchasePage() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedPackage, setSelectedPackage] = useState<"single" | "package5" | "package10">("single");
  const [selectedPhotos, setSelectedPhotos] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);

  const photoItems = portfolioItems.filter((item) => item.type === "photo");

  const handlePhotoSelect = (photoSlug: string) => {
    const newSelected = new Set(selectedPhotos);
    if (newSelected.has(photoSlug)) {
      newSelected.delete(photoSlug);
    } else {
      const maxPhotos = selectedPackage === "single" ? 1 : selectedPackage === "package5" ? 5 : 10;
      if (newSelected.size < maxPhotos) {
        newSelected.add(photoSlug);
      }
    }
    setSelectedPhotos(newSelected);
  };

  const handleAddToCart = () => {
    if (selectedPhotos.size === 0) {
      alert("Please select at least one photo");
      return;
    }

    const price = PRICING[selectedPackage];
    const selectedPhotoItems = photoItems.filter((item) => selectedPhotos.has(item.slug));
    const packageLabel = selectedPackage === "single" ? "Single Photo" : selectedPackage === "package5" ? "5 Photo Package" : "10 Photo Package";
    
    // Create a single cart item for this package with all selected photos
    const photoSlugs = selectedPhotoItems.map((p) => p.slug);
    const cartItemId = `${selectedPackage}-${Date.now()}`; // Unique ID for this cart item
    
    cart.push({
      photoSlug: cartItemId, // Use as a unique identifier
      photoTitle: `${packageLabel} (${selectedPhotoItems.length} photos)`,
      price: price,
      quantity: 1,
      photos: photoSlugs, // Store the actual photo slugs
    });

    setCart([...cart]);
    setSelectedPhotos(new Set());
    alert("Added to cart!");
  };

  const handleRemoveFromCart = (photoSlug: string) => {
    setCart(cart.filter((item) => item.photoSlug !== photoSlug));
  };

  const handleCheckout = async () => {
    if (cart.length === 0) {
      alert("Your cart is empty");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          items: cart,
          customerEmail: "",
        }),
      });

      const { sessionId } = await response.json();

      // Redirect to Stripe-hosted checkout
      window.location.href = `https://checkout.stripe.com/pay/${sessionId}`;
    } catch (error) {
      console.error("Checkout error:", error);
      alert("Failed to proceed to checkout");
    } finally {
      setLoading(false);
    }
  };

  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const maxSelectablePhotos = selectedPackage === "single" ? 1 : selectedPackage === "package5" ? 5 : 10;

  return (
    <div className="min-h-screen bg-wave-black text-white py-16">
      <div className="max-w-6xl mx-auto px-4">
        <h1 className="text-4xl font-bold mb-4 text-wave-gold">Download Your Photos</h1>
        <p className="text-gray-300 mb-12">Select photos and choose your package</p>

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
                  { key: "single" as const, label: "Single Photo", price: "$5" },
                  { key: "package5" as const, label: "5 Photos", price: "$20" },
                  { key: "package10" as const, label: "10 Photos", price: "$35" },
                ].map((option) => (
                  <button
                    key={option.key}
                    onClick={() => {
                      setSelectedPackage(option.key);
                      setSelectedPhotos(new Set());
                    }}
                    className={`p-4 border-2 rounded-lg transition ${
                      selectedPackage === option.key
                        ? "border-wave-gold bg-wave-gold/10"
                        : "border-gray-600 hover:border-wave-gold"
                    }`}
                  >
                    <div className="font-bold">{option.label}</div>
                    <div className="text-wave-gold">{option.price}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h2 className="text-2xl font-bold mb-4">
                Choose Photos ({selectedPhotos.size}/{maxSelectablePhotos})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {photoItems.map((photo) => (
                  <div
                    key={photo.slug}
                    onClick={() => handlePhotoSelect(photo.slug)}
                    className={`cursor-pointer relative overflow-hidden rounded-lg transition transform hover:scale-105 ${
                      selectedPhotos.has(photo.slug) ? "ring-4 ring-wave-gold" : ""
                    }`}
                  >
                    {photo.image && (
                      <Image
                        src={photo.image}
                        alt={photo.title}
                        width={400}
                        height={300}
                        className="w-full h-64 object-cover"
                      />
                    )}
                    <div className="absolute inset-0 bg-black/40 hover:bg-black/20 transition" />
                    <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black to-transparent">
                      <div className="font-semibold">{photo.title}</div>
                    </div>
                    {selectedPhotos.has(photo.slug) && (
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
                    <div key={item.photoSlug} className="flex justify-between items-start border-b border-gray-600 pb-4">
                      <div className="flex-1">
                        <div className="font-semibold text-sm">{item.photoTitle}</div>
                        <div className="text-wave-gold text-sm">${(item.price / 100).toFixed(2)}</div>
                        <div className="text-gray-400 text-xs mt-1">Qty: {item.quantity}</div>
                      </div>
                      <button
                        onClick={() => handleRemoveFromCart(item.photoSlug)}
                        className="text-red-400 hover:text-red-600 ml-4"
                      >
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
                  <div className="text-2xl font-bold text-wave-gold">
                    Total: ${(cartTotal / 100).toFixed(2)}
                  </div>
                </div>

                <button
                  onClick={handleCheckout}
                  disabled={loading}
                  className="w-full bg-wave-gold text-wave-black px-6 py-3 rounded-lg font-bold hover:bg-yellow-500 disabled:bg-gray-600 disabled:cursor-not-allowed transition"
                >
                  {loading ? "Processing..." : "Proceed to Checkout"}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
