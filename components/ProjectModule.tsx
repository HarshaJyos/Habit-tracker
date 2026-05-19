import * as React from "react";
import {
  Project,
  Task,
  Dump,
  FocusSession,
  Note,
  Priority,
} from "../types";
import {
  Plus,
  Briefcase,
  Calendar,
  Clock,
  ArrowRight,
  Archive,
  RefreshCcw,
  Edit2,
  Trash2,
  X,
  CheckCircle2,
  Play,
  CheckSquare,
  Pin,
  PauseCircle,
  PlayCircle,
  Filter,
  Trophy,
  Sparkles,
} from "lucide-react";
import { NoteCard, NoteEditorModal } from "./NotesModule";

interface ProjectModuleProps {
  projects: Project[];
  tasks: Task[];
  focusSessions: FocusSession[];
  onAddProject: (project: Project) => void;
  onUpdateProject: (project: Project) => void;
  onDeleteProject: (id: string) => void;
  convertingDump?: Dump | null;
  onClearConvertingDump?: () => void;
  onConvertComplete?: () => void; // Added prop
  onArchiveProject: (id: string) => void;
  onUnarchiveProject: (id: string) => void;

  onAddTask: (task: Task) => void;
  onUpdateTask: (task: Task) => void;
  onDeleteTask: (id: string) => void;
  onStartTask: (task: Task) => void;
  onToggleTask: (id: string) => void;
  onReorder?: (projects: Project[]) => void;
}

const PROJECT_COLORS = [
  "#5FA8A3", // teal
  "#3b82f6",
  "#8b5cf6",
  "#ec4899",
  "#ef4444",
  "#f97316",
  "#f59e0b",
  "#10b981",
  "#06b6d4",
  "#111827", // dark
];

