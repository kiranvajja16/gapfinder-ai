
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  FileText,
  BookOpen,
  Target,
  ClipboardList,
  Brain,
  CalendarDays,
  MessageSquare,
  User,
} from "lucide-react";

const links = [
  { name: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { name: "Documents", path: "/documents", icon: FileText },
  { name: "Topics", path: "/topics", icon: BookOpen },
  { name: "Topic Coverage", path: "/topic-coverage", icon: Target },
  { name: "Diagnostic Quiz", path: "/quiz", icon: ClipboardList },
  { name: "Knowledge Gaps", path: "/knowledge-gaps", icon: Brain },
  { name: "Revision Planner", path: "/revision-planner", icon: CalendarDays },
  { name: "Study Assistant", path: "/study-assistant", icon: MessageSquare },
  { name: "Profile", path: "/profile", icon: User },
];

function Sidebar() {
  return (
    <aside className="w-64 shrink-0 border-r bg-white p-4">
      <nav className="space-y-2">
        {links.map(({ name, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium ${
                isActive
                  ? "bg-indigo-600 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`
            }
          >
            <Icon size={18} />
            {name}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}

export default Sidebar;
