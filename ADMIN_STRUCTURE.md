# Admin Panel Structure for Projects

## Current Layout (at /admin)

```
┌─────────────────────────────────────────────────────────┐
│  ADMIN PANEL - WAVE MEDIA                              │
├─────────────────────────────────────────────────────────┤
│                                                          │
│  Login: [Password Input] [Submit]                      │
│                                                          │
│  ┌────────────────────────────────────────────────────┐ │
│  │ Portfolio  │ Projects  │  ← TABS                   │ │
│  ├────────────────────────────────────────────────────┤ │
│  │                                                     │ │
│  │  PORTFOLIO MANAGEMENT (existing)                   │ │
│  │  Filter: [All] [Videos] [Photos]                  │ │
│  │  [+ Add New Item]                                  │ │
│  │                                                     │ │
│  │  Items List:                                       │ │
│  │  ┌────────────────────────────────────────────┐  │ │
│  │  │ 91% Documentary     [Edit] [Delete]        │  │ │
│  │  │ Wedding - 2026      [Edit] [Delete]        │  │ │
│  │  │ ...                                        │  │ │
│  │  └────────────────────────────────────────────┘  │ │
│  │                                                     │ │
│  └────────────────────────────────────────────────────┘ │
│                                                          │
└─────────────────────────────────────────────────────────┘
```

## With Projects Tab Added

```
┌─────────────────────────────────────────────────────────┐
│  ADMIN PANEL - WAVE MEDIA                              │
├─────────────────────────────────────────────────────────┤
│                                                          │
│  Login: [Password Input] [Submit]                      │
│                                                          │
│  ┌────────────────────────────────────────────────────┐ │
│  │ Portfolio  │ Projects  │  ← TABS                   │ │
│  ├────────────────────────────────────────────────────┤ │
│  │                                                     │ │
│  │  PROJECTS MANAGEMENT (new)                         │ │
│  │  [+ Create New Project]                            │ │
│  │                                                     │ │
│  │  Projects List:                                    │ │
│  │  ┌────────────────────────────────────────────┐  │ │
│  │  │ Wedding - John & Jane    [15 photos]       │  │ │
│  │  │ Client: John & Jane                        │  │ │
│  │  │ Date: June 15, 2025                        │  │ │
│  │  │ Status: ✓ Active                           │  │ │
│  │  │ Link: wavemedianj.com/projects/wedding...  │  │ │
│  │  │ [Edit] [Photos] [Copy Link] [Delete]       │  │ │
│  │  │                                            │  │ │
│  │  │ Corporate Event            [8 photos]      │  │ │
│  │  │ Client: Acme Corp                          │  │ │
│  │  │ Date: March 10, 2026                       │  │ │
│  │  │ Status: ✓ Active                           │  │ │
│  │  │ Link: wavemedianj.com/projects/corporate... │  │ │
│  │  │ [Edit] [Photos] [Copy Link] [Delete]       │  │ │
│  │  │                                            │  │ │
│  │  └────────────────────────────────────────────┘  │ │
│  │                                                     │ │
│  └────────────────────────────────────────────────────┘ │
│                                                          │
└─────────────────────────────────────────────────────────┘
```

## Inside "Photos" for a Project

```
┌────────────────────────────────────────────────────────────┐
│  PROJECT: Wedding - John & Jane                           │
├────────────────────────────────────────────────────────────┤
│                                                             │
│  [← Back to Projects]                                      │
│                                                             │
│  Project Details:                                          │
│  Name: Wedding - John & Jane                              │
│  Client: John & Jane                                      │
│  Password: ••••••• [Show]                                 │
│  Event Date: June 15, 2025                                │
│  Status: ✓ Active                                         │
│  Slug: wedding-john-jane                                  │
│  Share Link: wavemedianj.com/projects/wedding-john-jane   │
│                                                             │
│  [+ Add Photos]                                            │
│                                                             │
│  Photos in Project:                                        │
│  ┌────────────────────────────────────────────────────┐  │
│  │ 1. [Thumbnail] First Dance                        │  │
│  │    Title: First Dance                             │  │
│  │    [Edit] [Up] [Down] [Delete]                    │  │
│  │                                                   │  │
│  │ 2. [Thumbnail] Reception                          │  │
│  │    Title: Reception                               │  │
│  │    [Edit] [Up] [Down] [Delete]                    │  │
│  │                                                   │  │
│  │ 3. [Thumbnail] Cake Cutting                       │  │
│  │    Title: Cake Cutting                            │  │
│  │    [Edit] [Up] [Down] [Delete]                    │  │
│  │                                                   │  │
│  └────────────────────────────────────────────────────┘  │
│                                                             │
└────────────────────────────────────────────────────────────┘
```

---

## Implementation Location

**File**: `src/app/admin/client.tsx`

**Changes**:
1. Add `activeTab` state: `'portfolio' | 'projects'`
2. Add tab buttons at top (Portfolio | Projects)
3. Conditionally render portfolio UI OR projects UI based on `activeTab`

**Structure**:
```typescript
export default function AdminClient() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [activeTab, setActiveTab] = useState<'portfolio' | 'projects'>('portfolio');
  // ... other state

  if (!isAuthenticated) {
    return <LoginForm />; // Existing
  }

  return (
    <div className="admin-panel">
      {/* Tab Navigation */}
      <div className="tabs">
        <button 
          onClick={() => setActiveTab('portfolio')}
          className={activeTab === 'portfolio' ? 'active' : ''}
        >
          Portfolio
        </button>
        <button 
          onClick={() => setActiveTab('projects')}
          className={activeTab === 'projects' ? 'active' : ''}
        >
          Projects
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === 'portfolio' && (
        <PortfolioTab />  // Existing code
      )}

      {activeTab === 'projects' && (
        <ProjectsTab />   // New code (we'll build this)
      )}
    </div>
  );
}
```

---

## Next Steps

1. **Extract existing code** into `<PortfolioTab />` component
2. **Create `<ProjectsTab />` component** with:
   - Create Project form
   - Projects list
   - Edit/Delete functionality
   - Photos management per project

Would you like me to start building this admin interface structure?