const _ProjectModule: React.FC<ProjectModuleProps> = ({
  projects,
  tasks,
  focusSessions,
  onAddProject,
  onUpdateProject,
  onDeleteProject,
  convertingDump,
  onClearConvertingDump,
  onConvertComplete,
  onArchiveProject,
  onUnarchiveProject,
  onAddTask,
  onUpdateTask,
  onDeleteTask,
  onStartTask,
  onToggleTask,
  onReorder,
}) => {
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [viewingProjectId, setViewingProjectId] = React.useState<string | null>(
    null
  );
  const [editingProjectId, setEditingProjectId] = React.useState<string | null>(
    null
  );
  const [showArchived, setShowArchived] = React.useState(false);
  const [statusFilter, setStatusFilter] = React.useState<
    "all" | "active" | "on-hold" | "completed"
  >("active");

  const [draggedProjectId, setDraggedProjectId] = React.useState<string | null>(
    null
  );

  // Form State
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [startDate, setStartDate] = React.useState("");
  const [dueDate, setDueDate] = React.useState("");
  const [color, setColor] = React.useState(PROJECT_COLORS[0]);
  const [status, setStatus] = React.useState<
    "active" | "completed" | "on-hold"
  >("active");
  const [priority, setPriority] = React.useState<Priority>("Medium");

  const activeProjects = projects.filter((p) => !p.deletedAt && !p.archivedAt);
  const archivedProjects = projects.filter((p) => !p.deletedAt && p.archivedAt);

  const currentViewProjects = showArchived ? archivedProjects : activeProjects;

  const filteredProjects = React.useMemo(() => {
    let filtered = currentViewProjects;
    if (statusFilter !== "all") {
      filtered = filtered.filter((p) => p.status === statusFilter);
    }
    return [...filtered].sort(
      (a, b) => (b.isPinned ? 1 : 0) - (a.isPinned ? 1 : 0)
    );
  }, [currentViewProjects, statusFilter]);

  React.useEffect(() => {
    if (convertingDump) {
      setTitle(convertingDump.title);
      setDescription(convertingDump.description);
      setStartDate(new Date().toISOString().split("T")[0]);
      setDueDate("");
      setEditingProjectId(null);
      setColor(PROJECT_COLORS[0]);
      setStatus("active");
      setPriority("Medium");
      setIsModalOpen(true);
    }
  }, [convertingDump]);

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setStartDate("");
    setDueDate("");
    setColor(PROJECT_COLORS[0]);
    setStatus("active");
    setPriority("Medium");
    setEditingProjectId(null);
  };

  const openModal = (project?: Project) => {
    if (project) {
      setEditingProjectId(project.id);
      setTitle(project.title);
      setDescription(project.description);
      setStartDate(new Date(project.startDate).toISOString().split("T")[0]);
      setDueDate(new Date(project.dueDate).toISOString().split("T")[0]);
      setColor(project.color);
      setStatus(project.status);
      setPriority(project.priority || "Medium");
    } else {
      resetForm();
      setStartDate(new Date().toISOString().split("T")[0]);
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    resetForm();
    if (onClearConvertingDump) onClearConvertingDump();
  };

  const handleSave = () => {
    if (!title.trim() || !startDate || !dueDate) return;

    const projectData: Partial<Project> = {
      title,
      description,
      startDate: new Date(startDate).getTime(),
      dueDate: new Date(dueDate).getTime(),
      color,
      status,
      priority,
    };

    if (editingProjectId) {
      const existing = projects.find((p) => p.id === editingProjectId);
      if (existing) onUpdateProject({ ...existing, ...projectData });
    } else {
      const newProject: Project = {
        id: Date.now().toString(),
        createdAt: Date.now(),
        notes: [],
        ...(projectData as any),
      };
      onAddProject(newProject);
    }

    if (convertingDump && onConvertComplete) {
      onConvertComplete();
    }

    closeModal();
  };

  const handleTogglePin = (e: React.MouseEvent, project: Project) => {
    e.stopPropagation();
    onUpdateProject({ ...project, isPinned: !project.isPinned });
  };

  const handleCycleStatus = (e: React.MouseEvent, project: Project) => {
    e.stopPropagation();
    let nextStatus: "active" | "completed" | "on-hold" = "active";
    if (project.status === "active") nextStatus = "completed";
    else if (project.status === "completed") nextStatus = "on-hold";
    else nextStatus = "active";
    onUpdateProject({ ...project, status: nextStatus });
  };

  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggedProjectId(id);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    if (!draggedProjectId || draggedProjectId === targetId || !onReorder)
      return;

    const allProjects = [...projects];
    const fromIndex = allProjects.findIndex((r) => r.id === draggedProjectId);
    const toIndex = allProjects.findIndex((r) => r.id === targetId);

    if (fromIndex !== -1 && toIndex !== -1) {
      const [moved] = allProjects.splice(fromIndex, 1);
      allProjects.splice(toIndex, 0, moved);
      onReorder(allProjects);
    }
    setDraggedProjectId(null);
  };

  const getProjectStats = (projectId: string) => {
    const projectTasks = tasks.filter(
      (t) => t.projectId === projectId && !t.deletedAt
    );
    const totalTasks = projectTasks.length;
    const completedTasks = projectTasks.filter((t) => t.isCompleted).length;
    const progress =
      totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
    let totalSeconds = 0;
    projectTasks.forEach((task) => {
      const taskSessions = focusSessions.filter(
        (s) => s.routineId === `task-${task.id}`
      );
      totalSeconds += taskSessions.reduce(
        (acc, s) => acc + s.durationSeconds,
        0
      );
    });
    return { totalTasks, completedTasks, progress, totalSeconds };
  };

  const formatDuration = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    if (h > 0) return `${h}h ${m}m`;
    return `${m}m`;
  };

  const getPriorityColor = (p: Priority) => {
    if (p === "High") return "bg-red-500";
    if (p === "Medium") return "bg-orange-500";
    return "bg-blue-500";
  };

  if (viewingProjectId) {
    const project = projects.find((p) => p.id === viewingProjectId);
    if (project) {
      return (
        <ProjectDetailView
          project={project}
          tasks={tasks.filter(
            (t) => t.projectId === project.id && !t.deletedAt
          )}
          onBack={() => setViewingProjectId(null)}
          onAddTask={onAddTask}
          onUpdateTask={onUpdateTask}
          onDeleteTask={onDeleteTask}
          onStartTask={onStartTask}
          onToggleTask={onToggleTask}
          onUpdateProject={onUpdateProject}
          stats={getProjectStats(project.id)}
          onArchiveProject={onArchiveProject}
        />
      );
    }
  }

  return (
    <div className="w-full h-full p-6 md:p-8 overflow-y-auto no-scrollbar pb-24 bg-white">
      <div className="flex flex-col gap-6 border-b border-gray-100 pb-6 mb-8 bg-white z-10">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#5FA8A3] rounded-loah flex items-center justify-center text-white shadow-md">
              <Briefcase size={20} />
            </div>
            <div>
              <h2 className="text-xl font-black text-[#2F4858] tracking-wider leading-none">
                Projects
              </h2>
              {showArchived ? (
                <span className="text-[9px] font-black text-orange-500 bg-orange-50 px-2 py-0.5 rounded-full uppercase tracking-wider mt-1 inline-block">
                  Archived Projects
                </span>
              ) : (
                <p className="text-xs text-gray-500 mt-1 font-medium">
                  Track dynamic project milestones and associated focus logs.
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowArchived(!showArchived)}
              className={`p-2 rounded-loah transition-all ${
                showArchived
                  ? "bg-orange-100 text-orange-600"
                  : "text-gray-400 hover:text-gray-600 hover:bg-[#F5F7F6]"
              }`}
              title={showArchived ? "View Active" : "View Archive"}
            >
              <Archive size={18} />
            </button>
            <button
              onClick={() => openModal()}
              className="bg-[#5FA8A3] hover:bg-[#5FA8A3]/90 text-white px-4 py-2.5 rounded-loah font-bold shadow-md transition-all flex items-center gap-2 text-xs active:scale-95"
            >
              <Plus size={18} />{" "}
              <span>New Project</span>
            </button>
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {["all", "active", "on-hold", "completed"].map((filter) => (
            <button
              key={filter}
              onClick={() => setStatusFilter(filter as any)}
              className={`px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-wider transition-all whitespace-nowrap ${
                statusFilter === filter
                  ? "bg-black text-white"
                  : "bg-[#F5F7F6] text-gray-500 hover:bg-gray-200"
              }`}
            >
              {filter.replace("-", " ")}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredProjects.map((project) => {
          const { totalTasks, completedTasks, progress, totalSeconds } =
            getProjectStats(project.id);
          const isOverdue = Date.now() > project.dueDate && progress < 100;

          return (
            <div
              key={project.id}
              draggable={!showArchived}
              onDragStart={(e) => handleDragStart(e, project.id)}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, project.id)}
              onClick={() => setViewingProjectId(project.id)}
              className={`bg-white border rounded-loah-xl p-6 hover:shadow-md transition-all group cursor-pointer relative overflow-hidden ${
                project.isPinned
                  ? "border-black ring-1 ring-black shadow-sm"
                  : "border-gray-200 hover:border-[#5FA8A3]/50"
              }`}
            >
              <div
                className="absolute top-0 left-0 w-1.5 h-full"
                style={{ backgroundColor: project.color }}
              ></div>
              <div className="flex justify-between items-start mb-4 pl-2">
                <div>
                  <h3 className="text-base font-black text-[#2F4858] leading-tight mb-1.5 flex items-center gap-2">
                    {project.title}
                    <div
                      className={`w-2 h-2 rounded-full ${getPriorityColor(
                        project.priority
                      )}`}
                      title={`Priority: ${project.priority}`}
                    ></div>
                  </h3>
                  <button
                    onClick={(e) => handleCycleStatus(e, project)}
                    className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded border flex items-center gap-1 transition-all hover:opacity-85 active:scale-95 ${
                      project.status === "completed"
                        ? "bg-green-50 text-green-600 border-green-100"
                        : project.status === "on-hold"
                        ? "bg-amber-50 text-amber-600 border-amber-100"
                        : "bg-gray-50 text-gray-500 border-gray-100"
                    }`}
                    title="Click to cycle status"
                  >
                    {project.status === "completed" && (
                      <CheckCircle2 size={10} />
                    )}
                    {project.status === "on-hold" && <PauseCircle size={10} />}
                    {project.status === "active" && <PlayCircle size={10} />}
                    {project.status}
                  </button>
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={(e) => handleTogglePin(e, project)}
                    className={`p-1.5 hover:bg-gray-100 rounded transition-colors ${
                      project.isPinned
                        ? "text-black"
                        : "text-gray-400 hover:text-black"
                    }`}
                  >
                    <Pin
                      size={14}
                      fill={project.isPinned ? "currentColor" : "none"}
                    />
                  </button>
                  {showArchived ? (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onUnarchiveProject(project.id);
                      }}
                      className="p-1.5 hover:bg-gray-100 rounded text-gray-400 hover:text-black"
                    >
                      <RefreshCcw size={14} />
                    </button>
                  ) : (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onArchiveProject(project.id);
                      }}
                      className="p-1.5 hover:bg-gray-100 rounded text-gray-400 hover:text-black"
                    >
                      <Archive size={14} />
                    </button>
                  )}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      openModal(project);
                    }}
                    className="p-1.5 hover:bg-gray-100 rounded text-gray-400 hover:text-black"
                  >
                    <Edit2 size={14} />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteProject(project.id);
                    }}
                    className="p-1.5 hover:bg-red-50 rounded text-gray-400 hover:text-red-500"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
              <p className="text-xs text-gray-500 mb-6 pl-2 line-clamp-2 min-h-[2.5em] font-light leading-relaxed">
                {project.description || "No description provided."}
              </p>
              <div className="space-y-4 pl-2 border-t border-gray-50 pt-4">
                <div>
                  <div className="flex justify-between items-end mb-1">
                    <span className="text-[9px] font-black text-gray-400 uppercase">
                      Progress
                    </span>
                    <span className="text-[10px] font-bold text-gray-700 flex items-center gap-1.5">
                      <span>
                        {completedTasks}/{totalTasks} Tasks
                      </span>
                      <span className="text-gray-300">|</span>
                      <span>{progress}%</span>
                    </span>
                  </div>
                  <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${progress}%`,
                        backgroundColor: project.color,
                      }}
                    ></div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4 pt-2">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1 text-gray-400 text-[10px] font-black uppercase">
                      <Calendar size={12} />
                      <span>Due Date</span>
                    </div>
                    <span
                      className={`text-xs font-bold ${
                        isOverdue ? "text-red-500 font-black animate-pulse" : "text-gray-800"
                      }`}
                    >
                      {new Date(project.dueDate).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-1 text-gray-400 text-[10px] font-black uppercase">
                      <Clock size={12} />
                      <span>Time Spent</span>
                    </div>
                    <span className="text-xs font-bold text-gray-800">
                      {formatDuration(totalSeconds)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {filteredProjects.length === 0 && (
          <div className="col-span-full py-20 text-center text-gray-400 border-2 border-dashed border-gray-100 rounded-loah-xl">
            <Filter size={32} className="mx-auto mb-3 opacity-20 text-[#5FA8A3]" />
            <p className="text-xs font-medium">No projects found in this view.</p>
          </div>
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-loah-xl w-full max-w-lg shadow-2xl flex flex-col">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50 rounded-t-loah-xl">
              <h2 className="text-xs font-black text-gray-500 uppercase tracking-widest">
                {editingProjectId ? "Edit Project" : "New Project"}
              </h2>
              <button
                onClick={closeModal}
                className="p-1.5 hover:bg-gray-200 rounded-full text-gray-400 hover:text-black transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">
                  Project Title
                </label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-[#F5F7F6] border border-gray-200 rounded-loah px-4 py-2 focus:outline-none focus:border-black text-xs font-medium"
                  placeholder="e.g. Website Redesign"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">
                  Description
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-[#F5F7F6] border border-gray-200 rounded-loah px-4 py-2 focus:outline-none focus:border-black min-h-[80px] resize-none text-xs font-medium"
                  placeholder="Goals, scope, etc."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">
                    Priority
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as Priority)}
                    className="w-full bg-[#F5F7F6] border border-gray-200 rounded-loah px-4 py-2 focus:outline-none focus:border-black text-xs font-bold"
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as any)}
                    className="w-full bg-[#F5F7F6] border border-gray-200 rounded-loah px-4 py-2 focus:outline-none focus:border-black text-xs font-bold"
                  >
                    <option value="active">Active</option>
                    <option value="on-hold">On Hold</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full bg-[#F5F7F6] border border-gray-200 rounded-loah px-4 py-2 focus:outline-none focus:border-black text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full bg-[#F5F7F6] border border-gray-200 rounded-loah px-4 py-2 focus:outline-none focus:border-black text-xs font-bold"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                  Color Theme
                </label>
                <div className="flex flex-wrap gap-2">
                  {PROJECT_COLORS.map((c) => (
                    <button
                      key={c}
                      onClick={() => setColor(c)}
                      className={`w-8 h-8 rounded-full transition-transform hover:scale-110 ${
                        color === c
                          ? "ring-2 ring-offset-2 ring-[#5FA8A3] scale-110"
                          : ""
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            </div>
            <div className="p-4 border-t border-gray-100 bg-gray-50/50 rounded-b-loah-xl flex justify-end gap-3">
              <button
                onClick={closeModal}
                className="px-5 py-2 text-xs font-bold text-gray-500 hover:bg-gray-200 rounded-loah transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                className="px-6 py-2 text-xs font-bold bg-[#5FA8A3] text-white rounded-loah hover:bg-[#5FA8A3]/90 shadow-md transition-all"
              >
                Save Project
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const ProjectDetailView: React.FC<{
  project: Project;
  tasks: Task[];
  stats: {
    totalTasks: number;
    completedTasks: number;
    progress: number;
    totalSeconds: number;
  };
  onBack: () => void;
  onAddTask: (task: Task) => void;
  onUpdateTask: (task: Task) => void;
  onDeleteTask: (id: string) => void;
  onStartTask: (task: Task) => void;
  onToggleTask: (id: string) => void;
  onUpdateProject: (project: Project) => void;
  onArchiveProject: (id: string) => void;
}> = ({
  project,
  tasks,
  stats,
  onBack,
  onAddTask,
  onUpdateTask,
  onDeleteTask,
  onStartTask,
  onToggleTask,
  onUpdateProject,
  onArchiveProject,
}) => {
  const [activeTab, setActiveTab] = React.useState<"tasks" | "notes">("tasks");
  const [newTaskTitle, setNewTaskTitle] = React.useState("");

  // Celebratory Overlay States
  const [isCelebrationOpen, setIsCelebrationOpen] = React.useState(false);
  const [hasShownCelebration, setHasShownCelebration] = React.useState(false);

  // Trigger celebration once completed
  React.useEffect(() => {
    if (
      stats.progress === 100 &&
      stats.totalTasks > 0 &&
      !hasShownCelebration &&
      project.status !== "completed"
    ) {
      setHasShownCelebration(true);
      setIsCelebrationOpen(true);
      // Auto complete status
      onUpdateProject({ ...project, status: "completed" });
    }
  }, [stats.progress, stats.totalTasks]);

  // Note State
  const [isNoteModalOpen, setIsNoteModalOpen] = React.useState(false);
  const [editingNoteId, setEditingNoteId] = React.useState<string | null>(null);
  const [initialNoteData, setInitialNoteData] = React.useState<
    Partial<Note> | undefined
  >(undefined);

  const projectNotes = React.useMemo(() => {
    return (project.notes || []).sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      return b.updatedAt - a.updatedAt;
    });
  }, [project.notes]);

  const handleQuickAddTask = () => {
    if (!newTaskTitle.trim()) return;
    const newTask: Task = {
      id: Date.now().toString(),
      title: newTaskTitle,
      isCompleted: false,
      priority: "Medium",
      category: "Work",
      projectId: project.id,
      createdAt: Date.now(),
      duration: 30,
    };
    onAddTask(newTask);
    setNewTaskTitle("");
  };

  const handleSaveNote = (noteData: Partial<Note>) => {
    let updatedNotes = project.notes ? [...project.notes] : [];

    if (editingNoteId) {
      updatedNotes = updatedNotes.map((n) =>
        n.id === editingNoteId
          ? { ...n, ...noteData, updatedAt: Date.now() }
          : n
      );
    } else {
      const newNote: Note = {
        id: Date.now().toString(),
        createdAt: Date.now(),
        updatedAt: Date.now(),
        items: [],
        images: [],
        type: "text",
        isPinned: false,
        color: "#ffffff",
        title: "",
        content: "",
        ...noteData,
      };
      updatedNotes.push(newNote);
    }
    onUpdateProject({ ...project, notes: updatedNotes });
    closeNoteModal();
  };

  const handleDeleteNote = (noteId: string) => {
    const updatedNotes = (project.notes || []).filter((n) => n.id !== noteId);
    onUpdateProject({ ...project, notes: updatedNotes });
  };

  const handleToggleNoteItem = (noteId: string, itemId: string) => {
    const note = project.notes?.find((n) => n.id === noteId);
    if (note && note.items) {
      const updatedItems = note.items.map((i) =>
        i.id === itemId ? { ...i, isDone: !i.isDone } : i
      );
      const updatedNote = { ...note, items: updatedItems };
      const updatedNotes = project.notes!.map((n) =>
        n.id === noteId ? updatedNote : n
      );
      onUpdateProject({ ...project, notes: updatedNotes });
    }
  };

  const handleTogglePin = (e: React.MouseEvent, note: Note) => {
    e.stopPropagation();
    const updatedNotes = (project.notes || []).map((n) =>
      n.id === note.id ? { ...n, isPinned: !n.isPinned } : n
    );
    onUpdateProject({ ...project, notes: updatedNotes });
  };

  const openNoteModal = (note?: Note) => {
    if (note) {
      setEditingNoteId(note.id);
      setInitialNoteData(note);
    } else {
      setEditingNoteId(null);
      setInitialNoteData(undefined);
    }
    setIsNoteModalOpen(true);
  };

  const closeNoteModal = () => {
    setIsNoteModalOpen(false);
    setEditingNoteId(null);
    setInitialNoteData(undefined);
  };

  const pendingTasks = tasks.filter((t) => !t.isCompleted);
  const completedTasks = tasks.filter((t) => t.isCompleted);

  return (
    <div className="w-full h-full flex flex-col bg-white animate-fade-in overflow-hidden relative">
      <div className="px-8 py-6 border-b border-gray-100 bg-gray-50/50 flex-shrink-0">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-gray-500 hover:text-black mb-4 font-bold text-xs transition-colors"
        >
          <ArrowRight size={16} className="rotate-180 text-[#5FA8A3]" /> Back to Projects
        </button>
        <div className="flex flex-col md:flex-row justify-between md:items-end gap-6">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-xl md:text-3xl font-black text-[#2F4858] leading-none">
                {project.title}
              </h1>
              <span
                className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                  project.status === "completed"
                    ? "bg-green-50 text-green-600 border-green-200"
                    : "bg-white text-gray-500 border-gray-200"
                }`}
              >
                {project.status}
              </span>
            </div>
            <p className="text-xs text-gray-500 font-light max-w-xl leading-relaxed">{project.description}</p>
            <div className="flex items-center gap-6 mt-6 text-xs font-bold text-gray-500">
              <div className="flex items-center gap-2">
                <Calendar size={14} className="text-[#5FA8A3]" />
                <span>
                  {new Date(project.startDate).toLocaleDateString()} -{" "}
                  {new Date(project.dueDate).toLocaleDateString()}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Clock size={14} className="text-[#5FA8A3]" />
                <span>{(stats.totalSeconds / 3600).toFixed(1)}h Active focus</span>
              </div>
            </div>
          </div>
          <div className="w-full md:w-64 border-t border-gray-100 md:border-none pt-4 md:pt-0">
            <div className="flex justify-between text-[9px] font-black text-gray-400 uppercase mb-2">
              <span>Progress</span>
              <span>{stats.progress}%</span>
            </div>
            <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full transition-all duration-500"
                style={{
                  width: `${stats.progress}%`,
                  backgroundColor: project.color,
                }}
              ></div>
            </div>
            <p className="text-right text-[10px] text-gray-400 mt-1 font-bold">
              {stats.completedTasks}/{stats.totalTasks} Tasks Completed
            </p>
          </div>
        </div>
      </div>

      <div className="flex px-8 border-b border-gray-100 shrink-0">
        <button
          onClick={() => setActiveTab("tasks")}
          className={`px-6 py-3 text-xs font-black uppercase tracking-widest border-b-2 transition-colors ${
            activeTab === "tasks"
              ? "border-black text-black font-black"
              : "border-transparent text-gray-400 hover:text-gray-600"
          }`}
        >
          Tasks
        </button>
        <button
          onClick={() => setActiveTab("notes")}
          className={`px-6 py-3 text-xs font-black uppercase tracking-widest border-b-2 transition-colors ${
            activeTab === "notes"
              ? "border-black text-black font-black"
              : "border-transparent text-gray-400 hover:text-gray-600"
          }`}
        >
          Notes
        </button>
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar p-6 md:p-8 bg-white">
        <div className="max-w-3xl mx-auto pb-20">
          {activeTab === "tasks" && (
            <>
              <div className="flex gap-2 mb-8">
                <div className="flex-1 relative">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                    <Plus size={18} />
                  </div>
                  <input
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleQuickAddTask()}
                    placeholder="Add a milestone task..."
                    className="w-full pl-12 pr-4 py-3 bg-[#F5F7F6] border border-gray-200 rounded-loah focus:outline-none focus:border-black focus:bg-white transition-all text-xs font-medium"
                  />
                </div>
                <button
                  onClick={handleQuickAddTask}
                  disabled={!newTaskTitle.trim()}
                  className="bg-black text-white px-6 rounded-loah text-xs font-bold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-800 transition-colors"
                >
                  Add
                </button>
              </div>
              <div className="space-y-3 mb-8">
                <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-4">
                  Active Tasks
                </h3>
                {pendingTasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex items-center gap-4 p-4 border border-gray-100 rounded-loah-xl hover:shadow-sm transition-all group bg-white"
                  >
                    <button
                      onClick={() => onToggleTask(task.id)}
                      className="text-gray-300 hover:text-black transition-colors"
                    >
                      <div className="w-5 h-5 border-2 border-current rounded-md"></div>
                    </button>
                    <div className="flex-1">
                      <span className="text-xs font-bold text-[#2F4858]">
                        {task.title}
                      </span>
                      <div className="flex items-center gap-3 mt-1.5 text-[9px] font-black uppercase text-gray-400">
                        <span>
                          {task.priority} Priority
                        </span>
                        <span className="text-gray-300">|</span>
                        <span>{task.duration}m estimate</span>
                      </div>
                    </div>
                    <div className="opacity-0 group-hover:opacity-100 flex gap-2 transition-opacity">
                      <button
                        onClick={() => onStartTask(task)}
                        className="p-2 hover:bg-black hover:text-white rounded-loah text-gray-400 transition-colors"
                        title="Focus"
                      >
                        <Play size={14} fill="currentColor" />
                      </button>
                      <button
                        onClick={() => onDeleteTask(task.id)}
                        className="p-2 hover:bg-red-50 hover:text-red-500 rounded-loah text-gray-400 transition-colors"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
                {pendingTasks.length === 0 && (
                  <p className="text-gray-400 italic text-xs">
                    No active tasks.
                  </p>
                )}
              </div>
              {completedTasks.length > 0 && (
                <div className="space-y-3 opacity-60 hover:opacity-100 transition-opacity">
                  <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-4">
                    Completed
                  </h3>
                  {completedTasks.map((task) => (
                    <div
                      key={task.id}
                      className="flex items-center gap-4 p-3 border border-gray-100 rounded-loah-xl bg-gray-50"
                    >
                      <button
                        onClick={() => onToggleTask(task.id)}
                        className="text-gray-400"
                      >
                        <CheckSquare size={18} />
                      </button>
                      <span className="text-xs font-medium text-gray-500 line-through flex-1">
                        {task.title}
                      </span>
                      <button
                        onClick={() => onDeleteTask(task.id)}
                        className="p-2 hover:bg-red-50 hover:text-red-500 rounded-loah text-gray-300 transition-colors"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {activeTab === "notes" && (
            <div>
              <button
                onClick={() => openNoteModal()}
                className="mb-6 w-full border-2 border-dashed border-gray-200 rounded-loah-xl p-4 text-gray-400 font-bold hover:border-black hover:text-black hover:bg-gray-50 transition-all flex items-center justify-center gap-2 text-xs"
              >
                <Plus size={18} /> Add Project Note
              </button>
              <div className="columns-1 sm:columns-2 gap-4 space-y-4">
                {projectNotes.map((note) => (
                  <NoteCard
                    key={note.id}
                    note={note}
                    onClick={() => openNoteModal(note)}
                    onPin={(e) => handleTogglePin(e, note)}
                    onDelete={(e) => {
                      e.stopPropagation();
                      handleDeleteNote(note.id);
                    }}
                    onToggleItem={handleToggleNoteItem}
                  />
                ))}
                {projectNotes.length === 0 && (
                  <p className="text-center col-span-full text-gray-400 py-10 italic text-xs">
                    No private notes for this project yet.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Celebratory Completion Overlay / Modal */}
      {isCelebrationOpen && (
        <div className="fixed inset-0 z-[200] bg-zinc-950/90 backdrop-blur-md flex items-center justify-center p-6 animate-fade-in">
          <div className="bg-white border border-gray-100 rounded-2xl w-full max-w-sm p-8 shadow-2xl flex flex-col text-center space-y-6 animate-in zoom-in-95 duration-200">
            <div className="flex flex-col items-center">
              <div className="w-16 h-16 bg-yellow-50 text-yellow-600 rounded-full flex items-center justify-center mb-4">
                <Trophy size={36} className="animate-bounce" />
              </div>
              <h2 className="text-xl font-black text-[#2F4858] flex items-center gap-1.5">
                Goal Accomplished! <Sparkles size={18} className="text-yellow-400 animate-pulse" />
              </h2>
              <p className="text-xs text-gray-500 font-light mt-1.5 leading-relaxed">
                Superb momentum! You completed 100% of the milestone milestones planned for <strong className="text-black">{project.title}</strong>.
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <button
                onClick={() => {
                  onArchiveProject(project.id);
                  setIsCelebrationOpen(false);
                  onBack();
                }}
                className="w-full py-2.5 text-xs font-bold text-white bg-black hover:bg-gray-800 rounded-xl transition-all shadow-md active:scale-95 flex items-center justify-center gap-1.5"
              >
                <Archive size={14} /> Archive Project
              </button>
              <button
                onClick={() => setIsCelebrationOpen(false)}
                className="w-full py-2.5 text-xs font-bold text-gray-500 hover:bg-gray-100 rounded-xl transition-all"
              >
                Keep in Active List
              </button>
            </div>
          </div>
        </div>
      )}

      {isNoteModalOpen && (
        <NoteEditorModal
          initialNote={initialNoteData}
          onSave={handleSaveNote}
          onClose={closeNoteModal}
          titleLabel={editingNoteId ? "Edit Project Note" : "New Project Note"}
        />
      )}
    </div>
  );
};
export const ProjectModule = React.memo(_ProjectModule);
export default ProjectModule;
