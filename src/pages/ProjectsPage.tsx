import { useMemo, useState } from 'react'
import { ModuleHeader } from '../components/ModuleHeader'

type ProjectStatus =
  | 'New'
  | 'Assigned'
  | 'In Progress'
  | 'Pending Procurement'
  | 'Completed'

type ProjectItem = {
  id: string
  projectCode: string
  projectName: string
  customerName: string
  projectManager: string
  sourceQuoteNumber: string
  startDate: string
  endDate: string
  budget: number
  status: ProjectStatus
  notes: string
}

function getTodayDate(): string {
  return new Date().toISOString().split('T')[0]
}

function generateProjectCode(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  const random = Math.floor(100 + Math.random() * 900)
  return `PRJ-${year}${month}${day}-${random}`
}

function getInitials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
}

function getStatusClass(status: ProjectStatus) {
  if (status === 'Assigned') return 'bg-blue-100 text-blue-700'
  if (status === 'In Progress') return 'bg-amber-100 text-amber-700'
  if (status === 'Pending Procurement') return 'bg-violet-100 text-violet-700'
  if (status === 'Completed') return 'bg-emerald-100 text-emerald-700'
  return 'bg-slate-100 text-slate-700'
}

const avatarSet = [
  '/avatars/client-1.png',
  '/avatars/client-2.png',
  '/avatars/client-3.png',
  '/avatars/client-4.png',
]

