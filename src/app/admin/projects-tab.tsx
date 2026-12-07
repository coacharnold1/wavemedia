'use client';

import { useState, useEffect } from 'react';

interface ClientProject {
  id: string;
  slug: string;
  project_name: string;
  client_name?: string;
  event_date?: string;
  description?: string;
  created_at: string;
  is_active: boolean;
  photo_count?: number;
}

interface ProjectPhoto {
  id: string;
  project_id: string;
  photo_url: string;
  storage_path: string;
  watermarked_path?: string;
  title?: string;
  description?: string;
  display_order: number;
  uploaded_at: string;
}

interface ProjectsTabProps {
  adminPassword: string;
}

export default function ProjectsTab({ adminPassword }: ProjectsTabProps) {
  const [projects, setProjects] = useState<ClientProject[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showNewForm, setShowNewForm] = useState(false);
  const [managingPhotos, setManagingPhotos] = useState<string | null>(null);
  const [resettingPassword, setResettingPassword] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [photos, setPhotos] = useState<ProjectPhoto[]>([]);
  const [photoLoading, setPhotoLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ current: number; total: number } | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    project_name: '',
    client_name: '',
    event_date: '',
    description: '',
    password: '',
  });

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 4000);
  };

  // Load projects
  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/projects/list', {
        headers: {
          'Authorization': `Bearer ${adminPassword}`,
        },
      });

      const data = await response.json();

      if (data.success) {
        setProjects(data.projects);
      } else {
        showMessage('error', '❌ Failed to load projects');
      }
    } catch (error) {
      showMessage('error', '❌ Error loading projects');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.project_name || !formData.password) {
      showMessage('error', '❌ Project name and password are required');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/projects/create', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${adminPassword}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (data.success) {
        showMessage('success', '✅ Project created successfully!');
        setFormData({ project_name: '', client_name: '', event_date: '', description: '', password: '' });
        setShowNewForm(false);
        loadProjects();
      } else {
        showMessage('error', `❌ ${data.error || 'Failed to create project'}`);
      }
    } catch (error) {
      showMessage('error', '❌ Error creating project');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteProject = async (projectId: string) => {
    if (!confirm('Are you sure you want to delete this project? This cannot be undone.')) {
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/projects/delete', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          projectId,
          adminPassword,
        }),
      });

      const data = await response.json();

      if (data.success) {
        showMessage('success', '✅ Project deleted successfully!');
        loadProjects();
      } else {
        showMessage('error', `❌ ${data.error || 'Failed to delete project'}`);
      }
    } catch (error) {
      showMessage('error', '❌ Error deleting project');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyLink = (slug: string) => {
    const link = `${window.location.origin}/projects/${slug}`;
    navigator.clipboard.writeText(link);
    showMessage('success', '✅ Link copied to clipboard!');
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>, projectId: string) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const fileArray = Array.from(files);
    setUploading(true);
    setUploadProgress({ current: 0, total: fileArray.length });

    try {
      for (let i = 0; i < fileArray.length; i++) {
        const file = fileArray[i];
        
        const formData = new FormData();
        formData.append('file', file as Blob);
        formData.append('projectId', projectId);
        formData.append('adminPassword', adminPassword);

        const response = await fetch('/api/projects/upload-photo', {
          method: 'POST',
          body: formData,
        });

        const data = await response.json();

        if (!data.success) {
          showMessage('error', `❌ Failed to upload ${file?.name || 'file'}: ${data.error || 'Upload failed'}`);
        }

        setUploadProgress({ current: i + 1, total: fileArray.length });
      }

      showMessage('success', `✅ Uploaded ${fileArray.length} photo${fileArray.length !== 1 ? 's' : ''}!`);
      await loadProjectPhotos(projectId);
      await loadProjects();
      const input = document.getElementById('photo-input') as HTMLInputElement;
      if (input) input.value = '';
    } catch (error) {
      showMessage('error', '❌ Error uploading photos');
    } finally {
      setUploading(false);
      setUploadProgress(null);
    }
  };

  const loadProjectPhotos = async (projectId: string) => {
    setPhotoLoading(true);
    try {
      const response = await fetch(`/api/projects/photos/${projectId}`);
      const data = await response.json();
      setPhotos(data.photos || []);
    } catch (error) {
      console.error('Error loading photos:', error);
      setPhotos([]);
    } finally {
      setPhotoLoading(false);
    }
  };

  const handleDeletePhoto = async (photoId: string, storagePath: string, projectId: string, watermarkedPath?: string) => {
    if (!confirm('Delete this photo? This cannot be undone.')) return;

    try {
      const response = await fetch(`/api/projects/photos/${projectId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          photoId,
          storagePath,
          watermarkedPath,
          adminPassword,
        }),
      });

      const data = await response.json();

      if (data.success) {
        showMessage('success', '✅ Photo deleted successfully!');
        await loadProjectPhotos(projectId);
        await loadProjects();
      } else {
        showMessage('error', `❌ ${data.error || 'Delete failed'}`);
      }
    } catch (error) {
      showMessage('error', '❌ Error deleting photo');
    }
  };

  const handleManagePhotos = async (projectId: string) => {
    setManagingPhotos(projectId);
    await loadProjectPhotos(projectId);
  };

  const handleResetPassword = async (projectId: string) => {
    if (!newPassword || newPassword.length < 2) {
      showMessage('error', '❌ Password must be at least 2 characters');
      return;
    }

    try {
      const response = await fetch('/api/projects/update-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          newPassword,
          adminPassword,
        }),
      });

      const data = await response.json();

      if (data.success) {
        showMessage('success', `✅ Password reset to: ${newPassword}`);
        setResettingPassword(null);
        setNewPassword('');
      } else {
        showMessage('error', `❌ ${data.error || 'Failed to reset password'}`);
      }
    } catch (error) {
      showMessage('error', '❌ Error resetting password');
    }
  };

  if (loading && projects.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-wave-gray">Loading projects...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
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

      {/* Header */}
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-wave-gold">Client Projects</h2>
        <button
          onClick={() => {
            setShowNewForm(!showNewForm);
          }}
          className="bg-wave-gold text-wave-black px-4 py-2 rounded-lg font-bold hover:bg-yellow-500 transition"
        >
          + Create New Project
        </button>
      </div>

      {/* New Project Form */}
      {showNewForm && (
        <div className="bg-wave-gold/10 border border-wave-gold rounded-lg p-6">
          <h3 className="text-xl font-bold mb-4 text-wave-gold">Create New Project</h3>

          <form onSubmit={handleCreateProject} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold mb-2">Project Name *</label>
                <input
                  type="text"
                  placeholder="e.g., Wedding - John & Jane"
                  value={formData.project_name}
                  onChange={(e) => setFormData({ ...formData, project_name: e.target.value })}
                  className="w-full px-3 py-2 bg-wave-black border border-gray-600 rounded-lg text-white focus:border-wave-gold outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">Client Name</label>
                <input
                  type="text"
                  placeholder="e.g., John & Jane"
                  value={formData.client_name}
                  onChange={(e) => setFormData({ ...formData, client_name: e.target.value })}
                  className="w-full px-3 py-2 bg-wave-black border border-gray-600 rounded-lg text-white focus:border-wave-gold outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold mb-2">Event Date</label>
                <input
                  type="date"
                  value={formData.event_date}
                  onChange={(e) => setFormData({ ...formData, event_date: e.target.value })}
                  className="w-full px-3 py-2 bg-wave-black border border-gray-600 rounded-lg text-white focus:border-wave-gold outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">Password for Clients *</label>
                <input
                  type="password"
                  placeholder="Enter gallery password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  autoComplete="off"
                  className="w-full px-3 py-2 bg-wave-black border border-gray-600 rounded-lg text-white focus:border-wave-gold outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">Description</label>
              <textarea
                placeholder="Project description (optional)"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-3 py-2 bg-wave-black border border-gray-600 rounded-lg text-white focus:border-wave-gold outline-none"
                rows={3}
              />
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={loading}
                className="bg-wave-gold text-wave-black px-6 py-2 rounded-lg font-bold hover:bg-yellow-500 disabled:bg-gray-600 transition"
              >
                {loading ? 'Creating...' : 'Create Project'}
              </button>
              <button
                type="button"
                onClick={() => setShowNewForm(false)}
                className="bg-gray-600 text-white px-6 py-2 rounded-lg font-bold hover:bg-gray-700 transition"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Projects List */}
      <div className="space-y-4">
        {projects.length === 0 ? (
          <div className="text-center py-12 text-wave-gray">
            <p>No projects yet. Create one to get started!</p>
          </div>
        ) : (
          projects.map((project) => (
            <div
              key={project.id}
              className="bg-wave-gold/10 border border-wave-gold rounded-lg p-6 hover:border-yellow-500 transition"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <h3 className="text-xl font-bold text-wave-gold mb-1">{project.project_name}</h3>
                  {project.client_name && <p className="text-sm text-gray-400">Client: {project.client_name}</p>}
                  {project.event_date && (
                    <p className="text-sm text-gray-400">Date: {new Date(project.event_date).toLocaleDateString()}</p>
                  )}
                  {project.photo_count !== undefined && (
                    <p className="text-sm text-wave-gold font-semibold mt-2">{project.photo_count} photos</p>
                  )}
                </div>

                <div>
                  <p className="text-sm text-gray-400 mb-2">
                    <span className={`inline-block px-2 py-1 rounded ${project.is_active ? 'bg-green-500/20 text-green-200' : 'bg-red-500/20 text-red-200'}`}>
                      {project.is_active ? '✓ Active' : '✗ Inactive'}
                    </span>
                  </p>
                  <p className="text-xs text-gray-500 break-all">
                    Slug: <span className="text-wave-gold font-mono">{project.slug}</span>
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    Created: {new Date(project.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>

              {project.description && (
                <p className="text-sm text-gray-300 mb-4 italic">{project.description}</p>
              )}

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => handleCopyLink(project.slug)}
                  className="bg-wave-gold text-wave-black px-4 py-2 rounded-lg text-sm font-bold hover:bg-yellow-500 transition"
                >
                  📋 Copy Link
                </button>

                <button
                  onClick={() => handleManagePhotos(project.id)}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-blue-700 transition"
                >
                  📸 Manage Photos
                </button>

                <button
                  onClick={() => setResettingPassword(project.id)}
                  className="bg-purple-600 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-purple-700 transition"
                >
                  🔑 Reset Password
                </button>

                {/* Edit button disabled until feature is implemented */}
                {/* <button
                  onClick={() => setEditingProject(project)}
                  className="bg-gray-600 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-gray-700 transition"
                >
                  ✎ Edit
                </button> */}

                <button
                  onClick={() => handleDeleteProject(project.id)}
                  className="bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-red-700 transition"
                >
                  🗑 Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Photo Management Modal */}
      {managingPhotos && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
          <div className="bg-wave-black border border-wave-gold rounded-lg p-8 max-w-3xl w-full max-h-[80vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-wave-gold">📸 Manage Project Photos</h3>
              <button onClick={() => setManagingPhotos(null)} className="text-2xl text-gray-400 hover:text-white">
                ✕
              </button>
            </div>

            {/* Upload Form */}
            <div className="mb-8 p-4 bg-gray-900 rounded-lg border border-gray-700">
              <h4 className="text-wave-gold font-bold mb-4">⬆️ Upload Photos</h4>
              <div className="space-y-4">
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  id="photo-input"
                  disabled={uploading}
                  onChange={(e) => handlePhotoUpload(e, managingPhotos)}
                  className="block w-full text-sm text-gray-400
                    file:mr-4 file:py-2 file:px-4
                    file:rounded-lg file:border-0
                    file:text-sm file:font-bold
                    file:bg-wave-gold file:text-wave-black
                    hover:file:bg-yellow-500 cursor-pointer disabled:cursor-not-allowed"
                />
                {uploading && uploadProgress && (
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm text-gray-400">
                      <span>⏳ Uploading...</span>
                      <span>{uploadProgress.current}/{uploadProgress.total}</span>
                    </div>
                    <div className="w-full bg-gray-700 rounded-full h-2">
                      <div
                        className="bg-wave-gold h-2 rounded-full transition-all"
                        style={{
                          width: `${(uploadProgress.current / uploadProgress.total) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Photos List */}
            <div>
              <h4 className="text-wave-gold font-bold mb-4">📋 Project Photos ({photos.length})</h4>
              {photoLoading ? (
                <p className="text-gray-400">Loading photos...</p>
              ) : photos.length === 0 ? (
                <p className="text-gray-400">No photos yet. Upload one above!</p>
              ) : (
                <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
                  {photos.map((photo) => (
                    <div key={photo.id} className="relative group">
                      <img
                        src={photo.photo_url}
                        alt={photo.title || 'Project photo'}
                        className="w-full h-40 object-cover rounded-lg border border-gray-700"
                      />
                      <button
                        onClick={() => handleDeletePhoto(photo.id, photo.storage_path, managingPhotos, photo.watermarked_path)}
                        className="absolute top-2 right-2 bg-red-600 text-white rounded-lg p-2 opacity-0 group-hover:opacity-100 transition"
                      >
                        🗑
                      </button>
                      {photo.title && (
                        <p className="text-xs text-gray-400 mt-1 truncate">{photo.title}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              onClick={() => setManagingPhotos(null)}
              className="mt-6 bg-wave-gold text-wave-black px-6 py-2 rounded-lg font-bold hover:bg-yellow-500 transition w-full"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Password Reset Modal */}
      {resettingPassword && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
          <div className="bg-wave-black border border-wave-gold rounded-lg p-8 max-w-md w-full">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-wave-gold">Reset Project Password</h2>
              <button onClick={() => setResettingPassword(null)} className="text-2xl text-gray-400 hover:text-white">
                ✕
              </button>
            </div>

            <div className="space-y-4">
              <p className="text-gray-300 text-sm">
                Enter a new password for clients to access this project gallery.
              </p>

              <div>
                <label className="block text-sm font-semibold text-wave-gold mb-2">New Password</label>
                <input
                  type="text"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password (min 2 characters)"
                  className="w-full px-4 py-2 bg-wave-black border border-gray-600 rounded-lg text-white focus:border-wave-gold outline-none transition"
                />
              </div>

              <div className="flex gap-2 pt-4">
                <button
                  onClick={() => handleResetPassword(resettingPassword)}
                  className="flex-1 bg-wave-gold text-wave-black px-6 py-2 rounded-lg font-bold hover:bg-yellow-500 transition"
                >
                  Confirm Reset
                </button>
                <button
                  onClick={() => setResettingPassword(null)}
                  className="flex-1 bg-gray-600 text-white px-6 py-2 rounded-lg font-bold hover:bg-gray-700 transition"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );

}
