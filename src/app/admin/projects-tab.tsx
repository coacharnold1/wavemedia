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

interface ProjectsTabProps {
  adminPassword: string;
}

export default function ProjectsTab({ adminPassword }: ProjectsTabProps) {
  const [projects, setProjects] = useState<ClientProject[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showNewForm, setShowNewForm] = useState(false);
  const [managingPhotos, setManagingPhotos] = useState<string | null>(null);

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

  const handleDeleteProject = async () => {
    if (!confirm('Are you sure you want to delete this project? This cannot be undone.')) {
      return;
    }

    setLoading(true);
    try {
      // Note: Delete endpoint not yet implemented - placeholder
      showMessage('error', '❌ Delete functionality coming soon');
      return;
    } finally {
      setLoading(false);
    }
  };

  const handleCopyLink = (slug: string) => {
    const link = `${window.location.origin}/projects/${slug}`;
    navigator.clipboard.writeText(link);
    showMessage('success', '✅ Link copied to clipboard!');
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
                  onClick={() => setManagingPhotos(project.id)}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-blue-700 transition"
                >
                  📸 Manage Photos
                </button>

                {/* Edit button disabled until feature is implemented */}
                {/* <button
                  onClick={() => setEditingProject(project)}
                  className="bg-gray-600 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-gray-700 transition"
                >
                  ✎ Edit
                </button> */}

                <button
                  onClick={() => handleDeleteProject()}
                  className="bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-red-700 transition"
                >
                  🗑 Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Photo Management Modal - Placeholder */}
      {managingPhotos && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
          <div className="bg-wave-black border border-wave-gold rounded-lg p-8 max-w-2xl w-full max-h-96 overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-wave-gold">Manage Project Photos</h3>
              <button onClick={() => setManagingPhotos(null)} className="text-2xl text-gray-400 hover:text-white">
                ✕
              </button>
            </div>
            <p className="text-gray-400 mb-4">Photo management coming soon...</p>
            <button
              onClick={() => setManagingPhotos(null)}
              className="bg-wave-gold text-wave-black px-4 py-2 rounded-lg font-bold"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
