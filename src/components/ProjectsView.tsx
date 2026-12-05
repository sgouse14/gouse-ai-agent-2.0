import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  FolderPlus,
  Sparkles,
  Users,
  History,
  MapPin,
  CheckCircle2,
  ChevronRight,
  Printer,
  Copy,
  Plus,
  Trash2,
  Zap,
  Scale,
  Building2,
  Building,
  Calculator,
  Layers,
  ArrowRight,
  ShieldCheck,
  Check,
  Share2,
  Heart,
  MessageSquare,
  Send,
  Globe,
  Smartphone,
  ExternalLink,
  ThumbsUp,
  Eye,
  Play,
  Video,
  Camera,
  Film,
  Megaphone,
  Target,
  TrendingUp,
  DollarSign,
  Briefcase,
  Award,
  BarChart3,
  Sliders,
  Rocket,
  Radio,
  UserCheck,
  Phone,
  Home,
  Bed,
  Upload,
  Image as ImageIcon,
  Star,
  BadgeCheck,
  X,
  Mail,
  RefreshCw,
  Pencil,
  FileText,
  Clock,
  Wand2,
} from 'lucide-react';
import { Project, TeamMember, AuditEvent, ProjectFile } from '../types';
import { formatDate, CurrencyCode } from '../utils/formatters';
import { AVATARS } from '../utils/mediaAssets';
import { StudioToolkitTab } from './StudioToolkitModal';
import { SiteAuditTimeline } from './SiteAuditTimeline';

export const PRESET_PORTRAITS = [
  {
    label: 'Executive Lead',
    role: 'Principal Architect',
    url: AVATARS.principal,
  },
  {
    label: 'Senior Architect',
    role: 'Lead Architect',
    url: AVATARS.seniorArchitect,
  },
  {
    label: 'Structural Lead',
    role: 'Structural Engineer',
    url: AVATARS.structuralEngineer,
  },
  {
    label: 'Design Specialist',
    role: 'Interior & Facade',
    url: AVATARS.seniorArchitect,
  },
  {
    label: 'Commercial Director',
    role: 'Quantity Surveyor',
    url: AVATARS.qsDirector,
  },
  {
    label: 'Client Liaison',
    role: 'Project Stakeholder',
    url: AVATARS.principal,
  },
  {
    label: 'Civil Site Engineer',
    role: 'Site Operations',
    url: AVATARS.structuralEngineer,
  },
  {
    label: 'MEP Consultant',
    role: 'HVAC & Electrical',
    url: AVATARS.qsDirector,
  },
];

export const getDefaultAvatar = (name: string, role?: string): string => {
  const lowerName = name.toLowerCase();
  if (role === 'owner' || lowerName.includes('alvi') || lowerName.includes('lead') || lowerName.includes('principal')) {
    return AVATARS.principal;
  }
  if (lowerName.includes('priya') || role === 'architect' || role === 'mep_engineer') {
    return AVATARS.seniorArchitect;
  }
  if (lowerName.includes('rajesh') || role === 'structural_engineer') {
    return AVATARS.structuralEngineer;
  }
  if (role === 'client' || lowerName.includes('sameer') || lowerName.includes('client')) {
    return AVATARS.principal;
  }
  return AVATARS.qsDirector;
};

interface ProjectsViewProps {
  projects: Project[];
  activeProject: Project;
  onSelectProject: (id: string) => void;
  onUpdateProject: (updated: Project) => void;
  onCreateProject: (newProj: Partial<Project>) => void;
  onDeleteProject?: (id: string) => void;
  onOpenWorkflowEngine?: () => void;
  onOpenSiteCamera?: () => void;
  onOpenStudioToolkit?: (tab?: StudioToolkitTab) => void;
  currency?: CurrencyCode;
}

const PROJECT_STATUS_STAGES: Array<{ id: Project['status']; label: string }> = [
  { id: 'planning', label: 'Planning' },
  { id: 'design_development', label: 'Design Dev' },
  { id: 'documentation', label: 'Documentation' },
  { id: 'tender', label: 'Tender' },
  { id: 'construction', label: 'Construction' },
  { id: 'completed', label: 'Completed' },
];

