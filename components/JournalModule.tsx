import * as React from "react";
import { JournalEntry, Mood, Dump } from "../types";
import {
  Save,
  Smile,
  Frown,
  Meh,
  Annoyed,
  Laugh,
  Calendar,
  Image as ImageIcon,
  X,
  Trash2,
  Edit2,
  ArrowLeft,
  Check,
  Plus,
  PenLine,
  Archive,
  RefreshCcw,
  Search,
  Sparkles,
  HelpCircle,
} from "lucide-react";
import { getDailyPrompts } from "../data/journalPrompts";

interface JournalModuleProps {
  entries: JournalEntry[];
  onAddEntry: (entry: JournalEntry) => void;
  onUpdateEntry: (entry: JournalEntry) => void;
  onDeleteEntry: (id: string) => void;
  initialContent?: string;
  initialTitle?: string;
  initialTags?: string[];
  clearPrompt: () => void;
  convertingDump?: Dump | null;
  onClearConvertingDump?: () => void;
  onConvertComplete?: () => void;
  onArchiveEntry: (id: string) => void;
  onUnarchiveEntry: (id: string) => void;
  autoTrigger?: boolean;
  onAutoTriggerHandled?: () => void;
}

const MOODS: { id: Mood; icon: any; color: string; val: number }[] = [
  { id: "awesome", icon: Laugh, color: "text-emerald-500", val: 5 },
  { id: "good", icon: Smile, color: "text-blue-500", val: 4 },
  { id: "neutral", icon: Meh, color: "text-gray-400", val: 3 },
  { id: "bad", icon: Frown, color: "text-orange-500", val: 2 },
  { id: "awful", icon: Annoyed, color: "text-red-500", val: 1 },
];

const getMoodDetails = (mood: Mood) => {
  switch (mood) {
    case "awesome":
      return { border: "border-emerald-500", bg: "bg-emerald-50", fill: "#10b981", lightBorder: "border-emerald-200" };
    case "good":
      return { border: "border-blue-500", bg: "bg-blue-50", fill: "#3b82f6", lightBorder: "border-blue-200" };
    case "neutral":
      return { border: "border-gray-300", bg: "bg-gray-50", fill: "#9ca3af", lightBorder: "border-gray-200" };
    case "bad":
      return { border: "border-orange-500", bg: "bg-orange-50", fill: "#f97316", lightBorder: "border-orange-200" };
    case "awful":
      return { border: "border-red-500", bg: "bg-red-50", fill: "#ef4444", lightBorder: "border-red-200" };
    default:
      return { border: "border-gray-200", bg: "bg-white", fill: "#e5e7eb", lightBorder: "border-gray-100" };
  }
};

