
import { useNavigate } from "react-router-dom";

function Navbar() {
  const navigate = useNavigate();

  const logout = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };

  return (
    <header className="flex items-center justify-between border-b bg-white px-6 py-4">
      <h1 className="text-xl font-bold text-indigo-600">GapFinder AI</h1>

      <div className="flex items-center gap-4">
        <span className="hidden text-sm text-slate-500 sm:block">
          AI-Powered Study Assistant
        </span>
        <button
          onClick={logout}
          className="rounded-lg bg-red-50 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-100"
        >
          Logout
        </button>
      </div>
    </header>
  );
}

export default Navbar;
