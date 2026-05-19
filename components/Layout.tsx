import * as React from "react";
import { ViewState } from "../types";
import {
  LayoutDashboard,
  ListTodo,
  PlayCircle,
  BookOpen,
  Calendar as CalendarIcon,
  StickyNote,
  Trash2,
  Brain,
  Briefcase,
  CheckCircle,
  Minus,
  Plus,
  Settings,
  LogOut,
  User,
} from "lucide-react";

interface LayoutProps {
  children: React.ReactNode;
  currentView: ViewState;
  onViewChange: (view: ViewState) => void;
  miniPlayer?: React.ReactNode;
  uiScale: number;
  onScaleChange: (scale: number) => void;
  syncIndicator?: React.ReactNode;
  onSettingsClick: () => void;
  userProfile: any;
  onSignOut: () => void;
}

const VIEW_ICONS: Record<string, any> = {
  dashboard: LayoutDashboard,
  dump: Brain,
  trash: Trash2,
  calendar: CalendarIcon,
  tasks: ListTodo,
  projects: Briefcase,
  habits: CheckCircle,
  routines: PlayCircle,
  notes: StickyNote,
  journal: BookOpen,
  settings: LayoutDashboard,
  activity: LayoutDashboard,
};

const MOBILE_NAV_GROUPS = [
  { id: "dash_group", views: ["dashboard"] as ViewState[] },
  { id: "capture_group", views: ["dump", "trash"] as ViewState[] },
  { id: "plan_group", views: ["calendar", "tasks", "projects"] as ViewState[] },
  { id: "habit_group", views: ["habits", "routines"] as ViewState[] },
  { id: "record_group", views: ["notes", "journal"] as ViewState[] },
];