const _JournalModule: React.FC<JournalModuleProps> = ({
  entries,
  onAddEntry,
  onUpdateEntry,
  onDeleteEntry,
  initialContent,
  initialTitle,
  initialTags,
  clearPrompt,
  convertingDump,
  onClearConvertingDump,
  onConvertComplete,
  onArchiveEntry,
  onUnarchiveEntry,
  autoTrigger,
  onAutoTriggerHandled,
}) => {
  const [viewingEntryId, setViewingEntryId] = React.useState<string | null>(
    null
  );
  const [activeFilter, setActiveFilter] = React.useState<"all" | Mood>("all");
  const [showArchived, setShowArchived] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");

  // Modal State
  const [isModalOpen, setIsModalOpen] = React.useState(false);

  // Rotating Prompt Chips
  const [activePrompts, setActivePrompts] = React.useState<string[]>([]);
  const shufflePrompts = () => {
    // Generate new random offset day to fetch alternate prompts
    setActivePrompts(getDailyPrompts());
  };

  React.useEffect(() => {
    shufflePrompts();
  }, []);

  // Helper to get local date string YYYY-MM-DD
  const getLocalDateStr = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  // Form State
  const [title, setTitle] = React.useState("");
  const [content, setContent] = React.useState("");
  const [selectedMood, setSelectedMood] = React.useState<Mood>("good");
  const [selectedImages, setSelectedImages] = React.useState<string[]>([]);
  const [entryDate, setEntryDate] = React.useState(getLocalDateStr);

  const [extractedColor, setExtractedColor] = React.useState<string>("#ffffff");
  const [contrastTextColor, setContrastTextColor] =
    React.useState<string>("#111827");

  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // Filter entries based on deletion and archive status
  const activeEntries = entries.filter((e) => !e.deletedAt && !e.archivedAt);
  const archivedEntries = entries.filter((e) => !e.deletedAt && e.archivedAt);

  const currentViewEntries = showArchived ? archivedEntries : activeEntries;

  const extractColorFromImage = (imageSrc: string) => {
    const img = new Image();
    img.src = imageSrc;
    img.crossOrigin = "Anonymous";
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      canvas.width = 50;
      canvas.height = 50;
      ctx.drawImage(img, 0, 0, 50, 50);
      const imageData = ctx.getImageData(0, 0, 50, 50).data;
      let r = 0,
        g = 0,
        b = 0,
        count = 0;
      for (let i = 0; i < imageData.length; i += 4) {
        r += imageData[i];
        g += imageData[i + 1];
        b += imageData[i + 2];
        count++;
      }
      r = Math.floor(r / count);
      g = Math.floor(g / count);
      b = Math.floor(b / count);
      const finalColor = `rgb(${r}, ${g}, ${b})`;
      setExtractedColor(finalColor);
      const yiq = (r * 299 + g * 587 + b * 114) / 1000;
      setContrastTextColor(yiq >= 128 ? "#111827" : "#ffffff");
    };
  };

  // Handle Journal Prompt or Initial Data
  React.useEffect(() => {
    if (initialTitle || initialContent) {
      if (initialTitle) setTitle(initialTitle);
      if (initialContent) setContent(initialContent);
      setEntryDate(getLocalDateStr());
      setIsModalOpen(true);
    }
  }, [initialTitle, initialContent]);

  // Handle Brain Dump Conversion
  React.useEffect(() => {
    if (convertingDump) {
      setTitle(convertingDump.title);
      setContent(convertingDump.description);
      setEntryDate(getLocalDateStr());
      setSelectedMood("neutral");
      setSelectedImages([]);
      setIsModalOpen(true);
    }
  }, [convertingDump]);

  // Handle Auto Trigger
  React.useEffect(() => {
    if (autoTrigger) {
      handleOpenNewEntry();
      if (onAutoTriggerHandled) onAutoTriggerHandled();
    }
  }, [autoTrigger, onAutoTriggerHandled]);

  const handleOpenNewEntry = () => {
    resetForm();
    setEntryDate(getLocalDateStr());
    setIsModalOpen(true);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const newImages: string[] = [];
      let processedCount = 0;

      Array.from(files).forEach((file: File) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const result = reader.result as string;
          newImages.push(result);
          processedCount++;

          if (processedCount === files.length) {
            const updatedList = [...selectedImages, ...newImages];
            setSelectedImages(updatedList);
            if (updatedList.length > 0) {
              extractColorFromImage(updatedList[0]);
            }
          }
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const saveNewEntry = () => {
    if (!content.trim() && !title.trim() && selectedImages.length === 0) return;

    const [y, m, d] = entryDate.split("-").map(Number);
    const selectedDateObj = new Date(y, m - 1, d);
    const now = new Date();
    selectedDateObj.setHours(
      now.getHours(),
      now.getMinutes(),
      now.getSeconds()
    );

    const tags =
      initialTags && initialTags.length > 0 ? initialTags : ["Entry"];

    const newEntry: JournalEntry = {
      id: Date.now().toString(),
      title: title.trim() || "Untitled Entry",
      content,
      mood: selectedMood,
      tags: tags,
      images: selectedImages,
      cardColor: selectedImages.length > 0 ? extractedColor : "#ffffff",
      textColor: selectedImages.length > 0 ? contrastTextColor : "#111827",
      createdAt: selectedDateObj.getTime(),
    };

    onAddEntry(newEntry);

    if (convertingDump && onConvertComplete) {
      onConvertComplete();
    }

    resetForm();
    setIsModalOpen(false);
  };

  const resetForm = () => {
    setTitle("");
    setContent("");
    setSelectedImages([]);
    setExtractedColor("#ffffff");
    setContrastTextColor("#111827");
    clearPrompt();
  };

  const closeModal = () => {
    setIsModalOpen(false);
    resetForm();
    if (onClearConvertingDump) {
      onClearConvertingDump();
    }
  };

  const removeImage = (index: number) => {
    const newList = selectedImages.filter((_, i) => i !== index);
    setSelectedImages(newList);
    if (newList.length === 0) {
      setExtractedColor("#ffffff");
      setContrastTextColor("#111827");
      if (fileInputRef.current) fileInputRef.current.value = "";
    } else if (index === 0) {
      extractColorFromImage(newList[0]);
    }
  };

  const filteredEntries = React.useMemo(() => {
    return currentViewEntries.filter((e) => {
      // Text Search Filter
      const matchesSearch =
        searchQuery === "" ||
        e.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        e.content.toLowerCase().includes(searchQuery.toLowerCase());

      if (!matchesSearch) return false;

      // Mood Filter
      if (activeFilter === "all") return true;
      return e.mood === activeFilter;
    });
  }, [currentViewEntries, activeFilter, searchQuery]);

  const groupedEntries = React.useMemo(() => {
    const groups: { date: string; entries: JournalEntry[] }[] = [];
    const sorted = [...filteredEntries].sort(
      (a, b) => b.createdAt - a.createdAt
    );
    sorted.forEach((entry) => {
      const d = new Date(entry.createdAt).toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
      });
      let g = groups.find((x) => x.date === d);
      if (!g) {
        g = { date: d, entries: [] };
        groups.push(g);
      }
      g.entries.push(entry);
    });
    return groups;
  }, [filteredEntries]);

  // Search Match Highlighter
  const highlightText = (text: string, search: string) => {
    if (!search.trim()) return text;
    const regex = new RegExp(`(${search.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')})`, 'gi');
    const parts = text.split(regex);
    return (
      <>
        {parts.map((part, i) =>
          regex.test(part) ? (
            <mark key={i} className="bg-yellow-100 text-black px-0.5 rounded font-bold">
              {part}
            </mark>
          ) : (
            part
          )
        )}
      </>
    );
  };

  if (viewingEntryId) {
    const entry = entries.find((e) => e.id === viewingEntryId);
    if (entry) {
      return (
        <JournalDetailView
          entry={entry}
          onBack={() => setViewingEntryId(null)}
          onUpdate={(updated) => {
            onUpdateEntry(updated);
            setViewingEntryId(null);
          }}
          onDelete={(id) => {
            onDeleteEntry(id);
            setViewingEntryId(null);
          }}
          onArchive={showArchived ? undefined : onArchiveEntry}
          onUnarchive={showArchived ? onUnarchiveEntry : undefined}
          highlightText={highlightText}
          searchQuery={searchQuery}
        />
      );
    }
  }

  return (
    <div className="w-full space-y-8 pb-20 px-4 md:px-0 bg-white">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-gray-100 pb-4 gap-4 bg-white z-10">
        <div>
          <h2 className="text-xl font-black text-[#2F4858] tracking-wider leading-none">
            Journal
          </h2>
          {showArchived ? (
            <span className="text-[9px] font-black text-orange-500 bg-orange-50 px-2 py-0.5 rounded-full uppercase tracking-wider mt-1 inline-block">
              Archived Logs
            </span>
          ) : (
            <p className="text-xs text-gray-500 mt-1 font-medium">
              Record daily insights, ADHD dumps, and quick updates.
            </p>
          )}
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search logs..."
              className="w-full bg-[#F5F7F6] border border-gray-200 pl-9 pr-4 py-2 rounded-loah text-xs focus:outline-none focus:border-black transition-colors"
            />
          </div>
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
            onClick={handleOpenNewEntry}
            className="bg-black text-white px-4 py-2 rounded-loah font-bold shadow-md hover:bg-gray-800 transition-colors flex items-center gap-2 text-xs"
          >
            <PenLine size={16} />{" "}
            <span>New Log</span>
          </button>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
        <button
          onClick={() => setActiveFilter("all")}
          className={`px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-wider transition-colors ${
            activeFilter === "all"
              ? "bg-[#5FA8A3] text-white"
              : "bg-[#F5F7F6] text-gray-500 hover:bg-gray-200"
          }`}
        >
          All
        </button>
        {MOODS.map((m) => (
          <button
            key={m.id}
            onClick={() => setActiveFilter(m.id)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-black uppercase tracking-wider transition-all border ${
              activeFilter === m.id
                ? "bg-black text-white shadow-md border-transparent"
                : "bg-white border-gray-200 text-gray-500 hover:bg-gray-50"
            }`}
          >
            <m.icon
              size={14}
              className={activeFilter === m.id ? "text-white" : m.color}
            />
            <span>{m.id}</span>
          </button>
        ))}
      </div>

      <div className="space-y-12">
        {groupedEntries.length > 0 ? (
          groupedEntries.map((group) => (
            <div key={group.date}>
              <div className="flex items-center gap-4 mb-4">
                <span className="bg-black text-white text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest">
                  {group.date}
                </span>
                <div className="h-px bg-gray-100 flex-1"></div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {group.entries.map((entry) => {
                  const moodInfo = MOODS.find((m) => m.id === entry.mood);
                  const MoodIcon = moodInfo?.icon || Smile;
                  const moodStyle = getMoodDetails(entry.mood);
                  const isDarkCard = entry.textColor === "#ffffff";
                  const bgColor = entry.cardColor || "#ffffff";
                  const txtColor = entry.textColor || "#111827";

                  const displayImages =
                    entry.images && entry.images.length > 0
                      ? entry.images
                      : entry.image
                      ? [entry.image]
                      : [];
                  const coverImage = displayImages[0];
                  const primaryTag =
                    entry.tags && entry.tags.length > 0 ? entry.tags[0] : null;

                  return (
                    <div key={entry.id} className="group h-full relative">
                      <div
                        onClick={() => setViewingEntryId(entry.id)}
                        className={`h-full flex flex-col rounded-loah-xl shadow-sm hover:shadow-md cursor-pointer transition-all duration-300 overflow-hidden border-2 border-l-8 ${moodStyle.border} ${
                          isDarkCard
                            ? "border-opacity-50"
                            : "border-gray-100 hover:border-gray-200"
                        }`}
                        style={{ backgroundColor: bgColor, color: txtColor }}
                      >
                        {coverImage && (
                          <div className="w-full aspect-[4/3] overflow-hidden relative">
                            <img
                              src={coverImage}
                              alt="Cover"
                              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent opacity-40"></div>
                            {displayImages.length > 1 && (
                              <div className="absolute bottom-2 right-2 bg-black/60 text-white text-[10px] px-2 py-1 rounded-full backdrop-blur-sm font-medium">
                                +{displayImages.length - 1}
                              </div>
                            )}
                          </div>
                        )}

                        <div className="p-5 flex-1 flex flex-col">
                          <div className="flex justify-between items-center mb-3">
                            <div className="flex items-center gap-2">
                              <span className="text-[9px] font-bold opacity-75">
                                {new Date(entry.createdAt).toLocaleTimeString(
                                  "en-US",
                                  { hour: "numeric", minute: "2-digit" }
                                )}
                              </span>
                              {primaryTag && (
                                <span
                                  className={`text-[8px] uppercase font-black tracking-wider px-1.5 py-0.5 rounded border opacity-75 ${
                                    isDarkCard
                                      ? "border-white/30"
                                      : "border-black/20"
                                  }`}
                                >
                                  {primaryTag}
                                </span>
                              )}
                            </div>
                            <MoodIcon size={16} className={moodInfo?.color} />
                          </div>

                          <h4 className="text-base font-black leading-snug mb-2 line-clamp-2">
                            {highlightText(entry.title, searchQuery)}
                          </h4>
                          {entry.content && (
                            <p className="text-xs line-clamp-4 opacity-80 font-light whitespace-pre-wrap flex-1 leading-relaxed">
                              {highlightText(entry.content, searchQuery)}
                            </p>
                          )}
                        </div>
                      </div>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          showArchived
                            ? onUnarchiveEntry(entry.id)
                            : onArchiveEntry(entry.id);
                        }}
                        className="absolute top-2 right-2 p-2 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity text-white"
                        title={showArchived ? "Restore" : "Archive"}
                      >
                        {showArchived ? (
                          <RefreshCcw size={12} />
                        ) : (
                          <Archive size={12} />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-32 border-2 border-dashed border-gray-100 rounded-loah-xl">
            <p className="text-gray-400 font-medium text-xs">
              {showArchived ? "No archived logs." : "Your timeline is empty."}
            </p>
            {!showArchived && (
              <button
                onClick={handleOpenNewEntry}
                className="mt-4 text-black font-bold text-xs border-b border-black"
              >
                Write your first entry
              </button>
            )}
          </div>
        )}
      </div>

      {/* Creation Modal - Optimized for Mobile with ADHD prompts */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-end md:items-center justify-center md:p-4 bg-black/40 backdrop-blur-sm animate-fade-in">
          <div className="bg-white w-full h-full md:h-auto md:max-h-[85vh] md:rounded-loah-xl md:max-w-2xl shadow-2xl overflow-hidden flex flex-col transition-all duration-300">
            <div className="px-5 py-3 border-b border-gray-100 flex justify-between items-center bg-gray-50/50 shrink-0">
              <h2 className="text-[10px] font-black text-gray-500 uppercase tracking-widest">
                {convertingDump ? "Convert to Log" : "New Entry"}
              </h2>
              <button
                onClick={closeModal}
                className="text-gray-400 hover:text-gray-900 hover:bg-[#F5F7F6] p-1.5 rounded-full transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 md:p-8 space-y-6 no-scrollbar">
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-xs font-bold text-gray-500">
                  <Calendar size={14} />
                  <input
                    type="date"
                    value={entryDate}
                    onChange={(e) => setEntryDate(e.target.value)}
                    className="bg-transparent focus:outline-none hover:text-black cursor-pointer text-[10px] uppercase tracking-wide font-black"
                  />
                </div>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Title (e.g., Daily Reflection)"
                  className="w-full bg-transparent text-xl md:text-2xl font-black text-gray-900 placeholder-gray-300 focus:outline-none"
                  autoFocus
                />
              </div>

              {/* ADHD Prompt Chips Section */}
              {!convertingDump && (
                <div className="bg-[#F5F7F6] p-4 rounded-loah border border-gray-200 space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-[9px] font-black text-[#2F4858] uppercase tracking-widest flex items-center gap-1.5">
                      <HelpCircle size={12} className="text-[#5FA8A3]" /> ADHD Writing Aids
                    </span>
                    <button
                      onClick={shufflePrompts}
                      className="text-[9px] font-black text-[#5FA8A3] uppercase hover:underline"
                    >
                      Shuffle prompts
                    </button>
                  </div>
                  <div className="flex flex-col gap-2">
                    {activePrompts.map((pText, i) => (
                      <button
                        key={i}
                        onClick={() => {
                          setContent((prev) =>
                            prev.trim() ? prev + "\n\n" + pText : pText
                          );
                        }}
                        className="text-left bg-white hover:bg-gray-50 border border-gray-200 rounded-loah px-3 py-2 text-xs font-medium text-gray-600 shadow-sm leading-relaxed transition-all active:scale-[0.99]"
                      >
                        {pText}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {selectedImages.length > 0 && (
                <div className="flex gap-4 overflow-x-auto pb-4 no-scrollbar">
                  {selectedImages.map((img, idx) => (
                    <div
                      key={idx}
                      className="relative inline-block shrink-0 group animate-fade-in"
                    >
                      <img
                        src={img}
                        alt="Preview"
                        className="h-32 w-32 md:h-40 md:w-40 rounded-loah-xl border border-gray-200 object-cover shadow-sm"
                      />
                      <button
                        onClick={() => removeImage(idx)}
                        className="absolute top-2 right-2 bg-black/50 hover:bg-red-500 text-white p-1.5 rounded-full backdrop-blur-sm transition-colors opacity-0 group-hover:opacity-100"
                      >
                        <X size={14} />
                      </button>
                      {idx === 0 && (
                        <span className="absolute bottom-2 left-2 bg-black/60 text-white text-[9px] px-2 py-1 rounded-full font-black uppercase tracking-wider backdrop-blur-sm">
                          Cover
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Capture your thoughts, ideas, or reflection answers..."
                className="w-full flex-1 min-h-[180px] md:min-h-[220px] bg-transparent text-sm text-gray-700 placeholder-gray-400 focus:outline-none resize-none leading-relaxed no-scrollbar"
              />
            </div>

            <div className="p-4 border-t border-gray-100 bg-gray-50/50 flex flex-col md:flex-row justify-between gap-4 shrink-0 pb-safe">
              <div className="flex gap-2 justify-between md:justify-start w-full md:w-auto">
                <div className="flex gap-2">
                  {MOODS.map((mood) => (
                    <button
                      key={mood.id}
                      onClick={() => setSelectedMood(mood.id)}
                      className={`p-2 rounded-loah transition-all ${
                        selectedMood === mood.id
                          ? "bg-black text-white shadow-md"
                          : "text-gray-400 hover:bg-gray-100"
                      }`}
                    >
                      <mood.icon size={18} />
                    </button>
                  ))}
                </div>
                <div className="w-px h-8 bg-gray-200 hidden md:block"></div>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  ref={fileInputRef}
                  className="hidden"
                  onChange={handleImageUpload}
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="text-gray-400 hover:text-black hover:bg-gray-100 p-2 rounded-loah transition-colors"
                  title="Add Images"
                >
                  <ImageIcon size={18} />
                </button>
              </div>

              <div className="flex gap-3 w-full md:w-auto">
                <button
                  onClick={closeModal}
                  className="flex-1 md:flex-none px-5 py-2.5 text-xs font-bold text-gray-500 hover:bg-gray-200 rounded-loah transition-colors"
                >
                  Discard
                </button>
                <button
                  onClick={saveNewEntry}
                  disabled={
                    !content.trim() &&
                    !title.trim() &&
                    selectedImages.length === 0
                  }
                  className="flex-1 md:flex-none px-6 py-2.5 text-xs font-bold text-white bg-black hover:bg-gray-900 disabled:bg-gray-300 disabled:text-gray-500 rounded-loah transition-colors flex items-center justify-center gap-2 shadow-md"
                >
                  <Save size={16} /> Save Log
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const JournalDetailView: React.FC<{
  entry: JournalEntry;
  onBack: () => void;
  onUpdate: (entry: JournalEntry) => void;
  onDelete: (id: string) => void;
  onArchive?: (id: string) => void;
  onUnarchive?: (id: string) => void;
  highlightText: (text: string, search: string) => React.ReactNode;
  searchQuery: string;
}> = ({ entry, onBack, onUpdate, onDelete, onArchive, onUnarchive, highlightText, searchQuery }) => {
  const [isEditing, setIsEditing] = React.useState(false);

  // Edit State
  const [title, setTitle] = React.useState(entry.title);
  const [content, setContent] = React.useState(entry.content);
  const [mood, setMood] = React.useState<Mood>(entry.mood);
  const initialImages =
    entry.images && entry.images.length > 0
      ? entry.images
      : entry.image
      ? [entry.image]
      : [];
  const [images, setImages] = React.useState<string[]>(initialImages);

  // Carousel State
  const [activeSlide, setActiveSlide] = React.useState(0);
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const fileRef = React.useRef<HTMLInputElement>(null);

  const handleSave = () => {
    onUpdate({
      ...entry,
      title,
      content,
      mood,
      images: images,
      image: images.length > 0 ? images[0] : undefined,
    });
    setIsEditing(false);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      Array.from(files).forEach((file: File) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          setImages((prev) => [...prev, reader.result as string]);
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const handleRemoveImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleScroll = () => {
    if (scrollRef.current) {
      const scrollLeft = scrollRef.current.scrollLeft;
      const width = scrollRef.current.clientWidth;
      const index = Math.round(scrollLeft / width);
      setActiveSlide(index);
    }
  };

  const MoodIcon =
    MOODS.find((m) => m.id === (isEditing ? mood : entry.mood))?.icon || Smile;
  const moodStyle = getMoodDetails(isEditing ? mood : entry.mood);

  return (
    <div className="w-full bg-white min-h-full animate-fade-in pb-20">
      <div className="sticky top-0 bg-white/90 backdrop-blur-md z-30 px-6 py-4 flex justify-between items-center border-b border-gray-100">
        <button
          onClick={onBack}
          className="flex items-center gap-2 px-3 py-2 hover:bg-[#F5F7F6] rounded-loah transition-all text-gray-600 font-medium text-xs"
        >
          <ArrowLeft size={16} /> Back
        </button>

        <div className="flex items-center gap-2">
          {isEditing ? (
            <>
              <button
                onClick={() => setIsEditing(false)}
                className="px-4 py-2 text-xs text-gray-500 font-bold hover:text-black"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                className="bg-black text-white px-5 py-2 rounded-loah text-xs font-bold flex items-center gap-2 shadow-md"
              >
                <Check size={14} /> Done
              </button>
            </>
          ) : (
            <>
              {onArchive && (
                <button
                  onClick={() => {
                    onArchive(entry.id);
                    onBack();
                  }}
                  className="p-2 bg-[#F5F7F6] hover:bg-gray-200 text-gray-600 hover:text-black rounded-loah transition-colors"
                  title="Archive"
                >
                  <Archive size={16} />
                </button>
              )}
              {onUnarchive && (
                <button
                  onClick={() => {
                    onUnarchive(entry.id);
                    onBack();
                  }}
                  className="p-2 bg-[#F5F7F6] hover:bg-gray-200 text-gray-600 hover:text-black rounded-loah transition-colors"
                  title="Unarchive"
                >
                  <RefreshCcw size={16} />
                </button>
              )}
              <button
                onClick={() => onDelete(entry.id)}
                className="p-2 hover:bg-red-50 text-gray-400 hover:text-red-500 rounded-loah transition-colors"
                title="Delete Entry"
              >
                <Trash2 size={16} />
              </button>
              <button
                onClick={() => setIsEditing(true)}
                className="bg-[#F5F7F6] hover:bg-black hover:text-white text-gray-900 px-4 py-2 rounded-loah text-xs font-bold flex items-center gap-2 transition-all"
              >
                <Edit2 size={14} /> Edit
              </button>
            </>
          )}
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-6 py-10 space-y-8">
        <div className="space-y-4">
          {isEditing ? (
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Entry Title"
              className="w-full text-2xl md:text-3xl font-black text-gray-900 bg-transparent border-none p-0 focus:ring-0 focus:outline-none placeholder-gray-300"
            />
          ) : (
            <h1 className="text-2xl md:text-3xl font-black text-[#2F4858] leading-tight">
              {highlightText(title, searchQuery)}
            </h1>
          )}

          <div className="text-xs text-gray-500 font-bold flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-2 bg-[#F5F7F6] px-3 py-1 rounded-full border border-gray-100">
              <Calendar size={14} />
              {new Date(entry.createdAt).toLocaleString("en-US", {
                weekday: "short",
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
            </span>
            <span className="flex items-center gap-1 font-mono text-[10px]">
              {new Date(entry.createdAt).toLocaleTimeString("en-US", {
                hour: "numeric",
                minute: "2-digit",
              })}
            </span>
            {!isEditing && (
              <span className={`flex items-center gap-1.5 px-3 py-1 rounded-full border-2 ${moodStyle.lightBorder} ${moodStyle.bg}`}>
                <MoodIcon
                  size={14}
                  className={MOODS.find((m) => m.id === entry.mood)?.color}
                />
                <span className="capitalize text-gray-700">{entry.mood}</span>
              </span>
            )}
            {entry.tags && entry.tags.length > 0 && (
              <span className="bg-black text-white px-2.5 py-0.5 rounded text-[9px] font-black uppercase tracking-widest">
                {entry.tags[0]}
              </span>
            )}
          </div>
        </div>

        {isEditing && (
          <div className="flex gap-2 py-2">
            {MOODS.map((m) => (
              <button
                key={m.id}
                onClick={() => setMood(m.id)}
                className={`p-2 rounded-loah transition-all ${
                  mood === m.id
                    ? "bg-black text-white scale-115 shadow-md"
                    : "bg-gray-50 text-gray-400 hover:bg-gray-100"
                }`}
              >
                <m.icon size={18} />
              </button>
            ))}
          </div>
        )}

        {isEditing && (
          <div className="space-y-2">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {images.map((img, idx) => (
                <div key={idx} className="relative group aspect-square">
                  <img
                    src={img}
                    alt={`Uploaded ${idx}`}
                    className="w-full h-full object-cover rounded-loah-xl border border-gray-200"
                  />
                  <button
                    onClick={() => handleRemoveImage(idx)}
                    className="absolute top-2 right-2 bg-white/90 shadow-sm p-1.5 rounded-full text-gray-600 hover:text-red-500 transition-colors"
                  >
                    <X size={14} />
                  </button>
                </div>
              ))}
              <button
                onClick={() => fileRef.current?.click()}
                className="aspect-square bg-gray-50 border-2 border-dashed border-gray-200 rounded-loah-xl flex flex-col items-center justify-center text-gray-400 hover:border-black hover:text-black transition-colors"
              >
                <Plus size={20} />
                <span className="text-[10px] font-bold mt-2">Add Image</span>
              </button>
            </div>
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              ref={fileRef}
              onChange={handleImageUpload}
            />
          </div>
        )}

        {!isEditing && images.length > 0 && (
          <div className="relative group rounded-loah-xl overflow-hidden bg-gray-50 border border-gray-100">
            <div
              ref={scrollRef}
              onScroll={handleScroll}
              className="w-full flex overflow-x-auto snap-x snap-mandatory no-scrollbar"
            >
              {images.map((img, idx) => (
                <div
                  key={idx}
                  className="w-full flex-shrink-0 snap-center flex justify-center bg-gray-100/50"
                >
                  <img
                    src={img}
                    alt={`Slide ${idx}`}
                    className="h-[50vh] object-contain"
                  />
                </div>
              ))}
            </div>
            {images.length > 1 && (
              <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-2">
                {images.map((_, idx) => (
                  <div
                    key={idx}
                    className={`w-2 h-2 rounded-full shadow-sm transition-all ${
                      activeSlide === idx
                        ? "bg-white w-6"
                        : "bg-white/50 hover:bg-white/80"
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {isEditing ? (
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="w-full h-[50vh] resize-none bg-transparent text-sm leading-relaxed text-gray-800 focus:outline-none no-scrollbar p-2"
            placeholder="Write something..."
          />
        ) : (
          <div className="text-sm leading-loose text-gray-700 whitespace-pre-wrap max-w-none prose prose-gray font-light">
            {highlightText(content, searchQuery)}
          </div>
        )}
      </div>
    </div>
  );
};
export const JournalModule = React.memo(_JournalModule);
export default JournalModule;
