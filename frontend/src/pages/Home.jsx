import { Link } from "react-router-dom";
import {
  FaRobot,
  FaFileAlt,
  FaMicrophone,
  FaChartLine,
  FaArrowRight,
  FaCheckCircle,
} from "react-icons/fa";

import Navbar from "../components/Navbar";

function Home() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors duration-200">

      {/* Navbar */}
      <Navbar />

      {/* Hero Section */}
      <main className="relative overflow-hidden">

        {/* Background Decorations */}
        <div className="pointer-events-none absolute -left-32 top-10 h-80 w-80 rounded-full bg-indigo-200/30 dark:bg-indigo-900/20 blur-3xl"></div>

        <div className="pointer-events-none absolute right-0 top-40 h-96 w-96 rounded-full bg-purple-200/30 dark:bg-purple-900/20 blur-3xl"></div>

        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-6 py-20 lg:grid-cols-2 lg:px-12 lg:py-24">

          {/* LEFT SIDE */}
          <section className="relative">

            {/* Badge */}
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-white dark:bg-slate-900 dark:border-indigo-900/50 px-4 py-2 text-sm font-semibold text-indigo-700 dark:text-indigo-400 shadow-sm">
              <FaRobot className="text-indigo-500" />
              AI-Powered Interview Coach
            </div>

            {/* Heading */}
            <h1 className="text-5xl font-extrabold leading-tight tracking-tight text-gray-900 dark:text-white md:text-6xl">
              Prepare Smarter.
              <br />

              <span className="bg-gradient-to-r from-indigo-600 via-purple-600 to-blue-500 bg-clip-text text-transparent">
                Interview Better.
              </span>

              <br />

              Get Hired.
            </h1>

            {/* Description */}
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-gray-600 dark:text-gray-400">
              Practice personalized interviews with AI-powered questions,
              voice-based answers, performance feedback, and job-readiness
              insights.
            </p>

            {/* Buttons */}
            <div className="mt-8 flex flex-wrap gap-4">

              <Link
                to="/dashboard"
                className="inline-flex items-center gap-3 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-500 px-7 py-3.5 font-semibold text-white shadow-lg shadow-indigo-200 dark:shadow-indigo-950/50 transition hover:-translate-y-1 hover:shadow-xl"
              >
                Start Practicing
                <FaArrowRight />
              </Link>

              <Link
                to="/login"
                className="rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-7 py-3.5 font-semibold text-gray-700 dark:text-gray-200 shadow-sm transition hover:border-indigo-200 dark:hover:border-indigo-700 hover:bg-indigo-50 dark:hover:bg-slate-700 hover:text-indigo-600 dark:hover:text-indigo-400"
              >
                Sign In
              </Link>

            </div>

            {/* Trust Points */}
            <div className="mt-8 flex flex-wrap gap-5 text-sm text-gray-500 dark:text-gray-400">

              <div className="flex items-center gap-2">
                <FaCheckCircle className="text-emerald-500" />
                Personalized Practice
              </div>

              <div className="flex items-center gap-2">
                <FaCheckCircle className="text-emerald-500" />
                Voice Support
              </div>

              <div className="flex items-center gap-2">
                <FaCheckCircle className="text-emerald-500" />
                Performance Tracking
              </div>

            </div>

          </section>

          {/* RIGHT SIDE */}
          <section className="relative flex justify-center lg:justify-end">

            {/* Preview Container */}
            <div className="relative w-full max-w-lg">

              {/* Main Preview Card */}
              <div className="rounded-3xl border border-white/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 p-6 shadow-2xl shadow-indigo-100/50 dark:shadow-none backdrop-blur">

                {/* Header */}
                <div className="flex items-center justify-between">

                  <div className="flex items-center gap-3">

                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-100 dark:bg-indigo-950/60">
                      <FaRobot className="text-xl text-indigo-600 dark:text-indigo-400" />
                    </div>

                    <div>
                      <h2 className="font-bold text-gray-900 dark:text-white">
                        InterviewIQ AI
                      </h2>

                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        Your AI Interview Coach
                      </p>
                    </div>

                  </div>

                  <span className="rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-100 dark:border-emerald-900/50 px-3 py-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    Ready
                  </span>

                </div>

                {/* Question */}
                <div className="mt-7 rounded-2xl bg-slate-50 dark:bg-slate-800/80 p-5 border border-transparent dark:border-slate-700/50">

                  <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600 dark:text-indigo-400">
                    Technical Interview
                  </p>

                  <h3 className="mt-3 text-lg font-bold leading-relaxed text-gray-900 dark:text-white">
                    Explain the difference between ArrayList and LinkedList in
                    Java.
                  </h3>

                  <div className="mt-5 flex items-center gap-3">

                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-950/80">
                      <FaMicrophone className="text-indigo-600 dark:text-indigo-400" />
                    </div>

                    <div>
                      <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                        Voice Answer
                      </p>

                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        Speak your answer naturally
                      </p>
                    </div>

                  </div>

                </div>

                {/* Analytics */}
                <div className="mt-5 grid grid-cols-2 gap-4">

                  {/* Job Readiness */}
                  <div className="rounded-2xl border border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-800/50 p-4">

                    <div className="flex items-center gap-2">
                      <FaChartLine className="text-indigo-500 dark:text-indigo-400" />

                      <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                        Job Readiness
                      </span>
                    </div>

                    <p className="mt-2 text-2xl font-extrabold text-gray-900 dark:text-white">
                      85%
                    </p>

                    <div className="mt-2 h-2 rounded-full bg-gray-100 dark:bg-slate-700">
                      <div className="h-full w-[85%] rounded-full bg-indigo-500"></div>
                    </div>

                  </div>

                  {/* Resume Match */}
                  <div className="rounded-2xl border border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-800/50 p-4">

                    <div className="flex items-center gap-2">
                      <FaFileAlt className="text-purple-500 dark:text-purple-400" />

                      <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                        Resume Match
                      </span>
                    </div>

                    <p className="mt-2 text-2xl font-extrabold text-gray-900 dark:text-white">
                      92%
                    </p>

                    <div className="mt-2 h-2 rounded-full bg-gray-100 dark:bg-slate-700">
                      <div className="h-full w-[92%] rounded-full bg-purple-500"></div>
                    </div>

                  </div>

                </div>

                {/* Feedback */}
                <div className="mt-5 flex items-center gap-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-900/50 p-4">

                  <FaCheckCircle className="text-emerald-500" />

                  <div>
                    <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                      Keep improving!
                    </p>

                    <p className="text-xs text-emerald-600 dark:text-emerald-400">
                      Your interview performance is trending upward.
                    </p>
                  </div>

                </div>

              </div>

              {/* AI Coach Floating Card */}
              <div className="absolute -bottom-20 right-6 hidden rounded-2xl border border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xl md:block">

                <div className="flex items-center gap-3">

                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-purple-100 dark:bg-purple-950/60">
                    <FaRobot className="text-purple-600 dark:text-purple-400" />
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-gray-900 dark:text-white">
                      AI Coach
                    </p>

                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Personalized for you
                    </p>
                  </div>

                </div>

              </div>

            </div>

          </section>

        </div>

      </main>

    </div>
  );
}

export default Home;