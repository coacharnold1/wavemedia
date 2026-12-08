'use client';

/* eslint-disable react-hooks/set-state-in-effect */

import { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { photographyCategories, cinematographyCategories } from '@/lib/portfolio';
import ProjectsTab from './projects-tab';
import PurchasesTab from './purchases-tab';

type PortfolioType = 'video' | 'photo';

interface PortfolioItem {
  slug: string;
  title: string;
  type: PortfolioType;
  category: string;
  year: number;
  client?: string;
  description: string;
  videoUrl?: string;
  image?: string;
  featured?: boolean;
}

export default function AdminClient() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [activeTab, setActiveTab] = useState<'portfolio' | 'projects' | 'purchases'>('portfolio');
  const [items, setItems] = useState<PortfolioItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showNewForm, setShowNewForm] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [filterType, setFilterType] = useState<'all' | 'video' | 'photo'>('all');

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 4000);
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await fetch('/api/auth/verify-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });

      const data = await response.json();

      if (data.valid) {
        setIsAuthenticated(true);
        setAdminPassword(passwordInput);
        setPasswordInput('');
      } else {
        showMessage('error', '❌ Incorrect password');
      }
    } catch (error) {
      showMessage('error', '❌ Error verifying password');
    }
  };

  const loadPortfolio = useCallback(async () => {
    setLoading(true);
    try {
      // Try database first (for Vercel/production)
      let response = await fetch('/api/db/portfolio');
      let data = await response.json();

      // Fallback to file-based endpoint if database not available
      if (!data.success) {
        response = await fetch('/api/admin/portfolio/get');
        data = await response.json();
      }

      if (data.success && Array.isArray(data.items)) {
        setItems(data.items);
      } else {
        showMessage('error', '❌ Failed to load portfolio');
      }
    } catch (error) {
      showMessage('error', '❌ Error loading portfolio');
    } finally {
      setLoading(false);
    }
  }, []);

  // Load portfolio on auth (only once when authenticated)
  useEffect(() => {
    if (isAuthenticated) {
      loadPortfolio();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated]);

  const savePortfolio = async () => {
    setSaving(true);
    try {
      // Try database first (for Vercel/production)
      let response = await fetch('/api/db/portfolio/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items }),
      });

      let data = await response.json();

      // Fallback to file-based endpoint if database not available
      if (!data.success) {
        response = await fetch('/api/admin/portfolio/save', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ items }),
        });
        data = await response.json();
      }

      if (data.success) {
        showMessage('success', `✅ Saved ${data.count} items`);
      } else {
        showMessage('error', `❌ ${data.error}`);
      }
    } catch (error) {
      showMessage('error', '❌ Error saving portfolio');
    } finally {
      setSaving(false);
    }
  };

  const triggerRedeploy = async () => {
    setSaving(true);
    try {
      const response = await fetch('/api/admin/redeploy', {
        method: 'POST',
      });

      const data = await response.json();

      if (data.success) {
        showMessage('success', '✅ Redeploy triggered! Site will update in ~2 minutes');
      } else {
        showMessage('error', `❌ ${data.error}`);
      }
    } catch (error) {
      showMessage('error', '❌ Error triggering redeploy');
    } finally {
      setSaving(false);
    }
  };

  const updateVimeoThumbnails = async () => {
    setSaving(true);
    try {
      const response = await fetch('/api/admin/update-vimeo-thumbnails', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      const data = await response.json();

      if (data.success) {
        if (data.updated === 0) {
          showMessage('success', '✅ All Vimeo videos already have thumbnails!');
        } else {
          showMessage('success', `✅ Updated ${data.updated} Vimeo video${data.updated !== 1 ? 's' : ''} with thumbnails`);
          // Reload portfolio to show updated thumbnails
          setTimeout(() => loadPortfolio(), 1000);
        }
      } else {
        showMessage('error', `❌ ${data.error}`);
      }
    } catch (error) {
      showMessage('error', '❌ Error updating Vimeo thumbnails');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploadingFile(true);
    const uploadedItems: PortfolioItem[] = [];
    let successCount = 0;
    let failureCount = 0;

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files.item(i);
        if (!file) {
          failureCount++;
          continue;
        }

        if (!file.type.startsWith('image/')) {
          failureCount++;
          console.error(`Skipped ${file.name}: not an image`);
          continue;
        }

        try {
          // Generate filename with unique prefix
          const filename = `${Date.now()}-${i}-${file.name.replace(/[^a-z0-9.-]/gi, '_')}`;

          // Get signed upload URL from server
          const signedResponse = await fetch('/api/admin/portfolio/signed-url', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ filename }),
          });

          const signedData = await signedResponse.json();
          if (!signedData.success || !signedData.signedUrl) {
            failureCount++;
            console.error(`Failed to get upload URL for ${file.name}`);
            continue;
          }

          // Upload directly to Supabase Storage using signed URL
          const uploadResponse = await fetch(signedData.signedUrl, {
            method: 'PUT',
            headers: {
              'Content-Type': file.type,
            },
            body: file,
          });

          if (!uploadResponse.ok) {
            failureCount++;
            console.error(`Upload failed for ${file.name}:`, uploadResponse.status);
            continue;
          }

          // Add new photo item
          const newItem: PortfolioItem = {
            slug: file.name.replace(/\.[^/.]+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-') + `-${Date.now()}`,
            title: file.name.replace(/\.[^/.]+$/, ''), // Use filename as title
            type: 'photo',
            category: 'Events',
            year: new Date().getFullYear(),
            description: '',
            image: signedData.publicUrl,
          };
          uploadedItems.push(newItem);
          successCount++;
        } catch (error) {
          failureCount++;
          console.error(`Error uploading ${file.name}:`, error);
        }
      }

      if (successCount > 0) {
        setItems([...items, ...uploadedItems]);
        const message = failureCount > 0
          ? `✅ Uploaded ${successCount} photo${successCount !== 1 ? 's' : ''} (${failureCount} failed)`
          : `✅ Uploaded ${successCount} photo${successCount !== 1 ? 's' : ''}`;
        showMessage('success', message);
        setShowNewForm(false);
      } else {
        showMessage('error', `❌ Failed to upload ${failureCount} file${failureCount !== 1 ? 's' : ''}`);
      }
    } catch (error) {
      console.error('Error:', error);
      showMessage('error', '❌ Error during upload');
    } finally {
      setUploadingFile(false);
      // Reset file input
      e.target.value = '';
    }
  };

  const addNewItem = (type: PortfolioType) => {
    const newItem: PortfolioItem = {
      slug: `new-${type}-${Date.now()}`,
      title: `New ${type === 'video' ? 'Video' : 'Photo'}`,
      type,
      category: 'Events',
      year: new Date().getFullYear(),
      description: '',
      ...(type === 'video' ? { videoUrl: '' } : { image: '' }),
    } as PortfolioItem;
    setItems([...items, newItem]);
    setShowNewForm(false);
  };

  // Helper function to extract video ID and generate thumbnail URL for YouTube/Vimeo
  const getVideoThumbnailUrl = (url: string): string | undefined => {
    if (!url) return undefined;
    
    // Extract YouTube video ID from various URL formats
    if (url.includes('youtube.com') || url.includes('youtu.be')) {
      let videoId: string | undefined;
      
      if (url.includes('youtube.com')) {
        const match = url.match(/[?&]v=([^&]+)/);
        videoId = match ? match[1] : undefined;
      } else if (url.includes('youtu.be')) {
        const match = url.match(/youtu\.be\/([^?&]+)/);
        videoId = match ? match[1] : undefined;
      }
      
      return videoId ? `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg` : undefined;
    }
    
    // Extract Vimeo video ID from various URL formats
    if (url.includes('vimeo.com')) {
      let videoId: string | undefined;
      
      // Handle https://vimeo.com/123456789
      if (url.includes('vimeo.com/')) {
        const match = url.match(/vimeo\.com\/(\d+)/);
        videoId = match ? match[1] : undefined;
      }
      // Handle https://player.vimeo.com/video/123456789
      if (url.includes('player.vimeo.com')) {
        const match = url.match(/video\/(\d+)/);
        videoId = match ? match[1] : undefined;
      }
      
      // Vimeo thumbnail URL format
      return videoId ? `https://i.vimeocdn.com/video/${videoId}.jpg` : undefined;
    }
    
    return undefined;
  };

  const updateItem = (index: number, field: keyof PortfolioItem, value: any) => {
    setItems((prev) =>
      prev.map((item, i) => {
        if (i !== index) return item;
        
        const updated: PortfolioItem = { ...item, [field]: value };
        
        // If updating videoUrl, auto-generate thumbnail for YouTube or Vimeo
        if (field === 'videoUrl' && value) {
          const thumbnailUrl = getVideoThumbnailUrl(value);
          if (thumbnailUrl) {
            updated.image = thumbnailUrl;
          }
        }
        
        return updated;
      })
    );
  };

  const deleteItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const duplicateItem = (index: number) => {
    const item = items[index];
    if (!item) return;
    const duplicate: PortfolioItem = {
      slug: `${item.slug}-copy-${Date.now()}`,
      title: `${item.title} (Copy)`,
      type: item.type,
      category: item.category,
      year: item.year,
      description: item.description,
      client: item.client,
      videoUrl: item.videoUrl,
      image: item.image,
      featured: item.featured,
    };
    setItems([...items, duplicate]);
  };

  const filteredItems = items.filter((item) =>
    filterType === 'all' ? true : item.type === filterType
  );

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-wave-black">
        <div className="bg-wave-charcoal rounded-lg shadow-xl p-8 w-full max-w-md border border-wave-dark">
          <h1 className="text-3xl font-bold text-wave-gold mb-6 text-center">Admin Portal</h1>
          <p className="text-wave-gray text-center mb-6">WAVE Media Portfolio Manager</p>

          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-wave-gray mb-2">
                Password
              </label>
              <input
                id="password"
                type="password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                autoComplete="off"
                className="w-full px-4 py-2 bg-wave-dark text-white rounded-lg border border-wave-dark focus:border-wave-gold focus:outline-none"
                placeholder="Enter admin password"
                autoFocus
              />
            </div>
            <button
              type="submit"
              className="w-full bg-wave-gold hover:bg-yellow-500 text-wave-black font-bold py-2 px-4 rounded-lg transition duration-200"
            >
              Login
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-wave-dark">
            <Link href="/" className="text-wave-gold hover:text-yellow-400 text-sm">
              ← Back to Site
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-wave-black p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-start mb-8">
          <div>
            <h1 className="text-4xl font-bold text-wave-gold">📸 Portfolio Manager</h1>
            <p className="text-wave-gray mt-2">Manage videos and photos</p>
          </div>
          <div className="space-y-2 text-right">
            <button
              onClick={() => setIsAuthenticated(false)}
              className="text-wave-gold hover:text-yellow-400 text-sm transition block"
            >
              Sign Out
            </button>
            <Link href="/" className="text-wave-gold hover:text-yellow-400 text-sm transition block">
              ← Back to Site
            </Link>
          </div>
        </div>

        {/* Message Alert */}
        {message && (
          <div
            className={`mb-6 p-4 rounded-lg border ${
              message.type === 'success'
                ? 'bg-green-900 border-green-700 text-green-200'
                : 'bg-red-900 border-red-700 text-red-200'
            }`}
          >
            {message.text}
          </div>
        )}

        {/* Tabs */}
        <div className="mb-6 border-b border-wave-gold flex gap-4">
          <button
            onClick={() => {
              setActiveTab('portfolio');
              setMessage(null);
            }}
            className={`px-6 py-3 font-bold border-b-2 transition ${
              activeTab === 'portfolio'
                ? 'border-wave-gold text-wave-gold'
                : 'border-transparent text-gray-400 hover:text-wave-gold'
            }`}
          >
            📸 Portfolio
          </button>
          <button
            onClick={() => {
              setActiveTab('projects');
              setMessage(null);
            }}
            className={`px-6 py-3 font-bold border-b-2 transition ${
              activeTab === 'projects'
                ? 'border-wave-gold text-wave-gold'
                : 'border-transparent text-gray-400 hover:text-wave-gold'
            }`}
          >
            🎁 Client Projects
          </button>
          <button
            onClick={() => {
              setActiveTab('purchases');
              setMessage(null);
            }}
            className={`px-6 py-3 font-bold border-b-2 transition ${
              activeTab === 'purchases'
                ? 'border-wave-gold text-wave-gold'
                : 'border-transparent text-gray-400 hover:text-wave-gold'
            }`}
          >
            💳 Purchases
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === 'purchases' ? (
          <PurchasesTab adminPassword={adminPassword} />
        ) : activeTab === 'projects' ? (
          <ProjectsTab adminPassword={adminPassword} />
        ) : (
          <div>
            <div className="bg-wave-charcoal rounded-lg p-6 mb-6 border border-wave-dark space-y-6">
          {/* Step 1: Create Content */}
          <div>
            <h3 className="text-sm font-semibold text-wave-gold mb-3 uppercase tracking-wide">Step 1: Create Content</h3>
            <button
              onClick={() => setShowNewForm(!showNewForm)}
              title="Open menu to add videos, photos, or upload image files"
              className="bg-wave-gold hover:bg-yellow-500 text-wave-black font-bold py-2 px-6 rounded-lg transition cursor-help"
            >
              + Add Item
            </button>
          </div>

          {/* New Item Form */}
          {showNewForm && (
            <div className="border border-wave-dark rounded-lg p-4 bg-wave-dark space-y-4">
              <div>
                <p className="text-wave-gold text-sm font-semibold mb-3">📝 Add Empty Item (you fill in details):</p>
                <div className="flex gap-3">
                  <button
                    onClick={() => addNewItem('video')}
                    title="Create empty video entry. You'll paste YouTube/Vimeo URL and thumbnail will auto-generate."
                    className="flex-1 bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 px-4 rounded transition cursor-help"
                  >
                    ▶ New Video
                  </button>
                  <button
                    onClick={() => addNewItem('photo')}
                    title="Create empty photo entry. Add title, category, and details manually."
                    className="flex-1 bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 px-4 rounded transition cursor-help"
                  >
                    📸 New Photo
                  </button>
                </div>
              </div>

              <div className="border-t border-wave-dark pt-4">
                <p className="text-wave-gold text-sm font-semibold mb-3">🖼️ Upload Photo File(s) (auto-added to editor):</p>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleUploadPhoto}
                  disabled={uploadingFile}
                  title="Select one or more image files. You can select multiple at once. All will upload directly and be added to the editor automatically."
                  className="block w-full text-sm text-wave-gray file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-wave-gold file:text-wave-black hover:file:bg-yellow-500 cursor-help"
                />
                <p className="text-xs text-wave-gray mt-2">Accepts JPG, PNG, WebP, GIF. Select 1 or multiple files at once. All auto-upload and add to editor.</p>
              </div>
            </div>
          )}

          {/* Step 2: Edit Content */}
          <div>
            <h3 className="text-sm font-semibold text-wave-gold mb-3 uppercase tracking-wide">Step 2: Edit &amp; Organize</h3>
            <p className="text-xs text-wave-gray mb-3">Edit titles, descriptions, categories below. Mark favorites as &quot;Featured&quot;.</p>
          </div>

          {/* Step 3: Publish Changes */}
          <div>
            <h3 className="text-sm font-semibold text-wave-gold mb-3 uppercase tracking-wide">Step 3: Publish Changes</h3>
            <div className="flex flex-wrap gap-4">
              <button
                onClick={savePortfolio}
                disabled={saving || loading}
                title="Save all edits to the database. Changes appear on site within 1-2 seconds."
                className="bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white font-bold py-2 px-6 rounded-lg transition cursor-help"
              >
                {saving ? '💾 Saving...' : '💾 Save Changes'}
              </button>
              <button
                onClick={triggerRedeploy}
                disabled={saving || loading}
                title="Force Vercel to rebuild the entire site. Usually not needed—use this only if changes don't appear after 30 seconds."
                className="bg-wave-gold hover:bg-yellow-500 disabled:opacity-50 text-wave-black font-bold py-2 px-6 rounded-lg transition cursor-help"
              >
                {saving ? '🚀 Redeploying...' : '🚀 Force Redeploy'}
              </button>
              <button
                onClick={loadPortfolio}
                disabled={loading}
                title="Refresh the editor with latest data from the database. Use if you think something is out of sync."
                className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold py-2 px-6 rounded-lg transition cursor-help"
              >
                {loading ? '🔄 Reloading...' : '🔄 Reload'}
              </button>
            </div>
          </div>

          {/* Stats */}
          <div className="text-sm text-wave-gray pt-2 border-t border-wave-dark">
            <p>Total items: {items.length} • Videos: {items.filter((i) => i.type === 'video').length} • Photos: {items.filter((i) => i.type === 'photo').length} • Featured: {items.filter((i) => i.featured).length}</p>
          </div>

          {/* Maintenance Utilities */}
          <div className="border-t border-wave-dark pt-4">
            <h3 className="text-xs font-semibold text-wave-gray mb-2 uppercase tracking-wide">Maintenance</h3>
            <button
              onClick={updateVimeoThumbnails}
              disabled={saving || loading}
              title="Scan for Vimeo videos without thumbnails and auto-generate them. Use if you added Vimeo videos before thumbnail support was added."
              className="text-sm bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white py-1 px-3 rounded transition cursor-help"
            >
              {saving ? '🎬 Updating...' : '🎬 Fix Vimeo Thumbnails'}
            </button>
          </div>
        </div>

        {/* Filter */}
        {items.length > 0 && (
          <div className="mb-6 flex gap-4">
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value as any)}
              className="bg-wave-charcoal text-white rounded px-4 py-2 border border-wave-dark focus:border-wave-gold outline-none"
            >
              <option value="all">All Items</option>
              <option value="video">Videos Only</option>
              <option value="photo">Photos Only</option>
            </select>
            <span className="text-wave-gray py-2">{filteredItems.length} items</span>
          </div>
        )}

        {/* Items Grid */}
        {filteredItems.length === 0 ? (
          <div className="bg-wave-charcoal rounded-lg p-12 text-center border border-wave-dark">
            <p className="text-wave-gray text-lg">
              {items.length === 0 ? '👉 Click "+ Add Item" to get started' : 'No items in selected filter'}
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {filteredItems.map((item) => {
              const actualIndex = items.indexOf(item);

              return (
                <div
                  key={actualIndex}
                  className="bg-wave-charcoal rounded-lg p-6 border border-wave-dark hover:border-wave-gold transition"
                >
                  <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                    {/* Thumbnail */}
                    <div className="lg:col-span-1">
                      {item.type === 'photo' && item.image ? (
                        <div className="relative aspect-square bg-wave-dark rounded-lg overflow-hidden">
                          <Image
                            src={item.image}
                            alt={item.title}
                            fill
                            className="object-cover"
                            unoptimized
                          />
                        </div>
                      ) : (
                        <div className="aspect-square bg-wave-dark rounded-lg flex items-center justify-center text-wave-gold text-4xl">
                          {item.type === 'video' ? '▶' : '📸'}
                        </div>
                      )}
                    </div>

                    {/* Details */}
                    <div className="lg:col-span-3 space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs text-wave-gold font-semibold mb-1">TYPE</label>
                          <select
                            value={item.type}
                            onChange={(e) => updateItem(actualIndex, 'type', e.target.value as PortfolioType)}
                            title="Choose whether this is a video or photo"
                            className="w-full px-3 py-2 bg-wave-dark text-white rounded border border-wave-dark focus:border-wave-gold outline-none text-sm cursor-help"
                          >
                            <option value="video">Video</option>
                            <option value="photo">Photo</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs text-wave-gold font-semibold mb-1">SLUG</label>
                          <input
                            type="text"
                            value={item.slug}
                            onChange={(e) => updateItem(actualIndex, 'slug', e.target.value)}
                            title="URL-friendly identifier. Use lowercase letters and hyphens only. Example: 'wedding-film' or 'brand-photoshoot'"
                            className="w-full px-3 py-2 bg-wave-dark text-white rounded border border-wave-dark focus:border-wave-gold outline-none text-sm cursor-help"
                            placeholder="unique-slug"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs text-wave-gold font-semibold mb-1">TITLE</label>
                        <input
                          type="text"
                          value={item.title}
                          onChange={(e) => updateItem(actualIndex, 'title', e.target.value)}
                          title="Project name shown to visitors"
                          className="w-full px-3 py-2 bg-wave-dark text-white rounded border border-wave-dark focus:border-wave-gold outline-none text-sm cursor-help"
                          placeholder="Project title"
                        />
                      </div>

                      <div>
                        <label className="block text-xs text-wave-gold font-semibold mb-1">DESCRIPTION</label>
                        <textarea
                          value={item.description}
                          onChange={(e) => updateItem(actualIndex, 'description', e.target.value)}
                          title="Story about the project. Shown when visitors click on it."
                          className="w-full px-3 py-2 bg-wave-dark text-white rounded border border-wave-dark focus:border-wave-gold outline-none text-sm cursor-help"
                          rows={2}
                          placeholder="Describe the project"
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-4">
                        <div>
                          <label className="block text-xs text-wave-gold font-semibold mb-1">YEAR</label>
                          <input
                            type="number"
                            value={item.year}
                            onChange={(e) => updateItem(actualIndex, 'year', parseInt(e.target.value))}
                            title="Year this project was created"
                            className="w-full px-3 py-2 bg-wave-dark text-white rounded border border-wave-dark focus:border-wave-gold outline-none text-sm cursor-help"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-wave-gold font-semibold mb-1">CATEGORY</label>
                          <select
                            value={item.category}
                            onChange={(e) => updateItem(actualIndex, 'category', e.target.value)}
                            title="Category for filtering on the site"
                            className="w-full px-3 py-2 bg-wave-dark text-white rounded border border-wave-dark focus:border-wave-gold outline-none text-sm cursor-help"
                          >
                            {(item.type === 'video' ? cinematographyCategories : photographyCategories).map(
                              (cat) => (
                                <option key={cat} value={cat}>
                                  {cat}
                                </option>
                              )
                            )}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs text-wave-gold font-semibold mb-1">CLIENT</label>
                          <input
                            type="text"
                            value={item.client || ''}
                            onChange={(e) => updateItem(actualIndex, 'client', e.target.value || undefined)}
                            title="Client name (optional). Leave blank if not applicable."
                            className="w-full px-3 py-2 bg-wave-dark text-white rounded border border-wave-dark focus:border-wave-gold outline-none text-sm cursor-help"
                            placeholder="Optional"
                          />
                        </div>
                      </div>

                      {item.type === 'video' ? (
                        <div>
                          <label className="block text-xs text-wave-gold font-semibold mb-1">VIDEO URL</label>
                          <input
                            type="text"
                            value={item.videoUrl || ''}
                            onChange={(e) => updateItem(actualIndex, 'videoUrl', e.target.value)}
                            title="Paste YouTube or Vimeo URL. Thumbnail generates automatically. Examples: https://youtube.com/watch?v=abc123, https://youtu.be/abc123, or https://vimeo.com/123456789"
                            className="w-full px-3 py-2 bg-wave-dark text-white rounded border border-wave-dark focus:border-wave-gold outline-none text-sm cursor-help"
                            placeholder="https://youtube.com/watch?v=... or https://vimeo.com/..."
                          />
                          <p className="text-xs text-wave-gray mt-1">💡 Thumbnail auto-generates for YouTube or Vimeo URLs</p>
                        </div>
                      ) : (
                        <div>
                          <label className="block text-xs text-wave-gold font-semibold mb-1">IMAGE PATH</label>
                          <input
                            type="text"
                            value={item.image || ''}
                            onChange={(e) => updateItem(actualIndex, 'image', e.target.value)}
                            title="URL to the photo. Use /portfolio/name.jpg if uploaded via file, or full URL if from external source."
                            className="w-full px-3 py-2 bg-wave-dark text-white rounded border border-wave-dark focus:border-wave-gold outline-none text-sm cursor-help"
                            placeholder="/portfolio/image.jpg"
                          />
                        </div>
                      )}

                      <div className="flex items-center gap-4 pt-2 border-t border-wave-dark">
                        <label className="flex items-center gap-2 text-wave-gray cursor-pointer" title="Check to show on featured work section and homepage">
                          <input
                            type="checkbox"
                            checked={item.featured || false}
                            onChange={(e) => updateItem(actualIndex, 'featured', e.target.checked)}
                            className="w-4 h-4 cursor-help"
                            title="Check to feature this on the homepage"
                          />
                          <span className="text-sm">Featured</span>
                        </label>

                        <div className="ml-auto space-x-2">
                          <button
                            onClick={() => duplicateItem(actualIndex)}
                            title="Create a copy of this item so you can quickly create similar projects"
                            className="text-sm bg-blue-600 hover:bg-blue-700 text-white py-1 px-3 rounded transition cursor-help"
                          >
                            Duplicate
                          </button>
                          <button
                            onClick={() => deleteItem(actualIndex)}
                            title="Remove this item from the editor. Click Save to confirm deletion."
                            className="text-sm bg-red-600 hover:bg-red-700 text-white py-1 px-3 rounded transition cursor-help"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Final Save Button */}
        {items.length > 0 && (
          <div className="mt-8 sticky bottom-6 flex justify-center">
            <button
              onClick={savePortfolio}
              disabled={saving}
              className="bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white font-bold py-3 px-8 rounded-lg transition text-lg shadow-lg"
            >
              {saving ? '💾 Saving...' : '💾 Save All Changes to portfolio.ts'}
            </button>
          </div>
        )}
          </div>
        )}
      </div>
    </div>
  );
}
