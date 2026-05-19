import * as React from "react";
import {
  Task,
  Priority,
  Subtask,
  Dump,
  Project,
  RecurrenceConfig,
  Reminder,
} from "../types";
import {
  Plus,
  Trash2,
  Play,
  CheckSquare,
  Calendar,
  Clock,
  List,
  X,
  Palette,
  Archive,
  Briefcase,
  CalendarClock,
  Search,
  ListTodo,
  ArrowUpAZ,
  ArrowDown01,
  AlertCircle,
  ChevronDown,
  ChevronRight,
  LayoutGrid,
  Check,
  RefreshCw,
  MoreVertical,
  CheckSquare2,
} from "lucide-react";
import { useToast } from "../hooks/useToast";

interface TaskModuleProps {
  tasks: Task[];
  projects?: Project[];
  onAddTask: (task: Task) => void;
  onUpdateTask: (task: Task) => void;
  onDeleteTask: (id: string) => void;
  onStartTask?: (task: Task) => void;
  onToggleTask?: (id: string) => void;
  convertingDump?: Dump | null;
  onClearConvertingDump?: () => void;
  onConvertComplete?: () => void;
  onArchiveTask: (id: string) => void;
  onUnarchiveTask: (id: string) => void;
  autoTrigger?: boolean;
  onAutoTriggerHandled?: () => void;
}

type GroupingMode = "date" | "priority" | "project";
type SortMode = "time" | "priority" | "alpha";
type ViewMode = "list" | "board";

const TASK_COLORS = [
  "#ef4444",
  "#f97316",
  "#f59e0b",
  "#10b981",
  "#06b6d4",
  "#3b82f6",
  "#8b5cf6",
  "#ec4899",
  "#64748b",
  "#111827",
];