export const ProjectsView: React.FC<ProjectsViewProps> = ({
  projects,
  activeProject,
  onSelectProject,
  onUpdateProject,
  onCreateProject,
  onDeleteProject,
  onOpenWorkflowEngine,
  onOpenSiteCamera,
  onOpenStudioToolkit,
  currency = 'INR',
}) => {
  const [activeTab, setActiveTab] = useState<'team' | 'site_audits' | 'audit_files'>('team');
  const [isCreatingProject, setIsCreatingProject] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectType, setNewProjectType] = useState('Residential Architecture');
  const [newLocation, setNewLocation] = useState('');
  const [newArea, setNewArea] = useState<number>(3500);
  const [newDescription, setNewDescription] = useState('');

  // Edit / Delete Project Modal state
  const [isEditingProject, setIsEditingProject] = useState(false);
  const [editName, setEditName] = useState('');
  const [editType, setEditType] = useState('Residential Architecture');
  const [editLocation, setEditLocation] = useState('');
  const [editArea, setEditArea] = useState<number>(3500);
  const [editStatus, setEditStatus] = useState<Project['status']>('planning');
  const [editContingency, setEditContingency] = useState<number>(10);
  const [editDescription, setEditDescription] = useState('');
  const [confirmDeleteProject, setConfirmDeleteProject] = useState(false);
  const [isDraftingBrief, setIsDraftingBrief] = useState(false);
  const [manualLogNote, setManualLogNote] = useState('');

  // Safe accessors for active project properties
  const members = activeProject?.members || [];
  const auditLogs = activeProject?.auditLogs || [];

  // Team member state
  const [isAddingMember, setIsAddingMember] = useState(false);
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [newMemberRole, setNewMemberRole] = useState<TeamMember['role']>('architect');
  const [newMemberDepartment, setNewMemberDepartment] = useState('Senior Architectural Design');
  const [newMemberPhone, setNewMemberPhone] = useState('+91 98450 12345');
  const [newMemberAvatar, setNewMemberAvatar] = useState(PRESET_PORTRAITS[1].url);
  const [editingPhotoMember, setEditingPhotoMember] = useState<TeamMember | null>(null);
  const [photoModalUrl, setPhotoModalUrl] = useState('');
  const [employeeFilterRole, setEmployeeFilterRole] = useState<string>('all');

  const handleUpdateEmployeeAvatar = (memberId: string, newAvatarUrl: string) => {
    if (!newAvatarUrl) return;
    const currentMembers = activeProject?.members || [];
    const updatedMembers = currentMembers.map((m) =>
      m.id === memberId ? { ...m, avatarUrl: newAvatarUrl } : m
    );
    const updatedProject: Project = {
      ...activeProject,
      members: updatedMembers,
    };
    onUpdateProject(updatedProject);
    setEditingPhotoMember(null);
    setPhotoModalUrl('');
  };

  const handleImageFileUpload = (e: React.ChangeEvent<HTMLInputElement>, isModal = false) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      if (isModal) {
        setPhotoModalUrl(dataUrl);
      } else {
        setNewMemberAvatar(dataUrl);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreateProjectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;

    onCreateProject({
      name: newProjectName.trim(),
      projectType: newProjectType,
      location: newLocation.trim() || 'Bangalore, India',
      builtUpAreaSqFt: Number(newArea) || 2500,
      description: newDescription.trim() || 'Custom architectural project brief.',
      status: 'planning',
    });

    setNewProjectName('');
    setNewLocation('');
    setNewDescription('');
    setIsCreatingProject(false);
  };

  const handleOpenEditProject = () => {
    setEditName(activeProject.name || '');
    setEditType(activeProject.projectType || 'Residential Architecture');
    setEditLocation(activeProject.location || 'Bangalore, India');
    setEditArea(activeProject.builtUpAreaSqFt || 3500);
    setEditStatus(activeProject.status || 'planning');
    setEditContingency(activeProject.contingencyPercent ?? 10);
    setEditDescription(activeProject.description || '');
    setConfirmDeleteProject(false);
    setIsEditingProject(true);
  };

  const handleSaveEditProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim()) return;
    const validArea = Math.max(100, Number(editArea) || 2500);
    const validCont = Math.min(35, Math.max(0, Number(editContingency) || 0));
    const currentLogs = activeProject?.auditLogs || [];
    const updated: Project = {
      ...activeProject,
      name: editName.trim(),
      projectType: editType,
      location: editLocation.trim() || 'Bangalore, India',
      builtUpAreaSqFt: validArea,
      status: editStatus,
      contingencyPercent: validCont,
      description: editDescription.trim(),
      updatedAt: new Date().toISOString(),
      auditLogs: [
        {
          id: `log-edit-${Date.now()}`,
          projectId: activeProject.id,
          actor: 'Alvi Group Studio',
          action: 'Project Parameters Updated',
          details: `Updated ${editName.trim()} (${validArea.toLocaleString()} sq.ft · ${editStatus.replace('_', ' ')} · Contingency ${validCont}%)`,
          timestamp: new Date().toISOString(),
        },
        ...currentLogs,
      ],
    };
    onUpdateProject(updated);
    setIsEditingProject(false);
  };

  const handleQuickStatusChange = (nextStatus: Project['status']) => {
    if (nextStatus === activeProject.status) return;
    const currentLogs = activeProject?.auditLogs || [];
    onUpdateProject({
      ...activeProject,
      status: nextStatus,
      updatedAt: new Date().toISOString(),
      auditLogs: [
        {
          id: `log-status-${Date.now()}`,
          projectId: activeProject.id,
          actor: 'Alvi Group Studio',
          action: 'Stage Advanced',
          details: `Moved project stage to "${nextStatus.replace('_', ' ')}"`,
          timestamp: new Date().toISOString(),
        },
        ...currentLogs,
      ],
    });
  };

  const handleCycleMilestoneStatus = (milestoneId: string) => {
    const currentMilestones = activeProject.milestones || [];
    const target = currentMilestones.find((m) => m.id === milestoneId);
    if (!target) return;

    const nextStatusMap: Record<
      'upcoming' | 'in_progress' | 'completed' | 'delayed',
      { status: 'upcoming' | 'in_progress' | 'completed' | 'delayed'; progressPercent: number }
    > = {
      upcoming: { status: 'in_progress', progressPercent: Math.max(target.progressPercent || 0, 50) },
      delayed: { status: 'in_progress', progressPercent: Math.max(target.progressPercent || 0, 65) },
      in_progress: { status: 'completed', progressPercent: 100 },
      completed: { status: 'upcoming', progressPercent: 0 },
    };

    const next = nextStatusMap[target.status] || { status: 'in_progress', progressPercent: 50 };
    const updatedMilestones = currentMilestones.map((ms) =>
      ms.id === milestoneId
        ? {
            ...ms,
            status: next.status,
            progressPercent: next.progressPercent,
            isClientSignedOff: next.status === 'completed',
          }
        : ms
    );

    onUpdateProject({
      ...activeProject,
      milestones: updatedMilestones,
      updatedAt: new Date().toISOString(),
      auditLogs: [
        {
          id: `log-ms-${Date.now()}`,
          projectId: activeProject.id,
          actor: 'Project Workspace',
          action: 'Milestone Status Updated',
          details: `Stage ${target.stageNumber} (${target.title}) updated to "${next.status.replace('_', ' ')}" (${next.progressPercent}%)`,
          timestamp: new Date().toISOString(),
        },
        ...(activeProject.auditLogs || []),
      ],
    });
  };

  const handleDraftProjectBriefWithAi = async (mode: 'create' | 'edit') => {
    setIsDraftingBrief(true);
    try {
      const payload =
        mode === 'create'
          ? {
              name: newProjectName || 'Architectural Project',
              projectType: newProjectType,
              location: newLocation || 'Bangalore, India',
              builtUpAreaSqFt: newArea,
            }
          : {
              name: editName || activeProject.name,
              projectType: editType,
              location: editLocation || activeProject.location,
              builtUpAreaSqFt: editArea,
            };

      const res = await fetch('/api/projects/ai-brief', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.description) {
          if (mode === 'create') {
            setNewDescription(data.description);
          } else {
            setEditDescription(data.description);
            if (typeof data.recommendedContingency === 'number') {
              setEditContingency(data.recommendedContingency);
            }
          }
        }
      }
    } catch (err) {
      console.error('Failed to auto-draft project brief:', err);
    } finally {
      setIsDraftingBrief(false);
    }
  };

  const handleAttachProjectFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const sizeLabel =
      file.size >= 1024 * 1024
        ? `${(file.size / (1024 * 1024)).toFixed(2)} MB`
        : `${Math.max(1, Math.round(file.size / 1024))} KB`;
    const isTextLike = /\.(txt|md|csv|json|dxf)$/i.test(file.name);

    const finalizeAttach = (extractedText?: string) => {
      const newFile: ProjectFile = {
        id: `file-${Date.now()}`,
        name: file.name,
        size: sizeLabel,
        type: file.type || file.name.split('.').pop()?.toUpperCase() || 'DOC',
        uploadDate: new Date().toISOString(),
        extractedText,
      };
      onUpdateProject({
        ...activeProject,
        files: [newFile, ...(activeProject.files || [])],
        auditLogs: [
          {
            id: `log-file-${Date.now()}`,
            projectId: activeProject.id,
            actor: 'Alvi Group Studio',
            action: 'Document Uploaded',
            details: `Attached "${file.name}" (${sizeLabel}) to project repository`,
            timestamp: new Date().toISOString(),
          },
          ...(activeProject.auditLogs || []),
        ],
      });
    };

    if (isTextLike && file.size < 400_000) {
      const reader = new FileReader();
      reader.onload = (ev) => finalizeAttach(String(ev.target?.result || '').slice(0, 6000));
      reader.readAsText(file);
    } else {
      finalizeAttach();
    }
    e.target.value = '';
  };

  const handleRemoveProjectFile = (fileId: string, fileName: string) => {
    onUpdateProject({
      ...activeProject,
      files: (activeProject.files || []).filter((f) => f.id !== fileId),
      auditLogs: [
        {
          id: `log-del-file-${Date.now()}`,
          projectId: activeProject.id,
          actor: 'Alvi Group Studio',
          action: 'Document Removed',
          details: `Removed "${fileName}" from project repository`,
          timestamp: new Date().toISOString(),
        },
        ...(activeProject.auditLogs || []),
      ],
    });
  };

  const handleAddManualLogNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualLogNote.trim()) return;
    onUpdateProject({
      ...activeProject,
      auditLogs: [
        {
          id: `log-note-${Date.now()}`,
          projectId: activeProject.id,
          actor: 'Alvi Group / Studio',
          action: 'Engineering Note',
          details: manualLogNote.trim(),
          timestamp: new Date().toISOString(),
        },
        ...(activeProject.auditLogs || []),
      ],
    });
    setManualLogNote('');
  };

  const handleAddTeamMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberName.trim() || !newMemberEmail.trim()) return;

    const currentMembers = activeProject?.members || [];
    const currentLogs = activeProject?.auditLogs || [];

    const newMember: TeamMember = {
      id: `mem-${Date.now()}`,
      name: newMemberName.trim(),
      email: newMemberEmail.trim(),
      role: newMemberRole,
      avatarUrl: newMemberAvatar.trim() || getDefaultAvatar(newMemberName, newMemberRole),
      department: newMemberDepartment.trim() || 'Design & Project Execution',
      phone: newMemberPhone.trim() || '+91 98450 12890',
    };

    const updatedProject: Project = {
      ...activeProject,
      members: [...currentMembers, newMember],
      auditLogs: [
        {
          id: `log-${Date.now()}`,
          projectId: activeProject.id,
          actor: 'Alvi Group',
          action: 'Employee Added',
          details: `Added ${newMember.name} as ${newMember.role.replace('_', ' ')} to company team`,
          timestamp: new Date().toISOString(),
        },
        ...currentLogs,
      ],
    };

    onUpdateProject(updatedProject);
    setNewMemberName('');
    setNewMemberEmail('');
    setNewMemberAvatar(PRESET_PORTRAITS[1].url);
    setIsAddingMember(false);
  };

  const handleRemoveTeamMember = (memberId: string, memberName: string, memberRole: string) => {
    const currentMembers = activeProject?.members || [];
    const currentLogs = activeProject?.auditLogs || [];

    const updatedProject: Project = {
      ...activeProject,
      members: currentMembers.filter((m) => m.id !== memberId),
      auditLogs: [
        {
          id: `log-${Date.now()}`,
          projectId: activeProject.id,
          actor: 'Alvi Group',
          action: 'Employee Removed',
          details: `Removed ${memberName} (${memberRole.replace('_', ' ')}) from company team`,
          timestamp: new Date().toISOString(),
        },
        ...currentLogs,
      ],
    };

    onUpdateProject(updatedProject);
  };

  return (
    <div id="projects-workspace-view" className="max-w-7xl mx-auto px-4 lg:px-8 py-6 space-y-6">

      {/* Executive Active Project Header & KPI Strip */}
      <section className="rounded-xl bg-slate-900 border border-slate-800 p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span>{activeProject.projectType}</span>
              <span aria-hidden="true">·</span>
              <span>{activeProject.location}</span>
              <span aria-hidden="true">·</span>
              <span className="capitalize text-amber-400 font-medium">
                {activeProject.status.replace('_', ' ')}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight text-balance">
              {activeProject.name}
            </h1>
            {activeProject.description && (
              <p className="text-sm text-slate-400 max-w-3xl leading-relaxed">
                {activeProject.description}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
            <button
              id="btn-open-create-project"
              type="button"
              onClick={() => setIsCreatingProject(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Project</span>
            </button>

            <button
              id="btn-open-edit-project"
              type="button"
              onClick={handleOpenEditProject}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950 border border-slate-800 hover:border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-200 hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              <Pencil className="h-3.5 w-3.5 text-amber-400" />
              <span>Edit Project</span>
            </button>

            {onOpenWorkflowEngine && (
              <button
                id="btn-projects-launch-workflow"
                type="button"
                onClick={onOpenWorkflowEngine}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950 border border-slate-800 hover:border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-200 hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                <Zap className="h-3.5 w-3.5 text-amber-400" />
                <span>CAD Workflow</span>
              </button>
            )}

            {onOpenSiteCamera && (
              <button
                id="btn-projects-open-site-camera"
                type="button"
                onClick={onOpenSiteCamera}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-200 hover:text-white font-medium text-xs transition-colors whitespace-nowrap shrink-0"
                title="Open Site Visit Camera & Snap Photos for AI Visual Progress Audit"
              >
                <Camera className="w-3.5 h-3.5 text-amber-400" />
                <span>Site Camera</span>
              </button>
            )}

            {onOpenStudioToolkit && (
              <button
                id="btn-projects-open-studio-toolkit"
                type="button"
                onClick={() => onOpenStudioToolkit('feasibility')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-950 border border-slate-800 hover:border-amber-500/50 text-slate-200 hover:text-white font-medium text-xs transition-colors whitespace-nowrap shrink-0"
                title="Open Studio Utilities: Site Feasibility, RFIs & Change Orders, Engineering & Carbon Calcs, Render & Dossier"
              >
                <Wand2 className="w-3.5 h-3.5 text-amber-400" />
                <span>Studio Utilities</span>
              </button>
            )}
          </div>
        </div>

        {/* Interactive Project Phase Pipeline Bar */}
        <div className="pt-3 border-t border-slate-800/70 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-slate-400">
              Lifecycle Stage
            </span>
            <span className="text-[11px] font-mono text-slate-500">
              Contingency Reserve: <strong className="text-slate-200 tabular-nums">{activeProject.contingencyPercent ?? 10}%</strong>
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-950 border border-slate-800 overflow-hidden">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-amber-400"
              initial={false}
              animate={{
                width: `${Math.round(
                  ((Math.max(
                    0,
                    PROJECT_STATUS_STAGES.findIndex((s) => s.id === activeProject.status)
                  ) +
                    1) /
                    PROJECT_STATUS_STAGES.length) *
                    100
                )}%`,
              }}
              transition={{ type: 'spring', stiffness: 120, damping: 20 }}
            />
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
            {PROJECT_STATUS_STAGES.map((stage, idx) => {
              const activeIdx = Math.max(
                0,
                PROJECT_STATUS_STAGES.findIndex((s) => s.id === activeProject.status)
              );
              const isCurrent = stage.id === activeProject.status;
              const isPassed = idx < activeIdx;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => handleQuickStatusChange(stage.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition-colors text-center whitespace-nowrap ${
                    isCurrent
                      ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                      : isPassed
                      ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/20'
                      : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200 hover:border-slate-700'
                  }`}
                >
                  {stage.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Framer Motion Milestone Progress Bars (Project Details) */}
        {activeProject.milestones && activeProject.milestones.length > 0 && (() => {
          const milestonesList = activeProject.milestones || [];
          const overallPct = Math.round(
            milestonesList.reduce((sum, m) => sum + (m.progressPercent || 0), 0) /
              Math.max(1, milestonesList.length)
          );
          return (
            <div className="pt-4 border-t border-slate-800/70 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-semibold text-white">Milestone Delivery Progress</span>
                  <span className="text-slate-400 tabular-nums">
                    {milestonesList.filter((m) => m.status === 'completed').length}/{milestonesList.length} stages completed
                  </span>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <span className="text-slate-400 hidden sm:inline">Click any stage status to update</span>
                  <span className="font-mono font-bold text-emerald-400 tabular-nums">
                    {overallPct}%
                  </span>
                </div>
              </div>

              <div className="h-2 w-full rounded-full bg-slate-950 border border-slate-800 overflow-hidden">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-amber-500 via-sky-400 to-emerald-400"
                  initial={false}
                  animate={{ width: `${overallPct}%` }}
                  transition={{ type: 'spring', stiffness: 110, damping: 18, mass: 0.9 }}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {milestonesList.map((ms) => {
                  const pct = Math.min(100, Math.max(0, ms.progressPercent || 0));
                  const barColor =
                    ms.status === 'completed'
                      ? '#10b981'
                      : ms.status === 'delayed'
                      ? '#f43f5e'
                      : ms.status === 'in_progress'
                      ? '#fbbf24'
                      : '#475569';
                  return (
                    <button
                      key={ms.id}
                      type="button"
                      onClick={() => handleCycleMilestoneStatus(ms.id)}
                      title="Click to cycle milestone status"
                      className="text-left p-3 rounded-lg bg-slate-950/75 border border-slate-800/90 hover:border-slate-600 transition-colors space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="text-slate-400 font-medium tabular-nums">
                          Stage 0{ms.stageNumber}
                        </span>
                        <span
                          className={`capitalize font-semibold ${
                            ms.status === 'completed'
                              ? 'text-emerald-400'
                              : ms.status === 'delayed'
                              ? 'text-rose-400'
                              : ms.status === 'in_progress'
                              ? 'text-amber-300'
                              : 'text-slate-400'
                          }`}
                        >
                          {ms.status.replace('_', ' ')} · <span className="tabular-nums">{pct}%</span>
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-white truncate">{ms.title}</div>
                      <div className="h-1.5 w-full rounded-full bg-slate-900 overflow-hidden">
                        <motion.div
                          className="h-full rounded-full"
                          initial={false}
                          animate={{
                            width: `${pct}%`,
                            backgroundColor: barColor,
                          }}
                          transition={{ type: 'spring', stiffness: 120, damping: 19 }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* 4-Column Project KPI Summary */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-4 border-t border-slate-800/80">
          <div className="px-3.5 py-3 rounded-lg bg-slate-950/70 border border-slate-800/80">
            <div className="text-xs text-slate-400">Built-Up Area</div>
            <div className="text-lg font-semibold text-white font-mono tabular-nums mt-0.5">
              {(activeProject.builtUpAreaSqFt || 0).toLocaleString()} sq.ft
            </div>
          </div>
          <div className="px-3.5 py-3 rounded-lg bg-slate-950/70 border border-slate-800/80">
            <div className="text-xs text-slate-400">Assigned Specialists</div>
            <div className="text-lg font-semibold text-white font-mono tabular-nums mt-0.5">
              {members.length} Members
            </div>
          </div>
          <div className="px-3.5 py-3 rounded-lg bg-slate-950/70 border border-slate-800/80">
            <div className="text-xs text-slate-400">Site Audits Logged</div>
            <div className="text-lg font-semibold text-white font-mono tabular-nums mt-0.5">
              {activeProject.siteAudits?.length || 0} Inspections
            </div>
          </div>
          <div className="px-3.5 py-3 rounded-lg bg-slate-950/70 border border-slate-800/80">
            <div className="text-xs text-slate-400">Portfolio Workspace</div>
            <div className="mt-0.5">
              <select
                id="select-active-project-dropdown"
                value={activeProject.id}
                onChange={(e) => onSelectProject(e.target.value)}
                className="w-full bg-transparent border-0 text-sm font-semibold text-amber-400 focus:outline-none cursor-pointer truncate p-0"
              >
                {projects.map((proj) => (
                  <option key={proj.id} value={proj.id} className="bg-slate-900 text-white">
                    {proj.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* Modal for new project creation */}
      {isCreatingProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-lg font-bold text-white">
                Create Architectural Project
              </h3>
              <button
                onClick={() => setIsCreatingProject(false)}
                className="text-slate-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateProjectSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Project Title *
                </label>
                <input
                  id="input-project-name"
                  type="text"
                  required
                  placeholder="e.g. Celestial Courtyard Villa"
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Typology
                  </label>
                  <select
                    id="select-project-type"
                    value={newProjectType}
                    onChange={(e) => setNewProjectType(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
                  >
                    <option value="Residential Architecture">Residential Villa / Bungalow</option>
                    <option value="Commercial Office High-Rise">Commercial Office High-Rise</option>
                    <option value="Hospitality & Eco-Resort">Hospitality & Eco-Resort</option>
                    <option value="Institutional & Educational">Institutional & Educational</option>
                    <option value="Industrial & Warehouse Facility">Industrial & Logistics</option>
                    <option value="Adaptive Reuse & Conservation">Adaptive Reuse & Conservation</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Location
                  </label>
                  <input
                    id="input-project-location"
                    type="text"
                    placeholder="e.g. Whitefield, Bangalore"
                    value={newLocation}
                    onChange={(e) => setNewLocation(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Built-Up Area (sq.ft)
                </label>
                <input
                  id="input-project-area"
                  type="number"
                  min={100}
                  step={50}
                  value={newArea}
                  onChange={(e) => setNewArea(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-mono focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-medium text-slate-300">
                    Architectural Brief &amp; Scope
                  </label>
                  <button
                    type="button"
                    disabled={isDraftingBrief}
                    onClick={() => handleDraftProjectBriefWithAi('create')}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-400 hover:text-amber-300 disabled:opacity-50"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>{isDraftingBrief ? 'Drafting...' : 'AI Draft Brief'}</span>
                  </button>
                </div>
                <textarea
                  id="input-project-desc"
                  rows={3}
                  placeholder="Key spatial objectives, client goals, materials, or orientation requirements..."
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCreatingProject(false)}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 transition"
                >
                  Cancel
                </button>
                <button
                  id="btn-submit-create-project"
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs transition"
                >
                  Create Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal for Editing & Deleting Active Project */}
      {isEditingProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-700 rounded-xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-lg font-bold text-white">
                Edit Project Details
              </h3>
              <button
                type="button"
                onClick={() => setIsEditingProject(false)}
                className="text-slate-400 hover:text-white text-sm"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditProject} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Project Title *
                </label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Typology
                  </label>
                  <select
                    value={editType}
                    onChange={(e) => setEditType(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
                  >
                    <option value="Residential Architecture">Residential Architecture</option>
                    <option value="Commercial Office High-Rise">Commercial Office High-Rise</option>
                    <option value="PG & Co-Living Residential">PG &amp; Co-Living Residential</option>
                    <option value="Hospitality & Eco-Resort">Hospitality &amp; Eco-Resort</option>
                    <option value="Institutional & Educational">Institutional &amp; Educational</option>
                    <option value="Industrial & Warehouse Facility">Industrial &amp; Warehouse</option>
                    <option value="Adaptive Reuse & Conservation">Adaptive Reuse &amp; Conservation</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Location
                  </label>
                  <input
                    type="text"
                    value={editLocation}
                    onChange={(e) => setEditLocation(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Built-Up Area (sq.ft)
                  </label>
                  <input
                    type="number"
                    min={100}
                    step={50}
                    value={editArea}
                    onChange={(e) => setEditArea(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-mono focus:border-amber-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Stage
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as Project['status'])}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
                  >
                    {PROJECT_STATUS_STAGES.map((st) => (
                      <option key={st.id} value={st.id}>{st.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Contingency (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={35}
                    step={0.5}
                    value={editContingency}
                    onChange={(e) => setEditContingency(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-mono focus:border-amber-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-medium text-slate-300">
                    Architectural Brief &amp; Scope
                  </label>
                  <button
                    type="button"
                    disabled={isDraftingBrief}
                    onClick={() => handleDraftProjectBriefWithAi('edit')}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-400 hover:text-amber-300 disabled:opacity-50"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>{isDraftingBrief ? 'Drafting...' : 'AI Draft Brief'}</span>
                  </button>
                </div>
                <textarea
                  rows={3}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-800">
                {projects.length > 1 && onDeleteProject ? (
                  !confirmDeleteProject ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteProject(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs text-rose-400 hover:bg-rose-500/10 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete Project</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteProject(activeProject.id);
                          setIsEditingProject(false);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold"
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteProject(false)}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs"
                      >
                        Keep
                      </button>
                    </div>
                  )
                ) : (
                  <span className="text-[11px] text-slate-500">Primary workspace project</span>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEditingProject(false)}
                    className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 transition"
                  >
                    Cancel
                  </button>
                  <button
                    id="btn-submit-edit-project"
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs transition"
                  >
                    Save Changes
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Sub-tabs Bar */}
      <div className="border-b border-slate-800 flex items-center gap-2 overflow-x-auto">
        <button
          id="tab-btn-team"
          type="button"
          onClick={() => setActiveTab('team')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'team'
              ? 'border-amber-400 text-amber-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Project Team &amp; Specialists ({members.length})</span>
        </button>

        <button
          id="tab-btn-site-audits"
          type="button"
          onClick={() => setActiveTab('site_audits')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'site_audits'
              ? 'border-amber-400 text-amber-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Camera className="w-3.5 h-3.5" />
          <span>Site Audits &amp; Inspections ({activeProject.siteAudits?.length || 0})</span>
        </button>

        <button
          id="tab-btn-audit-files"
          type="button"
          onClick={() => setActiveTab('audit_files')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'audit_files'
              ? 'border-amber-400 text-amber-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <History className="w-3.5 h-3.5" />
          <span>Audit Log &amp; Documents ({auditLogs.length + (activeProject.files?.length || 0)})</span>
        </button>
      </div>

      {/* Tab: Company Employee */}
      {activeTab === 'team' && (
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-800 pb-5">
            <div>
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
                  <ImageIcon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    Company Employees &amp; Personnel Gallery ({members.length})
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Visual portrait photo IDs, professional architectural disciplines, and executive leadership.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                id="btn-toggle-add-member"
                type="button"
                onClick={() => setIsAddingMember(!isAddingMember)}
                className="inline-flex items-center gap-2 text-xs px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>{isAddingMember ? 'Close Form' : 'Add Employee (Photo ID)'}</span>
              </button>
            </div>
          </div>

          {/* Quick Role Filter Chips */}
          <div className="flex items-center gap-1.5 flex-wrap text-xs">
            <span className="text-[11px] font-mono text-slate-400 uppercase mr-1">Filter:</span>
            {[
              { id: 'all', label: 'All Personnel' },
              { id: 'owner', label: 'Company Lead' },
              { id: 'architect', label: 'Architects' },
              { id: 'structural_engineer', label: 'Structural Engineers' },
              { id: 'mep_engineer', label: 'MEP Engineers' },
              { id: 'quantity_surveyor', label: 'Quantity Surveyors' },
              { id: 'client', label: 'Clients / Stakeholders' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setEmployeeFilterRole(tab.id)}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition ${
                  employeeFilterRole === tab.id
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 font-semibold'
                    : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Add Employee Inline Form with Image Selection */}
          {isAddingMember && (
            <form
              id="form-add-team-member"
              onSubmit={handleAddTeamMember}
              className="p-6 rounded-2xl bg-slate-900 border border-amber-500/40 space-y-5 shadow-2xl max-w-3xl"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="text-xs font-bold text-amber-400 flex items-center gap-2 uppercase font-mono tracking-wider">
                  <Camera className="w-4 h-4" />
                  Add New Company Employee • Photo Profile ID
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddingMember(false)}
                  className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Photo Selector Block */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                <label className="block text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-amber-400" />
                  Employee Profile Photo (Image Type)
                </label>
                <div className="flex flex-col sm:flex-row items-center gap-4">
                  {/* Live Photo Preview */}
                  <div className="relative w-24 h-28 rounded-xl overflow-hidden border-2 border-amber-500/50 shadow-md shrink-0 bg-slate-900">
                    <img
                      src={newMemberAvatar}
                      alt="Preview"
                      className="w-full h-full object-cover object-top"
                    />
                    <div className="absolute bottom-0 inset-x-0 bg-slate-950/80 text-[9px] text-center font-mono py-0.5 text-amber-300">
                      PREVIEW
                    </div>
                  </div>

                  <div className="flex-1 space-y-2.5 w-full">
                    <div className="flex items-center gap-2 flex-wrap">
                      <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition shadow-sm">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Photo File</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleImageFileUpload(e, false)}
                          className="hidden"
                        />
                      </label>
                      <span className="text-[11px] text-slate-400">or select from portrait presets below:</span>
                    </div>

                    {/* Presets Gallery */}
                    <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-0.5">
                      {PRESET_PORTRAITS.map((preset, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setNewMemberAvatar(preset.url)}
                          title={`${preset.label} (${preset.role})`}
                          className={`relative w-11 h-11 rounded-lg overflow-hidden shrink-0 border-2 transition ${
                            newMemberAvatar === preset.url
                              ? 'border-amber-400 ring-2 ring-amber-400/50 scale-105'
                              : 'border-slate-700 opacity-70 hover:opacity-100 hover:border-slate-500'
                          }`}
                        >
                          <img
                            src={preset.url}
                            alt={preset.label}
                            className="w-full h-full object-cover object-top"
                          />
                        </button>
                      ))}
                    </div>

                    {/* URL Input */}
                    <div>
                      <input
                        type="url"
                        placeholder="Or paste custom image portrait URL..."
                        value={newMemberAvatar}
                        onChange={(e) => setNewMemberAvatar(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-slate-300 font-mono focus:outline-none focus:border-amber-400"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Text Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] text-slate-300 font-medium mb-1">Employee Full Name *</label>
                  <input
                    id="input-new-member-name"
                    type="text"
                    required
                    placeholder="e.g. Ar. Tariq Mansoor"
                    value={newMemberName}
                    onChange={(e) => setNewMemberName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-300 font-medium mb-1">Work Email Address *</label>
                  <input
                    id="input-new-member-email"
                    type="email"
                    required
                    placeholder="e.g. tariq@gouseai.com"
                    value={newMemberEmail}
                    onChange={(e) => setNewMemberEmail(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-[11px] text-slate-300 font-medium mb-1">Role / Designation *</label>
                  <select
                    id="select-new-member-role"
                    value={newMemberRole}
                    onChange={(e) => setNewMemberRole(e.target.value as TeamMember['role'])}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400 font-mono"
                  >
                    <option value="owner">Company Lead / Principal (Alvi Group)</option>
                    <option value="architect">Project Architect</option>
                    <option value="structural_engineer">Structural Engineer</option>
                    <option value="mep_engineer">MEP Engineer</option>
                    <option value="quantity_surveyor">Quantity Surveyor / Estimator</option>
                    <option value="client">Client Representative</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-300 font-medium mb-1">Department / Discipline</label>
                  <input
                    type="text"
                    placeholder="e.g. Sustainable Residential Architecture"
                    value={newMemberDepartment}
                    onChange={(e) => setNewMemberDepartment(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-300 font-medium mb-1">Official Contact Phone</label>
                  <input
                    type="text"
                    placeholder="e.g. +91 98450 12890"
                    value={newMemberPhone}
                    onChange={(e) => setNewMemberPhone(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddingMember(false)}
                  className="px-3.5 py-1.5 text-xs text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  id="btn-save-new-member"
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition shadow-md shadow-amber-500/20"
                >
                  Save Employee Photo ID
                </button>
              </div>
            </form>
          )}

          {/* Company Employees Cards Grid (Image Type) */}
          {members.length === 0 ? (
            <div className="text-center py-16 px-4 rounded-2xl border border-dashed border-slate-800 bg-slate-900/30">
              <ImageIcon className="w-10 h-10 text-slate-600 mx-auto mb-2" />
              <h4 className="text-sm font-bold text-white mb-1">No Company Employees Registered</h4>
              <p className="text-xs text-slate-400 mb-4">Create your first employee photo profile card with official designation.</p>
              <button
                type="button"
                onClick={() => setIsAddingMember(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold hover:bg-amber-400 transition"
              >
                <Plus className="w-4 h-4" />
                <span>+ Add First Employee (Photo ID)</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {members
                .filter((member) => {
                  if (employeeFilterRole === 'all') return true;
                  return member.role === employeeFilterRole;
                })
                .map((member, idx) => {
                  const isLead =
                    member.role === 'owner' ||
                    member.name.toLowerCase().includes('alvi') ||
                    member.name.toLowerCase().includes('principal');
                  const displayName = isLead ? 'Alvi Group' : member.name;
                  const avatar = member.avatarUrl || getDefaultAvatar(member.name, member.role);
                  const department =
                    member.department ||
                    (isLead
                      ? 'Executive Leadership & Principal Architecture'
                      : member.role === 'architect'
                      ? 'Architectural Design & Space Planning'
                      : member.role === 'structural_engineer'
                      ? 'Structural Dynamics & Foundation Engineering'
                      : member.role === 'quantity_surveyor'
                      ? 'BOQ Estimation, Cost Audits & Procurement'
                      : 'Design & Project Execution');
                  const phone = member.phone || '+91 80739 47241';
                  const empBadgeCode = `EMP-${(isLead ? 'GA' : member.name.substring(0, 2)).toUpperCase()}${String(
                    idx + 1
                  ).padStart(3, '0')}`;

                  return (
                    <div
                      key={member.id}
                      id={`team-member-${member.id}`}
                      className={`group relative rounded-2xl overflow-hidden border transition-all duration-300 flex flex-col justify-between ${
                        isLead
                          ? 'bg-gradient-to-b from-amber-500/10 via-slate-900 to-slate-900 border-amber-500/50 shadow-xl shadow-amber-500/10 ring-1 ring-amber-500/30'
                          : 'bg-slate-900/90 border-slate-800 hover:border-slate-700 hover:shadow-xl hover:shadow-black/40'
                      }`}
                    >
                      {/* Image Type Photo Header */}
                      <div className="relative h-60 w-full overflow-hidden bg-slate-950">
                        <img
                          src={avatar}
                          alt={displayName}
                          className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                        />
                        {/* Gradient overlay for text contrast */}
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-black/30" />

                        {/* Top-left badge: Lead or Role */}
                        <div className="absolute top-3 left-3 flex items-center gap-1.5">
                          {isLead ? (
                            <span className="bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 font-black text-[10px] px-2.5 py-1 rounded-full shadow-lg flex items-center gap-1 uppercase tracking-wider font-mono">
                              <Star className="w-3 h-3 fill-slate-950 text-slate-950" />
                              COMPANY LEAD
                            </span>
                          ) : (
                            <span className="bg-slate-950/80 backdrop-blur-md border border-slate-700 text-amber-300 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full uppercase">
                              {member.role.replace('_', ' ')}
                            </span>
                          )}
                        </div>

                        {/* Top-right badge: Active Status */}
                        <div className="absolute top-3 right-3 flex items-center gap-1.5">
                          <span className="bg-emerald-950/80 backdrop-blur-md border border-emerald-500/40 text-emerald-300 text-[10px] font-mono font-bold px-2 py-0.5 rounded flex items-center gap-1 shadow-sm">
                            ACTIVE
                          </span>
                        </div>

                        {/* Quick Camera Change-Photo Button on Image */}
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPhotoMember(member);
                            setPhotoModalUrl(avatar);
                          }}
                          className="absolute bottom-3 right-3 p-2 rounded-xl bg-slate-950/80 hover:bg-amber-500 text-slate-200 hover:text-slate-950 backdrop-blur-md border border-white/20 transition shadow-lg flex items-center gap-1 text-[11px] font-medium opacity-90 group-hover:opacity-100"
                          title="Change employee profile picture"
                        >
                          <Camera className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline text-[10px] font-bold">Change Image</span>
                        </button>

                        {/* ID Badge Pill bottom-left on Image */}
                        <div className="absolute bottom-3 left-3">
                          <span className="bg-slate-950/80 backdrop-blur-md border border-white/10 text-slate-300 text-[10px] font-mono px-2 py-0.5 rounded-md">
                            {empBadgeCode}
                          </span>
                        </div>
                      </div>

                      {/* Card Body & Details */}
                      <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-1">
                            <div>
                              <h4 className="text-base font-bold text-white flex items-center gap-1.5 tracking-tight">
                                {displayName}
                                {isLead && <BadgeCheck className="w-4 h-4 text-amber-400 shrink-0" />}
                              </h4>
                              <p className="text-xs font-semibold text-amber-400 mt-0.5">
                                {isLead ? 'Lead / Principal Architect' : member.role.replace('_', ' ').toUpperCase()}
                              </p>
                            </div>
                            {!isLead && (
                              <button
                                id={`btn-remove-member-${member.id}`}
                                type="button"
                                onClick={() => handleRemoveTeamMember(member.id, member.name, member.role)}
                                className="p-1 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition shrink-0"
                                title={`Remove ${member.name} from company employees`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>

                          <p className="text-[11px] text-slate-400 flex items-center gap-1.5 mt-2 line-clamp-1">
                            <Briefcase className="w-3 h-3 text-slate-500 shrink-0" />
                            <span className="truncate">{department}</span>
                          </p>
                        </div>

                        {/* Contact Information & Action Bar */}
                        <div className="pt-3 border-t border-slate-800/80 space-y-2">
                          <div className="flex flex-col gap-1 text-[11px] font-mono">
                            <a
                              href={`mailto:${member.email}`}
                              className="text-slate-400 hover:text-amber-300 flex items-center gap-1.5 truncate transition"
                              title={member.email}
                            >
                              <Mail className="w-3 h-3 text-slate-500 shrink-0" />
                              <span className="truncate">{member.email}</span>
                            </a>
                            <a
                              href={`tel:${phone}`}
                              className="text-slate-400 hover:text-amber-300 flex items-center gap-1.5 truncate transition"
                            >
                              <Phone className="w-3 h-3 text-slate-500 shrink-0" />
                              <span>{phone}</span>
                            </a>
                          </div>

                          <div className="flex items-center justify-between pt-2 border-t border-slate-800/60 text-[10px]">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingPhotoMember(member);
                                setPhotoModalUrl(avatar);
                              }}
                              className="text-amber-400 hover:text-amber-300 font-medium inline-flex items-center gap-1 hover:underline"
                            >
                              <Camera className="w-3 h-3" />
                              <span>Update Photo</span>
                            </button>
                            <span className="text-slate-500 font-mono">
                              Verified ID
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          )}

          {/* Change Photo Modal */}
          {editingPhotoMember && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
              <div className="bg-slate-900 border border-amber-500/40 rounded-2xl max-w-md w-full p-6 space-y-5 shadow-2xl animate-in fade-in duration-200">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400">
                      <Camera className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">
                        Update Photo: {editingPhotoMember.name}
                      </h4>
                      <p className="text-[11px] text-slate-400">Set professional portrait image for ID card</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditingPhotoMember(null)}
                    className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Photo Preview in Modal */}
                <div className="flex justify-center">
                  <div className="relative w-32 h-36 rounded-2xl overflow-hidden border-2 border-amber-500 shadow-xl bg-slate-950">
                    <img
                      src={photoModalUrl}
                      alt="Selected Preview"
                      className="w-full h-full object-cover object-top"
                    />
                    <div className="absolute bottom-0 inset-x-0 bg-slate-950/80 text-[10px] text-center font-mono py-0.5 text-amber-300">
                      PREVIEW
                    </div>
                  </div>
                </div>

                {/* Actions: Upload or Select Preset */}
                <div className="space-y-3">
                  <label className="cursor-pointer flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition shadow-md">
                    <Upload className="w-4 h-4" />
                    <span>Upload Image from Device</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImageFileUpload(e, true)}
                      className="hidden"
                    />
                  </label>

                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-mono text-slate-400 uppercase">
                      Or Choose from Preset Portraits:
                    </label>
                    <div className="grid grid-cols-4 gap-2">
                      {PRESET_PORTRAITS.map((p, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setPhotoModalUrl(p.url)}
                          className={`relative h-14 rounded-lg overflow-hidden border-2 transition ${
                            photoModalUrl === p.url
                              ? 'border-amber-400 ring-2 ring-amber-400/50 scale-105'
                              : 'border-slate-800 opacity-70 hover:opacity-100 hover:border-slate-600'
                          }`}
                        >
                          <img
                            src={p.url}
                            alt={p.label}
                            className="w-full h-full object-cover object-top"
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-mono text-slate-400 uppercase">
                      Or Paste Image URL:
                    </label>
                    <input
                      type="url"
                      value={photoModalUrl}
                      onChange={(e) => setPhotoModalUrl(e.target.value)}
                      placeholder="Paste portrait URL or upload photo"
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 font-mono"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setEditingPhotoMember(null)}
                    className="px-4 py-2 text-xs text-slate-400 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUpdateEmployeeAvatar(editingPhotoMember.id, photoModalUrl)}
                    className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition shadow-md shadow-amber-500/20"
                  >
                    Save Photo
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab: Site Visit Camera & AI Visual Audits */}
      {activeTab === 'site_audits' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Header Hero Card */}
          <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-950 to-slate-900 border border-slate-800 shadow-xl flex flex-col md:flex-row md:items-center md:justify-between gap-5">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="h-10 w-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
                  <Camera className="w-5 h-5 stroke-[2.2]" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <span>Site Visit Camera &amp; AI Visual Audits</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                      GEMINI 4 HYDROGEN
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    Empowering site engineers &amp; clients to snap active site photos and conduct automated structural audits
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-slate-400 pt-1">
                <span className="flex items-center gap-1.5 text-slate-300">
                  <MapPin className="w-3.5 h-3.5 text-amber-400" />
                  <span>{activeProject.location || 'Bangalore, India'}</span>
                </span>
                <span>•</span>
                <span>Typology: {activeProject.projectType}</span>
                <span>•</span>
                <span className="text-emerald-400 font-semibold">
                  {activeProject.siteAudits?.length || 0} Audits Recorded
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {onOpenSiteCamera && (
                <button
                  type="button"
                  onClick={onOpenSiteCamera}
                  className="px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <Camera className="w-4 h-4" />
                  <span>Snap New Site Photo</span>
                </button>
              )}
            </div>
          </div>

          {/* Interactive Site Audit Milestone Progress Timeline */}
          <SiteAuditTimeline
            audits={activeProject.siteAudits || []}
            milestones={activeProject.milestones || []}
            projectName={activeProject.name}
            onOpenSiteCamera={onOpenSiteCamera}
          />

          {/* Audit Records List */}
          {activeProject.siteAudits && activeProject.siteAudits.length > 0 ? (
            <div className="space-y-4">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center justify-between">
                <span>Verified Inspection Log ({activeProject.siteAudits.length})</span>
                <span className="text-[10px] font-mono text-slate-400">IS 456:2000 &amp; IS 13920</span>
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeProject.siteAudits.map((audit) => (
                  <div
                    key={audit.auditId}
                    className="p-4 rounded-2xl bg-slate-950 border border-slate-800 hover:border-slate-700 transition space-y-3.5 flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          {audit.imageUrl ? (
                            <img
                              src={audit.imageUrl}
                              alt="Site Visit"
                              className="w-14 h-14 rounded-xl object-cover border border-slate-800 shrink-0"
                            />
                          ) : (
                            <div className="w-14 h-14 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-amber-400 shrink-0">
                              <Camera className="w-6 h-6" />
                            </div>
                          )}
                          <div>
                            <span className="text-[10px] font-mono text-slate-400 block">
                              {new Date(audit.timestamp).toLocaleDateString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                            <h5 className="text-sm font-bold text-white line-clamp-1">{audit.stageName}</h5>
                            <span className="text-xs text-slate-400 font-mono">
                              Quality: <strong className="text-emerald-400">{audit.qualityScore}/10</strong> • {audit.complianceGrade}
                            </span>
                          </div>
                        </div>

                        <span className="text-base font-bold font-mono text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-lg shrink-0">
                          {audit.completionPercentage}%
                        </span>
                      </div>

                      <p className="text-xs text-slate-300 leading-relaxed line-clamp-2">
                        {audit.summary}
                      </p>

                      {audit.boqMilestoneRecommendations && (
                        <div className="p-2.5 rounded-lg bg-emerald-950/30 border border-emerald-500/20 text-[11px] text-emerald-300 space-y-0.5">
                          <span className="font-semibold block text-emerald-400">
                            BOQ Milestone: {audit.boqMilestoneRecommendations.recommendedMilestone}
                          </span>
                          <span className="text-slate-300">{audit.boqMilestoneRecommendations.action}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-xs text-slate-400">
                      <span>{audit.observations?.length || 0} Observations checked</span>
                      <a
                        href={`https://wa.me/918073947241?text=${encodeURIComponent(
                          `*ALVI GROUP SITE AUDIT*\nProject: ${audit.projectName}\nStage: ${audit.stageName} (${audit.completionPercentage}%)\nScore: ${audit.qualityScore}/10\nSummary: ${audit.summary}`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-amber-400 hover:text-amber-300 font-medium flex items-center gap-1"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>WhatsApp Alvi Group</span>
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="p-8 sm:p-12 rounded-2xl bg-slate-950 border border-dashed border-slate-800 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-amber-500/10 border border-amber-500/30 mx-auto flex items-center justify-center text-amber-400">
                <Camera className="w-8 h-8" />
              </div>
              <div className="max-w-md mx-auto space-y-1.5">
                <h4 className="text-base font-bold text-white">No Site Visits Snapped Yet</h4>
                <p className="text-xs text-slate-400">
                  Open the Site Visit Camera on your phone or laptop to snap active construction photos.
                  The AI will instantly inspect structural rebar, cover blocks, shuttering, and sign off BOQ milestones!
                </p>
              </div>
              {onOpenSiteCamera && (
                <button
                  type="button"
                  onClick={onOpenSiteCamera}
                  className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition shadow-md shadow-amber-500/20 inline-flex items-center gap-2"
                >
                  <Camera className="w-4 h-4" />
                  <span>Launch Site Visit Camera</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Tab: Project Audit Log & Documents */}
      {activeTab === 'audit_files' && (
        <div className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Documents Repository */}
          <section className="lg:col-span-5 rounded-xl bg-slate-900 border border-slate-800 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <FileText className="w-4 h-4 text-amber-400" />
                  <span>Project Documents ({activeProject.files?.length || 0})</span>
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Drawings, specs, and reference sheets attached to this project
                </p>
              </div>
              <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs transition">
                <Upload className="w-3.5 h-3.5" />
                <span>Attach File</span>
                <input
                  type="file"
                  accept=".pdf,.dwg,.dxf,.xlsx,.csv,.txt,.md,.png,.jpg,.jpeg"
                  onChange={handleAttachProjectFile}
                  className="hidden"
                />
              </label>
            </div>

            {activeProject.files && activeProject.files.length > 0 ? (
              <div className="space-y-2.5">
                {activeProject.files.map((f) => (
                  <div
                    key={f.id}
                    className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white truncate">{f.name}</div>
                      <div className="text-[11px] font-mono text-slate-400 mt-0.5 tabular-nums">
                        {f.size} · {formatDate(f.uploadDate)}
                      </div>
                      {f.extractedText && (
                        <p className="text-[11px] text-slate-500 mt-1 line-clamp-2 font-mono">
                          {f.extractedText}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveProjectFile(f.id, f.name)}
                      className="p-1.5 rounded-md text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition shrink-0"
                      title={`Remove ${f.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 rounded-lg bg-slate-950 border border-dashed border-slate-800 text-center text-xs text-slate-400">
                No project files attached yet. Upload CAD drawings, PDFs, or BOQ spreadsheets above.
              </div>
            )}
          </section>

          {/* Audit Timeline & Engineering Notes */}
          <section className="lg:col-span-7 rounded-xl bg-slate-900 border border-slate-800 p-5 space-y-4">
            <div className="border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <History className="w-4 h-4 text-amber-400" />
                <span>Project Audit Trail ({auditLogs.length})</span>
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Recorded workspace updates, BOQ actions, team changes, and field notes
              </p>
            </div>

            <form onSubmit={handleAddManualLogNote} className="flex gap-2">
              <input
                type="text"
                value={manualLogNote}
                onChange={(e) => setManualLogNote(e.target.value)}
                placeholder="Log an engineering decision, site directive, or client approval..."
                className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
              />
              <button
                type="submit"
                disabled={!manualLogNote.trim()}
                className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white text-xs font-medium whitespace-nowrap transition"
              >
                Add Note
              </button>
            </form>

            {auditLogs.length > 0 ? (
              <div className="space-y-2.5 max-h-[440px] overflow-y-auto pr-1">
                {auditLogs.map((ev) => (
                  <div
                    key={ev.id}
                    className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-amber-300">{ev.action}</span>
                      <span className="text-[11px] font-mono text-slate-500 tabular-nums shrink-0">
                        {formatDate(ev.timestamp)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">{ev.details}</p>
                    <div className="text-[10px] font-mono text-slate-500">Actor: {ev.actor}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 rounded-lg bg-slate-950 border border-dashed border-slate-800 text-center text-xs text-slate-400">
                No audit events logged yet for this project.
              </div>
            )}
          </section>
        </div>
        </div>
      )}

    </div>
  );
};
