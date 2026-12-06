"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

function SuccessContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id");

  return (
    <div className="min-h-screen bg-wave-black text-white flex items-center justify-center py-16">
      <div className="max-w-md text-center">
        <div className="text-6xl mb-6">✓</div>
        <h1 className="text-4xl font-bold mb-4 text-wave-gold">Payment Successful!</h1>
        <p className="text-gray-300 mb-4">
          Thank you for your purchase. Your photos are ready to download.
        </p>
        <p className="text-gray-400 text-sm mb-8">
          Session ID: <code className="bg-black px-2 py-1 rounded">{sessionId}</code>
        </p>
        <p className="text-gray-400 mb-8">
          A confirmation email has been sent to your inbox with download links.
        </p>
        <Link
          href="/purchase"
          className="inline-block bg-wave-gold text-wave-black px-8 py-3 rounded-lg font-bold hover:bg-yellow-500 transition"
        >
          Back to Purchase
        </Link>
      </div>
    </div>
  );
}

export default function SuccessPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-wave-black text-white flex items-center justify-center">
        <div>Loading...</div>
      </div>
    }>
      <SuccessContent />
    </Suspense>
  );
}