const _TaskModule: React.FC<TaskModuleProps> = ({
  tasks,
  projects = [],
  onAddTask,
  onUpdateTask,
  onDeleteTask,
  onStartTask,
  onToggleTask,
  convertingDump,
  onClearConvertingDump,
  onConvertComplete,
  onArchiveTask,
  onUnarchiveTask,
  autoTrigger,
  onAutoTriggerHandled,
}) => {
  const { toast } = useToast();

  // Modal State
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [editingTaskId, setEditingTaskId] = React.useState<string | null>(null);

  // View State
  const [viewMode, setViewMode] = React.useState<ViewMode>("list");
  const [grouping, setGrouping] = React.useState<GroupingMode>("date");
  const [sortBy, setSortBy] = React.useState<SortMode>("time");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [showArchived, setShowArchived] = React.useState(false);
  const [showCompleted, setShowCompleted] = React.useState(false);
  const [expandedGroups, setExpandedGroups] = React.useState<
    Record<string, boolean>
  >({});

  // Form State
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [priority, setPriority] = React.useState<Priority>("Medium");
  const [category, setCategory] = React.useState("Personal");
  const [duration, setDuration] = React.useState("30");
  const [projectId, setProjectId] = React.useState<string>("");
  const [subtasks, setSubtasks] = React.useState<Subtask[]>([]);
  const [subtaskInput, setSubtaskInput] = React.useState("");
  const [selectedColor, setSelectedColor] = React.useState(TASK_COLORS[5]);
  const [showColorPicker, setShowColorPicker] = React.useState(false);
  const [scheduledDate, setScheduledDate] = React.useState("");
  const [scheduledTime, setScheduledTime] = React.useState("");

  // Recurrence State
  const [isRecurring, setIsRecurring] = React.useState(false);
  const [recurrenceType, setRecurrenceType] = React.useState<
    "daily" | "weekly" | "monthly" | "specific_days"
  >("daily");
  const [recurrenceInterval, setRecurrenceInterval] = React.useState(1);
  const [recurrenceInstances, setRecurrenceInstances] = React.useState(5);
  const [recurrenceDays, setRecurrenceDays] = React.useState<number[]>([]);

  // Reminder State
  const [reminders, setReminders] = React.useState<Reminder[]>([]);
  const [newReminderOffset, setNewReminderOffset] = React.useState(15);

  // Batch actions state
  const [selectedTaskIds, setSelectedTaskIds] = React.useState<Set<string>>(new Set());
  const [batchActionMenuOpen, setBatchActionMenuOpen] = React.useState<string | null>(null);

  // Recurring series prompt state
  const [recurrencePrompt, setRecurrencePrompt] = React.useState<{
    isOpen: boolean;
    taskId: string;
    actionType: "delete" | "complete" | "edit";
    taskData?: any;
  } | null>(null);

  // Filter Tasks
  const activeTasks = tasks.filter((t) => !t.deletedAt && !t.archivedAt);
  const archivedTasks = tasks.filter((t) => !t.deletedAt && t.archivedAt);

  let visibleTasks: Task[] = [];
  if (showArchived) {
    visibleTasks = archivedTasks;
  } else if (showCompleted) {
    visibleTasks = activeTasks.filter((t) => t.isCompleted);
  } else {
    visibleTasks = activeTasks.filter((t) => !t.isCompleted);
  }

  const availableProjects = projects.filter(
    (p) => !p.deletedAt && !p.archivedAt
  );

  // --- Initialization Effects ---
  React.useEffect(() => {
    if (convertingDump) {
      setTitle(convertingDump.title);
      setDescription(convertingDump.description);
      setEditingTaskId(null);
      setPriority("Medium");
      setCategory("Personal");
      setDuration("30");
      setProjectId("");
      setSubtasks([]);
      setSelectedColor(TASK_COLORS[5]);
      setScheduledDate("");
      setScheduledTime("");
      setIsModalOpen(true);
    }
  }, [convertingDump]);

  React.useEffect(() => {
    if (autoTrigger) {
      openModal();
      if (onAutoTriggerHandled) onAutoTriggerHandled();
    }
  }, [autoTrigger, onAutoTriggerHandled]);

  // --- Form Handlers ---
  const openModal = (task?: Task, defaultDate?: string) => {
    if (task) {
      setEditingTaskId(task.id);
      setTitle(task.title);
      setDescription(task.description || "");
      setPriority(task.priority);
      setCategory(task.category);
      setDuration(task.duration?.toString() || "30");
      setProjectId(task.projectId || "");
      setSubtasks(task.subtasks || []);
      setSelectedColor(task.color || TASK_COLORS[5]);
      if (task.startTime) {
        const d = new Date(task.startTime);
        setScheduledDate(d.toISOString().split("T")[0]);
        setScheduledTime(
          d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
        );
      } else {
        setScheduledDate("");
        setScheduledTime("");
      }
      if (task.recurrence) {
        setIsRecurring(true);
        setRecurrenceType(task.recurrence.type);
        setRecurrenceInterval(task.recurrence.interval);
        setRecurrenceInstances(task.recurrence.instancesToGenerate || 5);
        setRecurrenceDays(task.recurrence.daysOfWeek || []);
      } else {
        setIsRecurring(false);
      }
      setReminders(task.reminders || []);
    } else {
      setEditingTaskId(null);
      resetForm();
      if (defaultDate) setScheduledDate(defaultDate);
      setSelectedColor(
        TASK_COLORS[Math.floor(Math.random() * TASK_COLORS.length)]
      );
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    resetForm();
    if (onClearConvertingDump) onClearConvertingDump();
  };

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setPriority("Medium");
    setCategory("Personal");
    setDuration("30");
    setSubtasks([]);
    setSubtaskInput("");
    setShowColorPicker(false);
    setProjectId("");
    setScheduledDate("");
    setScheduledTime("");
    setIsRecurring(false);
    setRecurrenceType("daily");
    setRecurrenceInterval(1);
    setRecurrenceInstances(5);
    setRecurrenceDays([]);
    setReminders([]);
  };

  const handleSave = () => {
    if (!title.trim()) return;

    let startTime: number | undefined = undefined;
    if (scheduledDate) {
      const d = new Date(scheduledDate);
      if (scheduledTime) {
        const [h, m] = scheduledTime.split(":").map(Number);
        d.setHours(h, m);
      } else {
        d.setHours(9, 0);
      }
      startTime = d.getTime();
    }

    const recurrence: RecurrenceConfig | undefined = isRecurring
      ? {
          type: recurrenceType,
          interval: recurrenceInterval,
          daysOfWeek:
            recurrenceType === "specific_days" ? recurrenceDays : undefined,
          instancesToGenerate: recurrenceInstances,
        }
      : undefined;

    const taskData: Partial<Task> = {
      title,
      description,
      priority,
      category,
      duration: parseInt(duration) || 30,
      projectId: projectId || undefined,
      subtasks,
      color: selectedColor,
      startTime,
      recurrence,
      reminders,
    };

    if (editingTaskId) {
      const existing = tasks.find((t) => t.id === editingTaskId);
      if (existing) {
        if (existing.seriesId) {
          // Trigger series edit prompt
          setRecurrencePrompt({
            isOpen: true,
            taskId: existing.id,
            actionType: "edit",
            taskData: { ...existing, ...taskData }
          });
        } else {
          onUpdateTask({ ...existing, ...taskData });
        }
      }
    } else {
      const newTask: Task = {
        id: Date.now().toString(),
        isCompleted: false,
        createdAt: Date.now(),
        color: selectedColor,
        title,
        priority,
        category,
        description,
        duration: parseInt(duration) || 30,
        subtasks,
        projectId: projectId || undefined,
        startTime,
        recurrence,
        reminders,
      };
      onAddTask(newTask);
    }

    // Auto-delete brain dump after conversion
    if (convertingDump && onConvertComplete) {
      onConvertComplete();
    }

    setIsModalOpen(false);
    resetForm();
  };

  const addSubtask = () => {
    if (!subtaskInput.trim()) return;
    setSubtasks([
      ...subtasks,
      {
        id: Date.now().toString() + Math.random(),
        title: subtaskInput,
        isCompleted: false,
      },
    ]);
    setSubtaskInput("");
  };

  const toggleSubtask = (id: string) =>
    setSubtasks(
      subtasks.map((s) =>
        s.id === id ? { ...s, isCompleted: !s.isCompleted } : s
      )
    );
  const removeSubtask = (id: string) =>
    setSubtasks(subtasks.filter((s) => s.id !== id));
  const addReminder = () =>
    setReminders([
      ...reminders,
      {
        id: Date.now().toString(),
        timeOffset: newReminderOffset,
        type: "notification",
      },
    ]);
  const removeReminder = (id: string) =>
    setReminders(reminders.filter((r) => r.id !== id));

  // --- Recurrence Series actions ---
  const handleRecurrencePromptResolve = (target: "single" | "future") => {
    if (!recurrencePrompt) return;
    const { taskId, actionType, taskData } = recurrencePrompt;
    const targetTask = tasks.find(t => t.id === taskId);
    if (!targetTask) return;

    if (actionType === "delete") {
      if (target === "single") {
        onDeleteTask(taskId);
      } else {
        // Delete all future tasks in series (same seriesId, higher scheduled date)
        tasks.filter(t => t.seriesId === targetTask.seriesId && t.startTime && targetTask.startTime && t.startTime >= targetTask.startTime)
          .forEach(t => onDeleteTask(t.id));
      }
    } else if (actionType === "complete") {
      if (target === "single") {
        onToggleTask && onToggleTask(taskId);
      } else {
        // Complete all future tasks in series
        tasks.filter(t => t.seriesId === targetTask.seriesId && t.startTime && targetTask.startTime && t.startTime >= targetTask.startTime)
          .forEach(t => onUpdateTask({ ...t, isCompleted: true, completedAt: Date.now() }));
      }
    } else if (actionType === "edit" && taskData) {
      if (target === "single") {
        onUpdateTask(taskData);
      } else {
        // Edit all future instances
        tasks.filter(t => t.seriesId === targetTask.seriesId && t.startTime && targetTask.startTime && t.startTime >= targetTask.startTime)
          .forEach(t => onUpdateTask({ ...t, ...taskData, startTime: t.startTime })); // Maintain original date offset
      }
    }
    setRecurrencePrompt(null);
  };

  // --- Grouping Logic ---
  const getTaskDateCategory = (timestamp?: number) => {
    if (!timestamp) return "no_date";
    const date = new Date(timestamp);
    const now = new Date();
    const todayStart = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    );
    const tomorrowStart = new Date(todayStart);
    tomorrowStart.setDate(tomorrowStart.getDate() + 1);
    const nextWeekStart = new Date(todayStart);
    nextWeekStart.setDate(nextWeekStart.getDate() + 7);

    const tDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());

    if (tDate < todayStart) return "overdue";
    if (tDate.getTime() === todayStart.getTime()) return "today";
    if (tDate.getTime() === tomorrowStart.getTime()) return "tomorrow";
    if (tDate < nextWeekStart) return "upcoming";
    return "later";
  };

  const groupedTasks = React.useMemo(() => {
    const groups: Record<string, Task[]> = {};
    const filtered = visibleTasks.filter((t) =>
      t.title.toLowerCase().includes(searchQuery.toLowerCase())
    );

    // Initialize groups
    if (grouping === "date") {
      groups["overdue"] = [];
      groups["today"] = [];
      groups["tomorrow"] = [];
      groups["upcoming"] = [];
      groups["later"] = [];
      groups["no_date"] = [];
    } else if (grouping === "priority") {
      groups["High"] = [];
      groups["Medium"] = [];
      groups["Low"] = [];
    } else if (grouping === "project") {
      projects.forEach((p) => (groups[p.id] = []));
      groups["no_project"] = [];
    }

    // Distribute
    filtered.forEach((task) => {
      let key = "";
      if (grouping === "date") key = getTaskDateCategory(task.startTime);
      else if (grouping === "priority") key = task.priority;
      else if (grouping === "project") key = task.projectId || "no_project";

      if (!groups[key]) groups[key] = [];
      groups[key].push(task);
    });

    // Sort within groups
    Object.keys(groups).forEach((key) => {
      groups[key].sort((a, b) => {
        if (sortBy === "priority") {
          const pMap = { High: 3, Medium: 2, Low: 1 };
          return pMap[b.priority] - pMap[a.priority];
        } else if (sortBy === "time") {
          return (
            (a.startTime || 9999999999999) - (b.startTime || 9999999999999)
          );
        } else {
          return a.title.localeCompare(b.title);
        }
      });
    });

    return groups;
  }, [visibleTasks, searchQuery, grouping, sortBy, projects]);

  const toggleGroup = (key: string) => {
    setExpandedGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const getGroupTitle = (key: string) => {
    switch (key) {
      case "overdue":
        return showCompleted ? "Past Due" : "Overdue Tasks";
      case "today":
        return "Due Today";
      case "tomorrow":
        return "Due Tomorrow";
      case "upcoming":
        return "Upcoming (Next 7 Days)";
      case "later":
        return "Later";
      case "no_date":
        return "No Scheduled Date";
      case "no_project":
        return "No Project";
      default:
        const proj = projects.find((p) => p.id === key);
        return proj ? proj.title : key;
    }
  };

  const getSortedGroupKeys = () => {
    const keys = Object.keys(groupedTasks).filter(
      (k) =>
        groupedTasks[k].length > 0 ||
        ["overdue", "today", "tomorrow"].includes(k)
    );
    if (grouping === "date") {
      const order = [
        "overdue",
        "today",
        "tomorrow",
        "upcoming",
        "later",
        "no_date",
      ];
      return keys.sort((a, b) => {
        const ixA = order.indexOf(a);
        const ixB = order.indexOf(b);
        if (ixA !== -1 && ixB !== -1) return ixA - ixB;
        if (ixA !== -1) return -1;
        if (ixB !== -1) return 1;
        return 0;
      });
    }
    return keys;
  };

  // --- Batch operations execution ---
  const handleBatchComplete = () => {
    selectedTaskIds.forEach(id => {
      const task = tasks.find(t => t.id === id);
      if (task) onUpdateTask({ ...task, isCompleted: true, completedAt: Date.now() });
    });
    toast.success(`Completed ${selectedTaskIds.size} tasks.`);
    setSelectedTaskIds(new Set());
  };

  const handleBatchDelete = () => {
    selectedTaskIds.forEach(id => onDeleteTask(id));
    toast.success(`Moved ${selectedTaskIds.size} tasks to Trash.`);
    setSelectedTaskIds(new Set());
  };

  const handleBatchPriority = (newPriority: Priority) => {
    selectedTaskIds.forEach(id => {
      const task = tasks.find(t => t.id === id);
      if (task) onUpdateTask({ ...task, priority: newPriority });
    });
    toast.success(`Updated priority to ${newPriority}.`);
    setSelectedTaskIds(new Set());
    setBatchActionMenuOpen(null);
  };

  const handleBatchProject = (projId: string) => {
    selectedTaskIds.forEach(id => {
      const task = tasks.find(t => t.id === id);
      if (task) onUpdateTask({ ...task, projectId: projId || undefined });
    });
    toast.success(`Assigned ${selectedTaskIds.size} tasks to project.`);
    setSelectedTaskIds(new Set());
    setBatchActionMenuOpen(null);
  };

  const handleToggleSelectAll = () => {
    if (selectedTaskIds.size === visibleTasks.length) {
      setSelectedTaskIds(new Set());
    } else {
      setSelectedTaskIds(new Set(visibleTasks.map(t => t.id)));
    }
  };

  const TaskCard: React.FC<{ task: Task }> = ({ task }) => {
    const isCompleted = task.isCompleted;
    const project = projects.find((p) => p.id === task.projectId);
    const subtaskCount = task.subtasks ? task.subtasks.length : 0;
    const subtaskDone = task.subtasks
      ? task.subtasks.filter((s) => s.isCompleted).length
      : 0;
    const isOverdue =
      task.startTime && task.startTime < Date.now() && !isCompleted;

    const isSelected = selectedTaskIds.has(task.id);

    return (
      <div
        onClick={() => openModal(task)}
        className={`group bg-white border rounded-loah p-4 shadow-sm hover:shadow-md transition-all cursor-pointer flex flex-col gap-3 relative border-[#E5E7EB] ${
          isCompleted
            ? "opacity-60 bg-gray-50 border-gray-200"
            : "hover:border-[#5FA8A3]/50"
        } ${isOverdue && !isCompleted ? "border-red-200 bg-red-50/20" : ""} ${
          isSelected ? "ring-1 ring-[#5FA8A3] bg-[#5FA8A3]/5 border-[#5FA8A3]" : ""
        }`}
      >
        <div
          className="absolute left-0 top-4 bottom-4 w-1 rounded-r-full"
          style={{ backgroundColor: task.color || "#5FA8A3" }}
        ></div>

        <div className="flex items-start gap-3 pl-2">
          {/* Multi-select checkmark */}
          <div
            onClick={(e) => {
              e.stopPropagation();
              const copy = new Set(selectedTaskIds);
              if (copy.has(task.id)) copy.delete(task.id);
              else copy.add(task.id);
              setSelectedTaskIds(copy);
            }}
            className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-all ${
              isSelected
                ? "bg-[#5FA8A3] border-[#5FA8A3] text-white"
                : "border-gray-300 hover:border-gray-400 text-transparent"
            }`}
          >
            <Check size={14} strokeWidth={3} />
          </div>

          <button
            onClick={(e) => {
              e.stopPropagation();
              if (task.seriesId) {
                setRecurrencePrompt({
                  isOpen: true,
                  taskId: task.id,
                  actionType: "complete"
                });
              } else {
                onToggleTask && onToggleTask(task.id);
              }
            }}
            className={`mt-0.5 shrink-0 transition-all ${
              isCompleted ? "text-green-500" : "text-gray-300 hover:text-black"
            }`}
          >
            {isCompleted ? (
              <CheckSquare size={18} />
            ) : (
              <div className="w-4 h-4 border-2 border-current rounded"></div>
            )}
          </button>

          <div className="flex-1 min-w-0">
            <div className="flex justify-between items-start">
              <h4
                className={`text-sm md:text-base font-bold text-gray-900 leading-snug ${
                  isCompleted ? "line-through text-gray-400" : ""
                }`}
              >
                {task.title}
              </h4>
              <div className="flex gap-1">
                {!isCompleted && onStartTask && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onStartTask(task);
                    }}
                    className="p-1.5 bg-[#5FA8A3] text-white rounded-loah opacity-0 group-hover:opacity-100 transition-opacity hover:scale-105"
                    title="Start Focus"
                  >
                    <Play size={10} fill="currentColor" />
                  </button>
                )}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (task.seriesId) {
                      setRecurrencePrompt({
                        isOpen: true,
                        taskId: task.id,
                        actionType: "delete"
                      });
                    } else {
                      onDeleteTask(task.id);
                    }
                  }}
                  className="p-1.5 hover:bg-red-50 text-gray-300 hover:text-red-500 rounded-loah transition-all opacity-0 group-hover:opacity-100"
                  title="Delete Task"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            </div>

            {task.description && (
              <p className="text-xs text-gray-500 truncate mt-1 font-light">
                {task.description}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2 mt-2.5">
              {task.startTime && (
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.5 rounded flex items-center gap-1 ${
                    isOverdue
                      ? "bg-red-100 text-red-600"
                      : "bg-[#F5F7F6] text-gray-500 border border-gray-200"
                  }`}
                >
                  {isOverdue && <AlertCircle size={10} />}
                  <Calendar size={10} />
                  {new Date(task.startTime).toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                  })}
                  {new Date(task.startTime).getHours() !== 9 && (
                    <span className="opacity-75">
                      {" "}
                      {new Date(task.startTime).toLocaleTimeString([], {
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </span>
                  )}
                </span>
              )}

              {/* Priority Pill Dot */}
              <span
                className={`text-[10px] font-bold px-1.5 py-0.5 rounded flex items-center gap-1.5 ${
                  task.priority === "High"
                    ? "text-red-600 bg-red-50"
                    : task.priority === "Medium"
                    ? "text-orange-600 bg-orange-50"
                    : "text-blue-600 bg-blue-50"
                }`}
              >
                <div
                  className={`w-1.5 h-1.5 rounded-full ${
                    task.priority === "High"
                      ? "bg-red-500 animate-pulse"
                      : task.priority === "Medium"
                      ? "bg-orange-400"
                      : "bg-blue-400"
                  }`}
                />
                {task.priority}
              </span>

              {/* Recurrence Series Icon */}
              {task.seriesId && (
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-gray-50 text-gray-500 flex items-center gap-1 border border-gray-100" title="Recurring Series">
                  <RefreshCw size={10} className="animate-spin-slow" />
                  Series
                </span>
              )}

              {project && (
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-600 flex items-center gap-1 max-w-[100px] truncate">
                  <Briefcase size={10} /> {project.title}
                </span>
              )}

              {subtaskCount > 0 && (
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#F5F7F6] text-gray-500 flex items-center gap-1">
                  <ListTodo size={10} /> {subtaskDone}/{subtaskCount}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderContent = () => {
    const activeKeys = getSortedGroupKeys();

    if (viewMode === "board") {
      return (
        <div className="flex h-full overflow-x-auto snap-x snap-mandatory p-4 md:p-6 gap-4 items-start bg-[#F5F7F6]">
          {activeKeys.map((key) => (
            <div
              key={key}
              className="flex-shrink-0 w-[85vw] md:w-80 snap-center flex flex-col h-full max-h-full bg-white rounded-loah border border-gray-200 shadow-sm"
            >
              <div
                className={`p-3 border-b border-gray-200 flex justify-between items-center rounded-t-loah sticky top-0 z-10 ${
                  key === "overdue" ? "bg-red-50/50" : "bg-white"
                }`}
              >
                <h3
                  className={`font-bold text-xs uppercase tracking-wider ${
                    key === "overdue" ? "text-red-600" : "text-gray-600"
                  }`}
                >
                  {getGroupTitle(key)}
                </h3>
                <span
                  className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                    key === "overdue"
                      ? "bg-red-100 text-red-700"
                      : "bg-gray-100 text-gray-500"
                  }`}
                >
                  {groupedTasks[key].length}
                </span>
              </div>
              <div className="flex-1 overflow-y-auto p-3 space-y-3 no-scrollbar bg-[#F5F7F6]">
                {groupedTasks[key].map((task) => (
                  <TaskCard key={task.id} task={task} />
                ))}
                {!showCompleted && !showArchived && (
                  <button
                    onClick={() =>
                      openModal(
                        undefined,
                        key === "tomorrow"
                          ? new Date(Date.now() + 86400000)
                              .toISOString()
                              .split("T")[0]
                          : key === "today"
                          ? new Date().toISOString().split("T")[0]
                          : undefined
                      )
                    }
                    className="w-full py-2.5 border border-dashed border-gray-300 rounded-loah text-gray-400 hover:text-black hover:border-black hover:bg-white text-xs font-bold flex items-center justify-center gap-2 transition-all duration-150"
                  >
                    <Plus size={14} /> Add Task
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      );
    } else {
      // List View
      return (
        <div className="h-full overflow-y-auto no-scrollbar bg-white">
          <div className="max-w-4xl mx-auto p-4 md:p-6 space-y-6 pb-36">
            {activeKeys.map((key) => {
              const isExpanded = expandedGroups[key] !== false;
              const isOverdueGroup = key === "overdue";
              const count = groupedTasks[key].length;

              if (
                count === 0 &&
                !["overdue", "today", "tomorrow"].includes(key)
              )
                return null;

              return (
                <div key={key} className="animate-fade-in">
                  <button
                    onClick={() => toggleGroup(key)}
                    className={`flex items-center gap-2 w-full mb-3 group ${
                      isOverdueGroup && count > 0
                        ? "text-red-600"
                        : "text-gray-900"
                    }`}
                  >
                    <div
                      className={`p-1 rounded transition-colors ${
                        isExpanded
                          ? isOverdueGroup && count > 0
                            ? "bg-red-100 text-red-600"
                            : "bg-[#5FA8A3] text-white"
                          : "bg-gray-200 text-gray-500 group-hover:bg-gray-300"
                      }`}
                    >
                      {isExpanded ? (
                        <ChevronDown size={14} />
                      ) : (
                        <ChevronRight size={14} />
                      )}
                    </div>
                    <h3 className="font-bold uppercase tracking-wider text-xs">
                      {getGroupTitle(key)}
                    </h3>
                    <div
                      className={`h-px flex-1 ml-2 ${
                        isOverdueGroup && count > 0
                          ? "bg-red-100"
                          : "bg-gray-200"
                      }`}
                    ></div>
                    <span
                      className={`text-xs font-bold ${
                        isOverdueGroup && count > 0
                          ? "text-red-600 bg-red-50 px-2 py-0.5 rounded-full"
                          : "text-gray-400"
                      }`}
                    >
                      {count}
                    </span>
                  </button>

                  {isExpanded && (
                    <div
                      className={`space-y-3 pl-2 md:pl-4 border-l-2 ${
                        isOverdueGroup && count > 0
                          ? "border-red-100"
                          : "border-gray-100"
                      }`}
                    >
                      {groupedTasks[key].map((task) => (
                        <TaskCard key={task.id} task={task} />
                      ))}

                      {groupedTasks[key].length === 0 && (
                        <div className="py-2 text-xs text-gray-400 italic pl-2">
                          No tasks in this section.
                        </div>
                      )}

                      {!showCompleted && !showArchived && (
                        <button
                          onClick={() =>
                            openModal(
                              undefined,
                              key === "tomorrow"
                                ? new Date(Date.now() + 86400000)
                                    .toISOString()
                                    .split("T")[0]
                                : key === "today"
                                ? new Date().toISOString().split("T")[0]
                                : undefined
                            )
                          }
                          className="flex items-center gap-2 text-xs font-bold text-gray-400 hover:text-black px-4 py-2 hover:bg-gray-50 rounded-loah transition-colors"
                        >
                          <Plus size={14} /> Add Task to {getGroupTitle(key)}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {activeKeys.length === 0 && (
              <div className="text-center py-20 text-gray-400 flex flex-col items-center">
                <ListTodo size={48} className="mb-4 opacity-20" />
                <p>
                  {showCompleted
                    ? "No completed tasks found."
                    : "No active tasks found."}
                </p>
                {!showCompleted && !showArchived && (
                  <button
                    onClick={() => openModal()}
                    className="mt-4 text-black font-bold border-b border-black"
                  >
                    Create one
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      );
    }
  };

  return (
    <div className="flex flex-col h-full bg-white relative">
      {/* Smart Header */}
      <div className="flex flex-col gap-4 px-4 py-4 md:px-6 md:py-5 border-b border-[#E5E7EB] bg-white z-20 shrink-0 shadow-sm">
        <div className="flex flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#5FA8A3] rounded-loah flex items-center justify-center text-white shadow-md">
              <ListTodo size={20} />
            </div>
            <div>
              <h2 className="text-xl font-black text-[#2F4858] tracking-wider leading-none">
                Tasks
              </h2>
              <p className="text-xs text-gray-500 font-medium mt-1">
                {showCompleted
                  ? "Showing completed"
                  : showArchived
                  ? "Showing archived"
                  : `${
                      activeTasks.filter((t) => !t.isCompleted).length
                    } pending tasks`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Toggle Select All */}
            {visibleTasks.length > 0 && (
              <button
                onClick={handleToggleSelectAll}
                className="hidden sm:flex border border-gray-200 hover:border-gray-300 text-gray-600 rounded-loah px-3 py-2 text-xs font-bold items-center gap-1.5 active:scale-95 bg-white transition-all"
              >
                <CheckSquare2 size={14} />
                {selectedTaskIds.size === visibleTasks.length ? "Deselect All" : "Select All"}
              </button>
            )}

            <button
              onClick={() => openModal()}
              className="bg-[#5FA8A3] hover:bg-[#5FA8A3]/90 text-white w-10 h-10 md:w-auto md:px-4 md:py-2.5 rounded-loah font-bold shadow-md transition-all flex items-center justify-center gap-2 active:scale-95 text-sm"
            >
              <Plus size={18} />
              <span className="hidden md:inline">New Task</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col md:flex-row gap-3">
          {/* Search Bar */}
          <div className="relative flex-1">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tasks..."
              className="w-full bg-[#F5F7F6] border border-gray-200 pl-9 pr-4 py-2 rounded-loah text-sm focus:outline-none focus:border-[#5FA8A3] focus:bg-white transition-all"
            />
          </div>

          {/* Controls Scroll Container */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 md:pb-0">
            {/* View Toggle */}
            <div className="flex bg-gray-100 p-1 rounded-loah shrink-0">
              <button
                onClick={() => setViewMode("list")}
                className={`p-1.5 rounded transition-all ${
                  viewMode === "list"
                    ? "bg-white text-black shadow-sm"
                    : "text-gray-400 hover:text-gray-600"
                }`}
                title="List View"
              >
                <List size={16} />
              </button>
              <button
                onClick={() => setViewMode("board")}
                className={`p-1.5 rounded transition-all ${
                  viewMode === "board"
                    ? "bg-white text-black shadow-sm"
                    : "text-gray-400 hover:text-gray-600"
                }`}
                title="Board View"
              >
                <LayoutGrid size={16} />
              </button>
            </div>

            <div className="w-px h-6 bg-gray-200 mx-1 shrink-0"></div>

            {/* Grouping */}
            <div className="flex items-center gap-1 bg-gray-50 border border-gray-200 rounded-loah p-0.5 shrink-0">
              <span className="text-[9px] font-bold text-gray-400 uppercase px-2 hidden md:inline">
                Group
              </span>
              {(["date", "priority", "project"] as GroupingMode[]).map((g) => (
                <button
                  key={g}
                  onClick={() => setGrouping(g)}
                  className={`px-3 py-1 rounded text-xs font-bold capitalize transition-colors ${
                    grouping === g
                      ? "bg-white shadow-sm text-black border border-gray-100"
                      : "text-gray-500 hover:text-black hover:bg-gray-200/50"
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>

            {/* Sorting */}
            <div className="flex items-center gap-1 bg-gray-50 border border-gray-200 rounded-loah p-0.5 shrink-0">
              <span className="text-[9px] font-bold text-gray-400 uppercase px-2 hidden md:inline">
                Sort
              </span>
              <button
                onClick={() => setSortBy("time")}
                className={`px-2 py-1 rounded text-xs font-bold transition-colors ${
                  sortBy === "time"
                    ? "bg-white shadow-sm text-black border border-gray-100"
                    : "text-gray-500 hover:text-black"
                }`}
                title="Time"
              >
                <Clock size={12} />
              </button>
              <button
                onClick={() => setSortBy("priority")}
                className={`px-2 py-1 rounded text-xs font-bold transition-colors ${
                  sortBy === "priority"
                    ? "bg-white shadow-sm text-black border border-gray-100"
                    : "text-gray-500 hover:text-black"
                }`}
                title="Priority"
              >
                <ArrowUpAZ size={12} />
              </button>
              <button
                onClick={() => setSortBy("alpha")}
                className={`px-2 py-1 rounded text-xs font-bold transition-colors ${
                  sortBy === "alpha"
                    ? "bg-white shadow-sm text-black border border-gray-100"
                    : "text-gray-500 hover:text-black"
                }`}
                title="A-Z"
              >
                <ArrowDown01 size={12} />
              </button>
            </div>

            <button
              onClick={() => {
                setShowCompleted(!showCompleted);
                if (!showCompleted) setShowArchived(false);
              }}
              className={`p-2 rounded-loah border transition-all shrink-0 ml-auto ${
                showCompleted
                  ? "bg-green-50 border-green-200 text-green-600"
                  : "border-gray-200 text-gray-400 hover:text-black hover:border-gray-300"
              }`}
              title={showCompleted ? "Hide Completed" : "Show Completed"}
            >
              <CheckSquare size={16} />
            </button>

            <button
              onClick={() => {
                setShowArchived(!showArchived);
                if (!showArchived) setShowCompleted(false);
              }}
              className={`p-2 rounded-loah border transition-all shrink-0 ${
                showArchived
                  ? "bg-orange-50 border-orange-200 text-orange-600"
                  : "border-gray-200 text-gray-400 hover:text-black hover:border-gray-300"
              }`}
              title={showArchived ? "Hide Archived" : "Show Archived"}
            >
              <Archive size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-hidden bg-white relative">
        {renderContent()}
      </div>

      {/* Batch Operations Actions Drawer */}
      {selectedTaskIds.size > 0 && (
        <div className="fixed bottom-16 md:bottom-6 left-1/2 -translate-x-1/2 bg-white border border-[#E5E7EB] shadow-2xl rounded-loah-xl p-4 flex flex-wrap items-center gap-4 z-[90] animate-slide-up max-w-[95vw] md:max-w-max">
          <div className="flex items-center gap-2 pr-2 border-r border-gray-200">
            <span className="text-xs font-black text-[#5FA8A3] bg-[#5FA8A3]/10 px-2.5 py-1 rounded-full">
              {selectedTaskIds.size} Selected
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleBatchComplete}
              className="bg-[#5FA8A3] hover:bg-[#5FA8A3]/90 text-white rounded-loah px-3 py-2 text-xs font-bold flex items-center gap-1 shadow-sm active:scale-95"
            >
              <Check size={14} /> Complete All
            </button>

            {/* Set Priority dropdown */}
            <div className="relative">
              <button
                onClick={() => setBatchActionMenuOpen(batchActionMenuOpen === "priority" ? null : "priority")}
                className="bg-gray-50 border border-gray-200 hover:border-gray-300 text-gray-700 rounded-loah px-3 py-2 text-xs font-bold flex items-center gap-1 active:scale-95"
              >
                Set Priority
              </button>
              {batchActionMenuOpen === "priority" && (
                <div className="absolute bottom-full left-0 mb-2 bg-white border border-gray-200 rounded-loah shadow-lg p-1.5 flex flex-col gap-1 z-[100] min-w-[100px]">
                  {(["High", "Medium", "Low"] as Priority[]).map(p => (
                    <button
                      key={p}
                      onClick={() => handleBatchPriority(p)}
                      className="text-left text-xs font-semibold px-2.5 py-1.5 hover:bg-[#F5F7F6] rounded text-gray-700"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Add to Project dropdown */}
            <div className="relative">
              <button
                onClick={() => setBatchActionMenuOpen(batchActionMenuOpen === "project" ? null : "project")}
                className="bg-gray-50 border border-gray-200 hover:border-gray-300 text-gray-700 rounded-loah px-3 py-2 text-xs font-bold flex items-center gap-1 active:scale-95"
              >
                Assign Project
              </button>
              {batchActionMenuOpen === "project" && (
                <div className="absolute bottom-full left-0 mb-2 bg-white border border-gray-200 rounded-loah shadow-lg p-1.5 flex flex-col gap-1 z-[100] max-h-40 overflow-y-auto min-w-[140px]">
                  <button
                    onClick={() => handleBatchProject("")}
                    className="text-left text-xs font-semibold px-2.5 py-1.5 hover:bg-[#F5F7F6] rounded text-gray-400"
                  >
                    No Project
                  </button>
                  {availableProjects.map(proj => (
                    <button
                      key={proj.id}
                      onClick={() => handleBatchProject(proj.id)}
                      className="text-left text-xs font-semibold px-2.5 py-1.5 hover:bg-[#F5F7F6] rounded text-gray-700"
                    >
                      {proj.title}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              onClick={handleBatchDelete}
              className="bg-red-50 hover:bg-red-100 text-red-600 rounded-loah px-3 py-2 text-xs font-bold flex items-center gap-1 active:scale-95"
            >
              <Trash2 size={14} /> Delete All
            </button>
          </div>

          <button
            onClick={() => setSelectedTaskIds(new Set())}
            className="p-1 hover:bg-gray-100 rounded-full text-gray-400 hover:text-black ml-1"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Recurrence Series Option Picker Dialog */}
      {recurrencePrompt && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-loah-xl shadow-2xl p-6 max-w-sm w-full space-y-4">
            <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
              <RefreshCw size={18} className="text-[#5FA8A3]" />
              Recurring Series Option
            </h3>
            <p className="text-xs text-gray-500 leading-relaxed font-light">
              This task is part of a recurring series. Would you like to apply your action only to this single task instance, or to all future scheduled tasks in this series?
            </p>
            <div className="flex flex-col gap-2 pt-2">
              <button
                onClick={() => handleRecurrencePromptResolve("single")}
                className="w-full bg-gray-50 border border-gray-200 hover:bg-gray-100 text-gray-700 rounded-loah py-2.5 text-xs font-bold transition-all"
              >
                Only This Instance
              </button>
              <button
                onClick={() => handleRecurrencePromptResolve("future")}
                className="w-full bg-[#5FA8A3] hover:bg-[#5FA8A3]/90 text-white rounded-loah py-2.5 text-xs font-bold shadow-md transition-all"
              >
                Apply to Future Instances
              </button>
              <button
                onClick={() => setRecurrencePrompt(null)}
                className="w-full text-center text-xs font-bold text-gray-400 hover:text-gray-600 py-1"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Task Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-loah-xl w-full max-w-lg shadow-2xl flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <h2 className="text-base font-bold text-[#2F4858]">
                {editingTaskId ? "Edit Task" : "New Task"}
              </h2>
              <button
                onClick={closeModal}
                className="p-1 hover:bg-gray-200 rounded-full text-gray-400 hover:text-black transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6 no-scrollbar">
              <div className="space-y-4">
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Task Title"
                  className="w-full text-lg font-black text-[#2F4858] placeholder-gray-300 border-none p-0 focus:ring-0 focus:outline-none"
                  autoFocus
                />
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Add details..."
                  className="w-full bg-[#F5F7F6] border border-gray-100 rounded-loah px-4 py-3 text-sm focus:outline-none focus:border-[#5FA8A3] min-h-[80px] resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block mb-1">
                    Priority
                  </label>
                  <div className="flex bg-gray-100 p-1 rounded-loah">
                    {(["High", "Medium", "Low"] as Priority[]).map((p) => (
                      <button
                        key={p}
                        onClick={() => setPriority(p)}
                        className={`flex-1 py-1 text-xs font-bold rounded transition-all ${
                          priority === p
                            ? "bg-white text-black shadow-sm font-black"
                            : "text-gray-500 hover:text-gray-900"
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block mb-1">
                    Duration (min)
                  </label>
                  <input
                    type="number"
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    className="w-full bg-[#F5F7F6] border border-gray-200 rounded-loah px-3 py-2 text-sm focus:outline-none focus:border-[#5FA8A3]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block mb-1">
                    Project
                  </label>
                  <select
                    value={projectId}
                    onChange={(e) => setProjectId(e.target.value)}
                    className="w-full bg-[#F5F7F6] border border-gray-200 rounded-loah px-3 py-2 text-sm focus:outline-none focus:border-[#5FA8A3]"
                  >
                    <option value="">No Project</option>
                    {availableProjects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block mb-1">
                    Category
                  </label>
                  <input
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full bg-[#F5F7F6] border border-gray-200 rounded-loah px-3 py-2 text-sm focus:outline-none focus:border-[#5FA8A3]"
                    placeholder="e.g. Work"
                  />
                </div>
              </div>

              {/* Schedule */}
              <div className="bg-[#F5F7F6] p-4 rounded-loah border border-gray-100 space-y-3">
                <div className="flex items-center gap-2 text-gray-900 font-bold text-sm">
                  <CalendarClock size={16} className="text-[#5FA8A3]" /> Schedule
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <input
                    type="date"
                    value={scheduledDate}
                    onChange={(e) => setScheduledDate(e.target.value)}
                    className="bg-white border border-gray-200 rounded-loah px-3 py-2 text-sm focus:outline-none focus:border-[#5FA8A3]"
                  />
                  <input
                    type="time"
                    value={scheduledTime}
                    onChange={(e) => setScheduledTime(e.target.value)}
                    className="bg-white border border-gray-200 rounded-loah px-3 py-2 text-sm focus:outline-none focus:border-[#5FA8A3]"
                  />
                </div>
              </div>

              {/* Recurrence generator checkbox & parameters */}
              <div className="bg-[#F5F7F6] p-4 rounded-loah border border-gray-100 space-y-3">
                <label className="flex items-center gap-2 text-sm font-bold text-gray-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isRecurring}
                    onChange={(e) => setIsRecurring(e.target.checked)}
                    className="rounded text-[#5FA8A3] focus:ring-[#5FA8A3] w-4 h-4 border-gray-300"
                  />
                  <RefreshCw size={14} className="text-[#5FA8A3]" /> Make Recurring Series
                </label>
                {isRecurring && (
                  <div className="grid grid-cols-2 gap-4 pt-2 border-t border-gray-200/50">
                    <div>
                      <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Interval Type</label>
                      <select
                        value={recurrenceType}
                        onChange={(e: any) => setRecurrenceType(e.target.value)}
                        className="w-full bg-white border border-gray-200 rounded-loah px-3 py-1.5 text-xs focus:outline-none focus:border-[#5FA8A3]"
                      >
                        <option value="daily">Daily</option>
                        <option value="weekly">Weekly</option>
                        <option value="monthly">Monthly</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Count of tasks</label>
                      <input
                        type="number"
                        value={recurrenceInstances}
                        onChange={(e) => setRecurrenceInstances(parseInt(e.target.value) || 5)}
                        className="w-full bg-white border border-gray-200 rounded-loah px-3 py-1.5 text-xs focus:outline-none"
                        min={1}
                        max={30}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Subtasks */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                    Subtasks
                  </label>
                  <span className="text-xs text-gray-400">
                    {subtasks.filter((s) => s.isCompleted).length}/
                    {subtasks.length}
                  </span>
                </div>
                <div className="space-y-2">
                  {subtasks.map((sub) => (
                    <div key={sub.id} className="flex items-center gap-2 group">
                      <button
                        onClick={() => toggleSubtask(sub.id)}
                        className={
                          sub.isCompleted ? "text-gray-400" : "text-gray-800"
                        }
                      >
                        {sub.isCompleted ? (
                          <CheckSquare size={16} />
                        ) : (
                          <div className="w-4 h-4 border border-gray-400 rounded-sm" />
                        )}
                      </button>
                      <span
                        className={`flex-1 text-sm ${
                          sub.isCompleted
                            ? "line-through text-gray-400"
                            : "text-gray-700"
                        }`}
                      >
                        {sub.title}
                      </span>
                      <button
                        onClick={() => removeSubtask(sub.id)}
                        className="text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                  <div className="flex items-center gap-2 border border-gray-200 rounded-loah px-3 py-2 focus-within:border-[#5FA8A3] transition-colors bg-white">
                    <Plus size={16} className="text-gray-400" />
                    <input
                      value={subtaskInput}
                      onChange={(e) => setSubtaskInput(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && addSubtask()}
                      placeholder="Add subtask step..."
                      className="flex-1 bg-transparent text-sm focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-gray-100 bg-gray-50/50 rounded-b-loah flex items-center justify-between">
              <div className="flex gap-2 relative">
                <button
                  onClick={() => setShowColorPicker(!showColorPicker)}
                  className="p-2 bg-white border border-gray-200 rounded-loah hover:bg-gray-50 transition-colors"
                >
                  <Palette size={18} className="text-gray-600" />
                </button>
                {showColorPicker && (
                  <div className="absolute bottom-full left-0 mb-2 bg-white border border-gray-200 shadow-xl rounded-loah p-2 flex gap-1 z-50 animate-in fade-in zoom-in-95 duration-200 w-max">
                    {TASK_COLORS.map((c) => (
                      <button
                        key={c}
                        onClick={() => {
                          setSelectedColor(c);
                          setShowColorPicker(false);
                        }}
                        className={`w-6 h-6 rounded-full border border-gray-200 hover:scale-110 transition-transform ${
                          selectedColor === c
                            ? "ring-2 ring-offset-2 ring-[#5FA8A3] scale-110"
                            : ""
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                )}
                <div
                  className="w-8 h-8 rounded-full border border-gray-200 shadow-sm"
                  style={{ backgroundColor: selectedColor }}
                ></div>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={closeModal}
                  className="px-5 py-2 text-sm font-bold text-gray-500 hover:bg-gray-200 rounded-loah transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  className="px-6 py-2 text-sm font-bold bg-[#5FA8A3] text-white rounded-loah hover:bg-[#5FA8A3]/90 shadow-md transition-all"
                >
                  Save Task
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export const TaskModule = React.memo(_TaskModule);
export default TaskModule;
