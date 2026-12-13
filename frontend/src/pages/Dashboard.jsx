import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  FaRobot,
  FaPlus,
  FaHistory,
  FaChartLine,
  FaAward,
  FaCalendarCheck,
  FaArrowRight,
  FaSpinner,
} from "react-icons/fa";
import Navbar from "../components/Navbar";
import { authService, interviewAPI } from "../services/api";

function Dashboard() {
  const navigate = useNavigate();
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const user = authService.getUser();
  const email = authService.getEmail();

  useEffect(() => {
    if (!authService.isAuthenticated()) {
      navigate("/login");
      return;
    }

    interviewAPI
      .getAllInterviews()
      .then((data) => {
        setInterviews(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        console.error("Error fetching interviews:", err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [navigate]);

  const totalInterviews = interviews.length;
  const completedInterviews = interviews.filter((i) => i.status === "COMPLETED").length;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors duration-200">
      <Navbar />

      <main className="max-w-7xl mx-auto px-6 py-10 lg:px-12">
        {/* Dashboard Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-white dark:bg-slate-900 dark:border-indigo-900/50 px-3.5 py-1 text-xs font-semibold text-indigo-700 dark:text-indigo-400 shadow-sm">
              <FaRobot className="text-indigo-500" />
              AI Candidate Dashboard
            </div>
            <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white">
              Welcome back, {user?.name || (email ? email.split("@")[0] : "Candidate")}!
            </h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Track your AI interview performance and practice targeted questions.
            </p>
          </div>

          <button
            onClick={() => navigate("/interview-setup")}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-500 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-200 dark:shadow-indigo-950/50 transition hover:-translate-y-0.5 hover:shadow-xl"
          >
            <FaPlus />
            New AI Interview
          </button>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 mb-10">
          {/* Total Interviews */}
          <div className="rounded-3xl bg-white dark:bg-slate-900 p-6 shadow-xl shadow-indigo-50/50 dark:shadow-none border border-gray-100 dark:border-slate-800">
            <div className="flex items-center justify-between text-indigo-600 dark:text-indigo-400 mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                Total Sessions
              </span>
              <FaHistory className="text-xl" />
            </div>
            <p className="text-3xl font-extrabold text-gray-900 dark:text-white">
              {totalInterviews}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Interviews configured</p>
          </div>

          {/* Completed Interviews */}
          <div className="rounded-3xl bg-white dark:bg-slate-900 p-6 shadow-xl shadow-indigo-50/50 dark:shadow-none border border-gray-100 dark:border-slate-800">
            <div className="flex items-center justify-between text-purple-600 dark:text-purple-400 mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                Completed
              </span>
              <FaCalendarCheck className="text-xl" />
            </div>
            <p className="text-3xl font-extrabold text-gray-900 dark:text-white">
              {completedInterviews}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Evaluated sessions</p>
          </div>

          {/* Job Readiness */}
          <div className="rounded-3xl bg-white dark:bg-slate-900 p-6 shadow-xl shadow-indigo-50/50 dark:shadow-none border border-gray-100 dark:border-slate-800">
            <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400 mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                Job Readiness
              </span>
              <FaAward className="text-xl" />
            </div>
            <p className="text-3xl font-extrabold text-gray-900 dark:text-white">
              {totalInterviews > 0 ? "85%" : "0%"}
            </p>
            <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1 font-medium">
              {totalInterviews > 0 ? "Targeting Top 15%" : "Take interview to measure"}
            </p>
          </div>

          {/* Adaptive Level */}
          <div className="rounded-3xl bg-white dark:bg-slate-900 p-6 shadow-xl shadow-indigo-50/50 dark:shadow-none border border-gray-100 dark:border-slate-800">
            <div className="flex items-center justify-between text-blue-600 dark:text-blue-400 mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                AI Difficulty
              </span>
              <FaChartLine className="text-xl" />
            </div>
            <p className="text-3xl font-extrabold text-gray-900 dark:text-white">Adaptive</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Gemini AI Model</p>
          </div>
        </div>

        {/* Quick Launch Interview Types */}
        <div className="mb-10 rounded-3xl bg-white dark:bg-slate-900 p-8 shadow-xl shadow-indigo-50/50 dark:shadow-none border border-gray-100 dark:border-slate-800">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
            Start a Personalized AI Practice Session
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
            Upload your resume and choose an interview domain to begin tailored simulation:
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <button
              onClick={() => navigate("/interview-setup?type=TECHNICAL")}
              className="p-5 text-left rounded-2xl border border-indigo-100 dark:border-indigo-900/50 bg-indigo-50/50 dark:bg-indigo-950/20 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition group hover:shadow-md"
            >
              <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase">Core Skills</span>
              <h3 className="text-base font-bold text-gray-900 dark:text-white mt-1">Technical Round</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Algorithms, system architecture & frameworks</p>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400 mt-3 group-hover:translate-x-1 transition">
                Start Now <FaArrowRight />
              </span>
            </button>

            <button
              onClick={() => navigate("/interview-setup?type=HR")}
              className="p-5 text-left rounded-2xl border border-purple-100 dark:border-purple-900/50 bg-purple-50/50 dark:bg-purple-950/20 hover:bg-purple-50 dark:hover:bg-purple-950/40 transition group hover:shadow-md"
            >
              <span className="text-xs font-bold text-purple-600 dark:text-purple-400 uppercase">Culture & Background</span>
              <h3 className="text-base font-bold text-gray-900 dark:text-white mt-1">HR Screening</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Communication, motivation & team fit</p>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-purple-600 dark:text-purple-400 mt-3 group-hover:translate-x-1 transition">
                Start Now <FaArrowRight />
              </span>
            </button>

            <button
              onClick={() => navigate("/interview-setup?type=BEHAVIORAL")}
              className="p-5 text-left rounded-2xl border border-blue-100 dark:border-blue-900/50 bg-blue-50/50 dark:bg-blue-950/20 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition group hover:shadow-md"
            >
              <span className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase">Leadership</span>
              <h3 className="text-base font-bold text-gray-900 dark:text-white mt-1">Behavioral STAR</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Conflict resolution & situation handling</p>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 dark:text-blue-400 mt-3 group-hover:translate-x-1 transition">
                Start Now <FaArrowRight />
              </span>
            </button>

            <button
              onClick={() => navigate("/interview-setup?type=CODING")}
              className="p-5 text-left rounded-2xl border border-emerald-100 dark:border-emerald-900/50 bg-emerald-50/50 dark:bg-emerald-950/20 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition group hover:shadow-md"
            >
              <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase">Problem Solving</span>
              <h3 className="text-base font-bold text-gray-900 dark:text-white mt-1">Coding Round</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Data structures, coding & complexity</p>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 mt-3 group-hover:translate-x-1 transition">
                Start Now <FaArrowRight />
              </span>
            </button>
          </div>
        </div>

        {/* Recent Interviews Table */}
        <div className="rounded-3xl bg-white dark:bg-slate-900 p-8 shadow-xl shadow-indigo-50/50 dark:shadow-none border border-gray-100 dark:border-slate-800">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              Interview History
            </h2>
            <span className="text-xs text-gray-400 dark:text-gray-500 font-medium">
              {interviews.length} session(s)
            </span>
          </div>

          {loading ? (
            <div className="py-12 text-center">
              <FaSpinner className="mx-auto text-3xl text-indigo-600 dark:text-indigo-400 animate-spin mb-2" />
              <p className="text-sm text-gray-500 dark:text-gray-400">Loading interview records...</p>
            </div>
          ) : interviews.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                You haven't conducted any interviews yet.
              </p>
              <button
                onClick={() => navigate("/interview-setup")}
                className="mt-4 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-indigo-700 transition"
              >
                Start First AI Interview
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-gray-100 dark:border-slate-800 text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                    <th className="pb-3">Session ID</th>
                    <th className="pb-3">Type</th>
                    <th className="pb-3">Difficulty</th>
                    <th className="pb-3">Status</th>
                    <th className="pb-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {interviews.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition">
                      <td className="py-4 font-bold text-gray-900 dark:text-white">
                        #{item.id}
                      </td>
                      <td className="py-4">
                        <span className="rounded-lg bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-100 dark:border-indigo-900/50 px-2.5 py-1 text-xs font-bold text-indigo-600 dark:text-indigo-400">
                          {item.type}
                        </span>
                      </td>
                      <td className="py-4 text-gray-600 dark:text-gray-300 font-medium text-xs">
                        {item.difficulty}
                      </td>
                      <td className="py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                            item.status === "COMPLETED"
                              ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400"
                              : "bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400"
                          }`}
                        >
                          {item.status || "IN_PROGRESS"}
                        </span>
                      </td>
                      <td className="py-4 text-right">
                        <button
                          onClick={() =>
                            navigate("/feedback", {
                              state: { interviewId: item.id },
                            })
                          }
                          className="rounded-xl border border-indigo-200 dark:border-indigo-800/80 px-3.5 py-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition"
                        >
                          View Report
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default Dashboard;