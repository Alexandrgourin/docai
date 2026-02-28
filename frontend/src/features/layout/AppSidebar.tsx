import { type FC } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { MessageSquare, FileText, LogOut } from "lucide-react";
import { useAuthStore } from "@/shared/stores/authStore";
import { ThreadList } from "@/components/assistant-ui/thread-list";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/shared/components/cn";

export const AppSidebar: FC = () => {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  const navItems = [
    { path: "/chat", label: "Чат", icon: MessageSquare },
    { path: "/documents", label: "Документы", icon: FileText },
  ];

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const initials = user?.full_name
    ?.split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2) || "??";

  return (
    <aside className="flex h-full w-[280px] flex-col bg-gray-900 text-gray-100">
      {/* Logo */}
      <div className="flex items-center gap-2 px-4 py-5 border-b border-gray-800">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-600 font-bold text-white text-sm">
          D
        </div>
        <span className="text-lg font-semibold">DocAI</span>
      </div>

      {/* Navigation */}
      <nav className="px-2 py-3 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname.startsWith(item.path);
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={cn(
                "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                isActive
                  ? "bg-gray-800 text-white"
                  : "text-gray-400 hover:bg-gray-800 hover:text-white",
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Thread list (only on /chat) */}
      {location.pathname.startsWith("/chat") && (
        <div className="flex-1 overflow-y-auto border-t border-gray-800 px-2 py-3">
          <p className="mb-2 px-3 text-xs font-medium uppercase tracking-wider text-gray-500">
            Чаты
          </p>
          <ThreadList />
        </div>
      )}

      {/* Spacer if not on chat */}
      {!location.pathname.startsWith("/chat") && <div className="flex-1" />}

      {/* User profile */}
      <div className="border-t border-gray-800 p-3">
        <div className="flex items-center gap-3">
          <Avatar className="h-8 w-8">
            <AvatarFallback className="bg-primary-700 text-white text-xs">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="truncate text-sm font-medium text-gray-200">{user?.full_name}</p>
            <p className="truncate text-xs text-gray-500">{user?.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-800 hover:text-gray-300 transition-colors"
            title="Выйти"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
};
