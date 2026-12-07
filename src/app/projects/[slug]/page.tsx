'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams } from 'next/navigation';

interface ProjectPhoto {
  id: string;
  photo_url: string;
  watermarked_url?: string;
  title?: string;
  description?: string;
}

interface ProjectInfo {
  id: string;
  slug: string;
  project_name: string;
  client_name?: string;
  event_date?: string;
  description?: string;
}

export default function ProjectGalleryPage() {
  const params = useParams();
  const slug = params.slug as string;

  const [passwordInput, setPasswordInput] = useState('');
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [photos, setPhotos] = useState<ProjectPhoto[]>([]);
  const [project, setProject] = useState<ProjectInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedPhoto, setSelectedPhoto] = useState<ProjectPhoto | null>(null);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/projects/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, password: passwordInput }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Invalid password');
        return;
      }

      setProject(data.project);
      setPhotos(data.photos);
      setIsUnlocked(true);
      setPasswordInput('');
      
      // Store photos in session storage for purchase page
      sessionStorage.setItem(`project-photos-${slug}`, JSON.stringify(data.photos));
      sessionStorage.setItem(`project-password-${slug}`, passwordInput);
    } catch (err) {
      setError('Failed to unlock gallery');
    } finally {
      setLoading(false);
    }
  };

  if (!isUnlocked) {
    return (
      <main className="min-h-screen bg-wave-black text-white flex items-center justify-center py-16">
        <div className="max-w-md w-full px-4">
          <div className="bg-wave-gold/10 border border-wave-gold rounded-lg p-8">
            <h1 className="text-3xl font-bold mb-2 text-wave-gold">Client Gallery</h1>
            <p className="text-gray-400 mb-6">Enter the gallery password to view photos</p>

            <form onSubmit={handleUnlock} className="space-y-4">
              <div>
                <input
                  type="password"
                  placeholder="Enter password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  autoComplete="off"
                  className="w-full px-4 py-2 bg-wave-black border border-gray-600 rounded-lg text-white focus:border-wave-gold outline-none transition"
                  disabled={loading}
                />
              </div>

              {error && (
                <div className="p-3 bg-red-500/20 border border-red-500 rounded-lg text-red-200 text-sm">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading || !passwordInput}
                className="w-full bg-wave-gold text-wave-black px-6 py-2 rounded-lg font-bold hover:bg-yellow-500 disabled:bg-gray-600 disabled:cursor-not-allowed transition"
              >
                {loading ? 'Unlocking...' : 'Unlock Gallery'}
              </button>
            </form>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-wave-black pt-20">
      <section className="py-16">
        <div className="container-wave max-w-6xl">
          <Link href="/" className="text-wave-gold hover:text-wave-gold-light text-sm">
            ← Back to Home
          </Link>

          <h1 className="text-4xl md:text-5xl font-bold mt-4 mb-2 text-wave-gold">
            {project?.project_name}
          </h1>

          {project?.client_name && (
            <p className="text-wave-gray mb-2">Client: {project.client_name}</p>
          )}

          {project?.event_date && (
            <p className="text-wave-gray mb-6">Event Date: {new Date(project.event_date).toLocaleDateString()}</p>
          )}

          {project?.description && (
            <p className="text-wave-gray text-lg leading-relaxed mb-10">{project.description}</p>
          )}

          {photos.length === 0 ? (
            <div className="text-center text-gray-400 py-16">
              <p className="text-lg">No photos available yet</p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
                {photos.map((photo) => (
                  <div
                    key={photo.id}
                    onClick={() => setSelectedPhoto(photo)}
                    className="cursor-pointer relative overflow-hidden rounded-lg group"
                  >
                    <Image
                      src={photo.watermarked_url || photo.photo_url}
                      alt={photo.title || 'Photo'}
                      width={400}
                      height={300}
                      className="w-full h-64 object-cover group-hover:scale-110 transition duration-300"
                    />
                    <div className="absolute inset-0 bg-black/40 group-hover:bg-black/20 transition" />
                    {photo.title && (
                      <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black to-transparent">
                        <div className="font-semibold text-sm">{photo.title}</div>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="text-center bg-wave-gold/10 border border-wave-gold rounded-lg p-8">
                <h2 className="text-2xl font-bold mb-4 text-wave-gold">Ready to Download?</h2>
                <p className="text-gray-300 mb-6">
                  Purchase your photos and start downloading them right away
                </p>
                <Link
                  href={`/projects/${slug}/purchase`}
                  className="inline-block bg-wave-gold text-wave-black px-8 py-3 rounded-lg font-bold hover:bg-yellow-500 transition"
                >
                  Download Photos
                </Link>
              </div>
            </>
          )}
        </div>
      </section>

      {/* Light box modal */}
      {selectedPhoto && (
        <div
          className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4"
          onClick={() => setSelectedPhoto(null)}
        >
          <div className="relative max-w-4xl w-full" onClick={(e) => e.stopPropagation()}>
            <Image
              src={selectedPhoto.watermarked_url || selectedPhoto.photo_url}
              alt={selectedPhoto.title || 'Photo'}
              width={1200}
              height={800}
              className="w-full h-auto rounded-lg"
            />
            <button
              onClick={() => setSelectedPhoto(null)}
              className="absolute top-4 right-4 bg-wave-gold text-wave-black rounded-full w-10 h-10 flex items-center justify-center font-bold hover:bg-yellow-500 transition"
            >
              ✕
            </button>
            {selectedPhoto.title && (
              <div className="text-white mt-4 text-center">
                <p className="font-semibold">{selectedPhoto.title}</p>
                {selectedPhoto.description && <p className="text-gray-400 text-sm">{selectedPhoto.description}</p>}
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