export default function ProjectsPage() {
  const [projectCode, setProjectCode] = useState(generateProjectCode())
  const [projectName, setProjectName] = useState('')
  const [customerName, setCustomerName] = useState('')
  const [projectManager, setProjectManager] = useState('')
  const [sourceQuoteNumber, setSourceQuoteNumber] = useState('')
  const [startDate, setStartDate] = useState(getTodayDate())
  const [endDate, setEndDate] = useState('')
  const [budget, setBudget] = useState(0)
  const [status, setStatus] = useState<ProjectStatus>('New')
  const [notes, setNotes] = useState('')

  const [projects, setProjects] = useState<ProjectItem[]>([])

  const totalProjects = useMemo(() => projects.length, [projects])

  const inProgressProjects = useMemo(() => {
    return projects.filter((p) => p.status === 'In Progress').length
  }, [projects])

  const pendingProcurementProjects = useMemo(() => {
    return projects.filter((p) => p.status === 'Pending Procurement').length
  }, [projects])

  const completedProjects = useMemo(() => {
    return projects.filter((p) => p.status === 'Completed').length
  }, [projects])

  const handleCreateProject = () => {
    if (!projectName.trim()) {
      alert('Project name is required')
      return
    }

    if (!customerName.trim()) {
      alert('Customer name is required')
      return
    }

    const newProject: ProjectItem = {
      id: crypto.randomUUID(),
      projectCode,
      projectName,
      customerName,
      projectManager,
      sourceQuoteNumber,
      startDate,
      endDate,
      budget,
      status,
      notes,
    }

    setProjects((prev) => [newProject, ...prev])

    console.log('Project payload:', newProject)
    alert('Project created successfully')
    handleResetForm()
  }

  const handleResetForm = () => {
    setProjectCode(generateProjectCode())
    setProjectName('')
    setCustomerName('')
    setProjectManager('')
    setSourceQuoteNumber('')
    setStartDate(getTodayDate())
    setEndDate('')
    setBudget(0)
    setStatus('New')
    setNotes('')
  }

  const handleDeleteProject = (id: string) => {
    setProjects((prev) => prev.filter((project) => project.id !== id))
  }

  return (
    <div className="space-y-6">
      <ModuleHeader
        title="Projects"
        description="Manage project portfolio, owners, budgets, and delivery status."
        actionLabel="Create Project"
        onAction={handleCreateProject}
      />

      <section className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <div className="rounded-[24px] border border-[#e8ebf3] bg-white p-5 shadow-[0_12px_30px_rgba(15,23,42,0.05)]">
          <p className="text-sm text-slate-500">Total Projects</p>
          <h3 className="mt-2 text-3xl font-semibold text-slate-900">{totalProjects}</h3>
        </div>

        <div className="rounded-[24px] border border-[#e8ebf3] bg-white p-5 shadow-[0_12px_30px_rgba(15,23,42,0.05)]">
          <p className="text-sm text-slate-500">In Progress</p>
          <h3 className="mt-2 text-3xl font-semibold text-slate-900">{inProgressProjects}</h3>
        </div>

        <div className="rounded-[24px] border border-[#e8ebf3] bg-white p-5 shadow-[0_12px_30px_rgba(15,23,42,0.05)]">
          <p className="text-sm text-slate-500">Pending Procurement</p>
          <h3 className="mt-2 text-3xl font-semibold text-slate-900">{pendingProcurementProjects}</h3>
        </div>

        <div className="rounded-[24px] border border-[#e8ebf3] bg-white p-5 shadow-[0_12px_30px_rgba(15,23,42,0.05)]">
          <p className="text-sm text-slate-500">Completed</p>
          <h3 className="mt-2 text-3xl font-semibold text-slate-900">{completedProjects}</h3>
        </div>
      </section>

      <section className="rounded-[28px] border border-[#dfe8f1] bg-gradient-to-br from-white to-[#f7fbff] p-6 shadow-[0_18px_45px_rgba(15,23,42,0.06)]">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Project Header</h2>
            <p className="mt-1 text-sm text-slate-500">
              Project setup from quote conversion or direct project creation.
            </p>
          </div>

          <button
            type="button"
            onClick={handleResetForm}
            className="rounded-2xl border border-[#d7e4ef] bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-[#eff7ff]"
          >
            Reset
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">
              Project Code
            </label>
            <input
              type="text"
              value={projectCode}
              onChange={(e) => setProjectCode(e.target.value)}
              className="w-full rounded-2xl border border-[#d7e4ef] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">
              Project Name
            </label>
            <input
              type="text"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="Enter project name"
              className="w-full rounded-2xl border border-[#d7e4ef] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">
              Customer Name
            </label>
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Enter customer name"
              className="w-full rounded-2xl border border-[#d7e4ef] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">
              Project Manager
            </label>
            <input
              type="text"
              value={projectManager}
              onChange={(e) => setProjectManager(e.target.value)}
              placeholder="Assign project manager"
              className="w-full rounded-2xl border border-[#d7e4ef] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">
              Source Quote Number
            </label>
            <input
              type="text"
              value={sourceQuoteNumber}
              onChange={(e) => setSourceQuoteNumber(e.target.value)}
              placeholder="Q-2026..."
              className="w-full rounded-2xl border border-[#d7e4ef] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ProjectStatus)}
              className="w-full rounded-2xl border border-[#d7e4ef] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            >
              <option value="New">New</option>
              <option value="Assigned">Assigned</option>
              <option value="In Progress">In Progress</option>
              <option value="Pending Procurement">Pending Procurement</option>
              <option value="Completed">Completed</option>
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full rounded-2xl border border-[#d7e4ef] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">End Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full rounded-2xl border border-[#d7e4ef] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">Budget</label>
            <input
              type="number"
              min="0"
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value) || 0)}
              placeholder="0.00"
              className="w-full rounded-2xl border border-[#d7e4ef] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div className="md:col-span-2 xl:col-span-3">
            <label className="mb-2 block text-sm font-medium text-slate-600">Notes</label>
            <textarea
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Write project notes..."
              className="w-full rounded-2xl border border-[#d7e4ef] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>
        </div>
      </section>

      <section className="space-y-4">
        {projects.length === 0 ? (
          <div className="rounded-[28px] border border-dashed border-[#d7e4ef] bg-white p-10 text-center text-sm text-slate-500 shadow-[0_12px_30px_rgba(15,23,42,0.04)]">
            No projects yet.
          </div>
        ) : (
          projects.map((project, index) => (
            <div
              key={project.id}
              className="rounded-[28px] border border-[#e8ebf3] bg-white p-6 shadow-[0_18px_45px_rgba(15,23,42,0.06)]"
            >
              <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                <div className="flex items-start gap-4">
                  <div className="relative">
                    <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border border-[#e2e8f0] bg-[#f8fafc] text-sm font-semibold text-slate-700">
                      {avatarSet[index % avatarSet.length] ? (
                        <img
                          src={avatarSet[index % avatarSet.length]}
                          alt={project.customerName}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        getInitials(project.customerName || project.projectName)
                      )}
                    </div>
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <h3 className="text-xl font-semibold text-slate-900">
                        {project.projectName}
                      </h3>
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusClass(project.status)}`}>
                        {project.status}
                      </span>
                    </div>

                    <p className="mt-1 text-sm text-slate-500">
                      {project.projectCode} • {project.customerName}
                    </p>

                    <p className="mt-3 max-w-3xl text-sm text-slate-600">
                      {project.notes || 'No project notes added yet.'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleDeleteProject(project.id)}
                  className="rounded-2xl bg-red-50 px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-100"
                >
                  Remove
                </button>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-2xl bg-[#f8fafc] p-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Manager</p>
                  <p className="mt-2 text-sm font-semibold text-slate-900">{project.projectManager || '—'}</p>
                </div>

                <div className="rounded-2xl bg-[#f8fafc] p-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Quote Ref</p>
                  <p className="mt-2 text-sm font-semibold text-slate-900">{project.sourceQuoteNumber || '—'}</p>
                </div>

                <div className="rounded-2xl bg-[#f8fafc] p-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Timeline</p>
                  <p className="mt-2 text-sm font-semibold text-slate-900">
                    {project.startDate || '—'} {project.endDate ? `→ ${project.endDate}` : ''}
                  </p>
                </div>

                <div className="rounded-2xl bg-[#f8fafc] p-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Budget</p>
                  <p className="mt-2 text-sm font-semibold text-slate-900">{project.budget.toFixed(2)}</p>
                </div>
              </div>
            </div>
          ))
        )}
      </section>
    </div>
  )
}