export const Layout: React.FC<LayoutProps> = ({
  children,
  currentView,
  onViewChange,
  miniPlayer,
  uiScale,
  onScaleChange,
  syncIndicator,
  onSettingsClick,
  userProfile,
  onSignOut,
}) => {
  const navItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "dump", label: "Brain Dump", icon: Brain },
    { id: "projects", label: "Projects", icon: Briefcase },
    { id: "habits", label: "Habits", icon: CheckCircle },
    { id: "calendar", label: "Calendar", icon: CalendarIcon },
    { id: "tasks", label: "Tasks", icon: ListTodo },
    { id: "routines", label: "Routines", icon: PlayCircle },
    { id: "notes", label: "Notes", icon: StickyNote },
    { id: "journal", label: "Journal", icon: BookOpen },
    { id: "trash", label: "Trash", icon: Trash2 },
  ];

  const isFullWidthView =
    currentView === "calendar" ||
    currentView === "notes" ||
    currentView === "projects" ||
    currentView === "habits" ||
    currentView === "dump" ||
    currentView === "tasks";

  const handleZoom = (direction: "in" | "out") => {
    const step = 0.1;
    const newScale = direction === "in" ? uiScale + step : uiScale - step;
    onScaleChange(
      Math.max(0.5, Math.min(1.5, parseFloat(newScale.toFixed(1))))
    );
  };

  const resetZoom = () => onScaleChange(1);

  const handleMobileNavClick = (views: ViewState[]) => {
    if (views.includes(currentView)) {
      const currentIndex = views.indexOf(currentView);
      const nextIndex = (currentIndex + 1) % views.length;
      onViewChange(views[nextIndex]);
    } else {
      onViewChange(views[0]);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-[#F5F7F6] text-gray-900 font-sans overflow-hidden flex transition-all duration-200 ease-out"
      style={{
        zoom: uiScale,
        height: `calc(100dvh / ${uiScale})`,
        width: `calc(100vw / ${uiScale})`,
      }}
    >
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 bg-white border-r border-[#E5E7EB] p-6 shadow-sm z-[70] relative shrink-0 h-full">
        {/* Brand Header */}
        <div className="flex items-center justify-between mb-6 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-loah bg-[#5FA8A3] flex items-center justify-center shadow-inner">
              <span className="font-black text-white text-sm select-none">L</span>
            </div>
            <h1 className="text-lg font-black tracking-wider text-[#2F4858]">
              LOAH
            </h1>
          </div>
          
          {/* Settings Trigger Icon */}
          <button
            onClick={onSettingsClick}
            className="p-1.5 text-gray-400 hover:text-[#5FA8A3] hover:bg-gray-50 rounded-loah transition-all active:scale-95"
            title="Settings"
          >
            <Settings size={18} />
          </button>
        </div>

        {/* User Card */}
        {userProfile && (
          <div className="mb-5 px-3 py-2.5 bg-[#F5F7F6] border border-[#E5E7EB] rounded-loah flex items-center gap-2.5 shrink-0 animate-fade-in">
            <div className="w-8 h-8 rounded-full bg-[#DDEBE8] border border-[#5FA8A3] flex items-center justify-center shrink-0">
              <User size={14} className="text-[#2F4858]" />
            </div>
            <div className="overflow-hidden min-w-0 flex-1">
              <p className="text-xs font-bold text-[#2F4858] truncate">{userProfile.displayName}</p>
              <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Sync Active</span>
            </div>
            <button
              onClick={onSignOut}
              className="p-1 text-gray-400 hover:text-red-500 rounded hover:bg-white active:scale-95 transition-all"
              title="Sign Out"
            >
              <LogOut size={14} />
            </button>
          </div>
        )}

        {/* Mini Player Section (if active) */}
        {miniPlayer && (
          <div className="mb-5 animate-fade-in shrink-0">{miniPlayer}</div>
        )}

        {/* Sidebar Nav */}
        <nav className="flex-1 space-y-0.5 overflow-y-auto no-scrollbar -mr-2 pr-2 min-h-0">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => onViewChange(item.id as ViewState)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-loah transition-all duration-150 active:scale-[0.98] ${
                currentView === item.id
                  ? "bg-[#DDEBE8] text-[#2F4858] font-bold shadow-inner"
                  : "text-gray-500 hover:bg-[#F5F7F6] hover:text-gray-900"
              }`}
            >
              <item.icon
                size={18}
                strokeWidth={currentView === item.id ? 2.5 : 2}
                className={currentView === item.id ? "text-[#5FA8A3]" : "text-gray-400"}
              />
              <span className="text-sm">{item.label}</span>
            </button>
          ))}
        </nav>

        {/* Footer Zoom & Sync controls */}
        {currentView !== "routine-player" && (
          <div
            className="mt-auto pt-4 border-t border-gray-100 shrink-0 space-y-3"
            style={{ zoom: 1 / uiScale }}
          >
            {/* Sync Indicator Placement */}
            {syncIndicator && (
              <div className="flex justify-center w-full">
                {syncIndicator}
              </div>
            )}

            <div className="bg-gray-50 rounded-loah p-1 flex items-center justify-between border border-[#E5E7EB] shadow-inner">
              <button
                onClick={() => handleZoom("out")}
                className="p-1.5 hover:bg-white hover:shadow-sm rounded-loah text-gray-500 hover:text-black transition-all active:scale-90"
                title="Zoom Out"
              >
                <Minus size={14} />
              </button>
              <span
                className="text-xs font-bold text-gray-500 tabular-nums cursor-pointer select-none"
                onDoubleClick={resetZoom}
                title="Double click to reset"
              >
                {Math.round(uiScale * 100)}%
              </span>
              <button
                onClick={() => handleZoom("in")}
                className="p-1.5 hover:bg-white hover:shadow-sm rounded-loah text-gray-500 hover:text-black transition-all active:scale-90"
                title="Zoom In"
              >
                <Plus size={14} />
              </button>
            </div>
          </div>
        )}
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-full overflow-hidden relative bg-[#F5F7F6]">
        {/* Conditional container: Full width/height for certain modules, padded scrollable for others */}
        <div
          className={`flex-1 flex flex-col h-full ${
            isFullWidthView
              ? "overflow-hidden p-0"
              : "overflow-y-auto p-4 md:p-6 pb-24 md:pb-12 no-scrollbar"
          }`}
        >
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 pb-safe z-[70] h-16 shrink-0 shadow-lg">
        {miniPlayer && (
          <div className="absolute bottom-full left-0 right-0 p-2 bg-gradient-to-t from-white to-transparent pointer-events-none">
            <div className="pointer-events-auto">{miniPlayer}</div>
          </div>
        )}
        <div className="flex justify-around items-center h-full px-2 relative">
          {MOBILE_NAV_GROUPS.map((group) => {
            const isActive = group.views.includes(currentView);
            const viewToRender = isActive ? currentView : group.views[0];
            const IconComponent = VIEW_ICONS[viewToRender] || LayoutDashboard;

            return (
              <button
                key={group.id}
                onClick={() => handleMobileNavClick(group.views)}
                className={`flex flex-col items-center justify-center w-full h-full active:scale-90 transition-all ${
                  isActive ? "text-[#5FA8A3]" : "text-gray-400"
                }`}
              >
                <IconComponent size={22} strokeWidth={isActive ? 2.5 : 2} />
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
export default Layout;
