import * as React from "react";
import {
  Task,
  Routine,
  JournalEntry,
  Note,
  Dump,
  Project,
  Habit,
} from "../types";
import {
  Trash2,
  RotateCcw,
  CheckSquare,
  PlayCircle,
  BookOpen,
  StickyNote,
  Brain,
  Briefcase,
  Download,
  Upload,
  CheckCircle,
  AlertTriangle,
  Info,
} from "lucide-react";

interface RestoreModuleProps {
  tasks: Task[];
  routines: Routine[];
  journalEntries: JournalEntry[];
  notes: Note[];
  dumps?: Dump[];
  projects?: Project[];
  habits?: Habit[];
  onRestore: (
    id: string,
    type: "task" | "routine" | "journal" | "note" | "dump" | "project" | "habit"
  ) => void;
  onDeleteForever: (
    id: string,
    type: "task" | "routine" | "journal" | "note" | "dump" | "project" | "habit"
  ) => void;
  onExport?: () => void;
  onImport?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onReset?: () => void;
}

type TabType =
  | "all"
  | "task"
  | "routine"
  | "habit"
  | "journal"
  | "note"
  | "dump"
  | "project";

const _RestoreModule: React.FC<RestoreModuleProps> = ({
  tasks,
  routines,
  journalEntries,
  notes,
  dumps = [],
  projects = [],
  habits = [],
  onRestore,
  onDeleteForever,
  onExport,
  onImport,
  onReset,
}) => {
  const [activeTab, setActiveTab] = React.useState<TabType>("all");

  // Automated 30-Day Auto-Purge Check
  React.useEffect(() => {
    const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
    const threshold = Date.now() - THIRTY_DAYS_MS;

    tasks.forEach((t) => {
      if (t.deletedAt && t.deletedAt < threshold) {
        onDeleteForever(t.id, "task");
      }
    });
    routines.forEach((r) => {
      if (r.deletedAt && r.deletedAt < threshold) {
        onDeleteForever(r.id, "routine");
      }
    });
    journalEntries.forEach((j) => {
      if (j.deletedAt && j.deletedAt < threshold) {
        onDeleteForever(j.id, "journal");
      }
    });
    notes.forEach((n) => {
      if (n.deletedAt && n.deletedAt < threshold) {
        onDeleteForever(n.id, "note");
      }
    });
    dumps.forEach((d) => {
      if (d.deletedAt && d.deletedAt < threshold) {
        onDeleteForever(d.id, "dump");
      }
    });
    projects.forEach((p) => {
      if (p.deletedAt && p.deletedAt < threshold) {
        onDeleteForever(p.id, "project");
      }
    });
    habits.forEach((h) => {
      if (h.deletedAt && h.deletedAt < threshold) {
        onDeleteForever(h.id, "habit");
      }
    });
  }, [tasks, routines, journalEntries, notes, dumps, projects, habits]);

  // Collect all deleted items
  const deletedTasks = tasks.filter((t) => t.deletedAt);
  const deletedRoutines = routines.filter((r) => r.deletedAt);
  const deletedJournal = journalEntries.filter((j) => j.deletedAt);
  const deletedNotes = notes.filter((n) => n.deletedAt);
  const deletedDumps = dumps.filter((d) => d.deletedAt);
  const deletedProjects = projects.filter((p) => p.deletedAt);
  const deletedHabits = habits.filter((h) => h.deletedAt);

  const getItems = () => {
    const allItems = [
      ...deletedTasks.map((i) => ({
        ...i,
        content: i.description || "",
        type: "task" as const,
      })),
      ...deletedRoutines.map((i) => ({
        ...i,
        content: `${i.steps.length} steps`,
        type: "routine" as const,
      })),
      ...deletedJournal.map((i) => ({
        ...i,
        content: i.content,
        type: "journal" as const,
      })),
      ...deletedNotes.map((i) => ({
        ...i,
        content: i.content || (i.items ? `${i.items.length} items` : ""),
        type: "note" as const,
      })),
      ...deletedDumps.map((i) => ({
        ...i,
        content: i.description,
        type: "dump" as const,
      })),
      ...deletedProjects.map((i) => ({
        ...i,
        content: i.description,
        type: "project" as const,
      })),
      ...deletedHabits.map((i) => ({
        ...i,
        content: i.description || `${i.frequency.type} goal`,
        type: "habit" as const,
      })),
    ];

    if (activeTab === "all")
      return allItems.sort((a, b) => (b.deletedAt || 0) - (a.deletedAt || 0));
    return allItems
      .filter((i) => i.type === activeTab)
      .sort((a, b) => (b.deletedAt || 0) - (a.deletedAt || 0));
  };

  const items = getItems();

  const getIcon = (type: string) => {
    switch (type) {
      case "task":
        return <CheckSquare size={16} />;
      case "routine":
        return <PlayCircle size={16} />;
      case "journal":
        return <BookOpen size={16} />;
      case "note":
        return <StickyNote size={16} />;
      case "dump":
        return <Brain size={16} />;
      case "project":
        return <Briefcase size={16} />;
      case "habit":
        return <CheckCircle size={16} />;
      default:
        return <Trash2 size={16} />;
    }
  };

  const getLabel = (type: string) => {
    switch (type) {
      case "task":
        return "Task";
      case "routine":
        return "Routine";
      case "journal":
        return "Log";
      case "note":
        return "Note";
      case "dump":
        return "Idea";
      case "project":
        return "Project";
      case "habit":
        return "Habit";
      default:
        return "Item";
    }
  };

  return (
    <div className="w-full h-full p-4 md:p-8 overflow-y-auto no-scrollbar pb-24 bg-white">
      {/* Header & Data Actions */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-gray-100 pb-4 mb-6 gap-4 shrink-0 bg-white z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-black rounded-loah flex items-center justify-center text-white shadow-md">
            <Trash2 size={20} />
          </div>
          <div>
            <h2 className="text-xl font-black text-[#2F4858] tracking-wider leading-none">
              Trash & Data
            </h2>
            <p className="text-xs text-gray-500 mt-1 font-medium">
              Restore soft-deleted elements or export your entire encrypted vault.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {onExport && (
            <button
              onClick={onExport}
              className="bg-white border border-gray-200 hover:border-black hover:bg-[#F5F7F6] text-gray-700 px-3 py-2.5 rounded-loah font-bold text-xs transition-all flex items-center gap-2 shadow-sm"
              title="Export Data"
            >
              <Download size={16} />{" "}
              <span className="hidden md:inline">Export Backup</span>
            </button>
          )}
          {onImport && (
            <label
              className="bg-white border border-gray-200 hover:border-black hover:bg-[#F5F7F6] text-gray-700 px-3 py-2.5 rounded-loah font-bold text-xs transition-all flex items-center gap-2 shadow-sm cursor-pointer"
              title="Import Data"
            >
              <input
                type="file"
                accept=".json"
                onChange={onImport}
                className="hidden"
              />
              <Upload size={16} />{" "}
              <span className="hidden md:inline">Import Backup</span>
            </label>
          )}
          {onReset && (
            <button
              onClick={onReset}
              className="bg-red-50 hover:bg-red-100 text-red-600 border border-red-100 px-3 py-2.5 rounded-loah font-bold text-xs transition-all flex items-center gap-2"
              title="Reset App"
            >
              <AlertTriangle size={16} />{" "}
              <span className="hidden md:inline">Reset Vault</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-4 no-scrollbar mb-4 shrink-0">
        {(
          [
            "all",
            "task",
            "routine",
            "habit",
            "project",
            "note",
            "journal",
            "dump",
          ] as TabType[]
        ).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-wider transition-colors whitespace-nowrap ${
              activeTab === tab
                ? "bg-black text-white"
                : "bg-[#F5F7F6] text-gray-500 hover:bg-gray-200"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="space-y-3">
        {items.map((item) => (
          <div
            key={item.id}
            className="bg-white border border-gray-200 p-4 rounded-loah-xl flex items-center gap-4 hover:shadow-sm transition-all group"
          >
            <div
              className={`p-3 rounded-loah bg-[#F5F7F6] text-gray-400 group-hover:bg-gray-100 group-hover:text-black transition-colors`}
            >
              {getIcon(item.type)}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[8px] font-black uppercase tracking-widest bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded">
                  {getLabel(item.type)}
                </span>
                <span className="text-[10px] text-gray-400 font-bold">
                  Deleted {new Date(item.deletedAt!).toLocaleDateString()}
                </span>
              </div>
              <h3 className="text-sm font-bold text-gray-900 truncate">
                {item.title || "Untitled"}
              </h3>
              {item.content && (
                <p className="text-xs text-gray-500 truncate opacity-70">
                  {item.content}
                </p>
              )}
            </div>

            <div className="flex gap-2 opacity-100 md:opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={() => onRestore(item.id, item.type)}
                className="flex items-center gap-1 px-3 py-2 bg-green-50 text-green-600 hover:bg-green-100 rounded-loah font-bold text-xs transition-colors"
                title="Restore"
              >
                <RotateCcw size={14} />{" "}
                <span className="hidden md:inline">Restore</span>
              </button>
              <button
                onClick={() => onDeleteForever(item.id, item.type)}
                className="flex items-center gap-1 px-3 py-2 bg-red-50 text-red-600 hover:bg-red-100 rounded-loah font-bold text-xs transition-colors"
                title="Delete Forever"
              >
                <Trash2 size={14} />{" "}
                <span className="hidden md:inline">Delete</span>
              </button>
            </div>
          </div>
        ))}

        {items.length === 0 && (
          <div className="text-center py-20 text-gray-400 flex flex-col items-center justify-center border-2 border-dashed border-gray-100 rounded-loah-xl bg-[#F5F7F6]">
            <Trash2 size={32} className="mb-4 opacity-20 text-[#5FA8A3]" />
            <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">Trash is empty.</p>
          </div>
        )}
      </div>

      {/* Info Footer */}
      <div className="mt-8 flex items-center gap-2 text-[10px] font-bold text-gray-400 justify-center uppercase tracking-wider">
        <Info size={12} className="text-[#5FA8A3]" />
        <span>
          Items in trash are automatically permanently purged after 30 days.
        </span>
      </div>
    </div>
  );
};
export const RestoreModule = React.memo(_RestoreModule);
export default RestoreModule;
