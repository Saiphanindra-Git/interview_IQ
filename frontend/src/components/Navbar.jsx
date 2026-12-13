import { Link, useNavigate } from "react-router-dom";
import { FaRobot, FaSignOutAlt, FaUser, FaSun, FaMoon } from "react-icons/fa";
import { authService } from "../services/api";
import { useTheme } from "../context/ThemeContext";

function Navbar() {
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();
  const isAuth = authService.isAuthenticated();
  const user = authService.getUser();
  const email = authService.getEmail();

  const handleLogout = () => {
    authService.clear();
    navigate("/login");
  };

  return (
    <nav className="flex items-center justify-between bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-8 py-4 shadow-sm border-b border-gray-100 dark:border-slate-800 transition-colors duration-200 lg:px-12 sticky top-0 z-50">
      {/* Logo */}
      <Link to="/" className="group flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-purple-600 text-white shadow-md shadow-indigo-100 dark:shadow-indigo-900/30">
          <FaRobot className="text-xl" />
        </div>
        <div>
          <h1 className="text-xl font-extrabold text-gray-900 dark:text-white transition group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
            InterviewIQ AI
          </h1>
          <p className="text-[10px] text-gray-400 dark:text-gray-400">
            Adaptive AI Interview Coach
          </p>
        </div>
      </Link>

      {/* Navigation */}
      <div className="flex items-center gap-3 md:gap-5">
        <Link
          to="/"
          className="text-sm font-medium text-gray-600 dark:text-gray-300 transition hover:text-indigo-600 dark:hover:text-indigo-400 hidden md:block"
        >
          Home
        </Link>

        {isAuth ? (
          <>
            <Link
              to="/dashboard"
              className="text-sm font-medium text-gray-600 dark:text-gray-300 transition hover:text-indigo-600 dark:hover:text-indigo-400"
            >
              Dashboard
            </Link>

            <Link
              to="/interview-setup"
              className="rounded-xl bg-gradient-to-r from-indigo-600 to-blue-500 px-4 py-2 text-xs font-bold text-white shadow-sm hover:shadow-md transition hover:brightness-105"
            >
              Start Interview
            </Link>

            <div className="flex items-center gap-2 pl-2 border-l border-gray-200 dark:border-slate-700">
              <span className="text-xs font-semibold text-gray-700 dark:text-gray-200 hidden sm:inline flex items-center gap-1">
                <FaUser className="text-gray-400 dark:text-gray-400 text-xs" />
                {user?.name || (email ? email.split("@")[0] : "User")}
              </span>
              <button
                onClick={handleLogout}
                title="Logout"
                className="rounded-xl border border-gray-200 dark:border-slate-700 p-2 text-xs font-semibold text-gray-500 dark:text-gray-400 transition hover:bg-red-50 dark:hover:bg-red-950/30 hover:text-red-600 dark:hover:text-red-400 hover:border-red-200 dark:hover:border-red-800"
              >
                <FaSignOutAlt />
              </button>
            </div>
          </>
        ) : (
          <>
            <Link
              to="/login"
              className="rounded-xl border border-indigo-200 dark:border-indigo-800 px-4 py-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400 transition hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
            >
              Sign In
            </Link>

            <Link
              to="/register"
              className="rounded-xl bg-gradient-to-r from-indigo-600 to-blue-500 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-indigo-100 dark:shadow-indigo-950/50 transition hover:-translate-y-0.5 hover:shadow-lg"
            >
              Get Started
            </Link>
          </>
        )}

        {/* Dark Mode Toggle */}
        <button
          onClick={toggleTheme}
          type="button"
          aria-label="Toggle Dark Mode"
          title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-gray-200 bg-gray-50 text-gray-700 shadow-sm transition hover:bg-gray-100 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-400 dark:hover:bg-slate-700 hover:scale-105 active:scale-95"
        >
          {isDark ? <FaSun className="text-base text-amber-400" /> : <FaMoon className="text-base text-slate-700" />}
        </button>
      </div>
    </nav>
  );
}

export default Navbar;