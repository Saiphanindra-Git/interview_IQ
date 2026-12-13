import {
  FaRobot,
  FaFileAlt,
  FaChartLine,
  FaStar,
} from "react-icons/fa";

function Hero() {
  return (
    <div className="relative flex flex-col justify-center">

      {/* Decorative Background */}
      <div className="pointer-events-none absolute -left-20 -top-20 h-72 w-72 rounded-full bg-indigo-300/20 blur-3xl"></div>

      <div className="pointer-events-none absolute -bottom-20 left-20 h-64 w-64 rounded-full bg-purple-300/20 blur-3xl"></div>

      {/* AI Badge */}
      <div className="relative mb-5">
        <span className="inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-white/80 px-4 py-2 text-sm font-semibold text-indigo-700 shadow-sm backdrop-blur">
          <FaStar className="text-indigo-500" />
          Your AI Career Partner
        </span>
      </div>

      {/* Heading */}
      <div className="relative">

        <h1 className="text-5xl font-extrabold leading-[1.05] tracking-tight text-gray-900 lg:text-6xl">
          Track.
          <br />

          <span className="bg-gradient-to-r from-indigo-600 via-purple-600 to-blue-500 bg-clip-text text-transparent">
            Improve.
          </span>

          <br />

          Get Hired.
        </h1>

        <p className="mt-6 max-w-md text-base leading-relaxed text-gray-600 lg:text-lg">
          AI-powered interview practice with personalized feedback,
          confidence tracking, and job readiness insights.
        </p>

      </div>

      {/* Features */}
      <div className="relative mt-8 space-y-4">

        {/* AI Mock Interviews */}
        <div className="group flex items-center gap-4 rounded-2xl p-2 transition-all duration-300 hover:bg-white/70 hover:shadow-sm">

          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-100 transition group-hover:scale-105">
            <FaRobot className="text-lg text-indigo-600" />
          </div>

          <div>
            <h3 className="font-semibold text-gray-900">
              AI Mock Interviews
            </h3>

            <p className="text-sm text-gray-500">
              Practice with realistic AI interviews
            </p>
          </div>

        </div>

        {/* Resume Analysis */}
        <div className="group flex items-center gap-4 rounded-2xl p-2 transition-all duration-300 hover:bg-white/70 hover:shadow-sm">

          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-purple-100 transition group-hover:scale-105">
            <FaFileAlt className="text-lg text-purple-600" />
          </div>

          <div>
            <h3 className="font-semibold text-gray-900">
              Resume Analysis
            </h3>

            <p className="text-sm text-gray-500">
              Get personalized role-based suggestions
            </p>
          </div>

        </div>

        {/* Performance Analytics */}
        <div className="group flex items-center gap-4 rounded-2xl p-2 transition-all duration-300 hover:bg-white/70 hover:shadow-sm">

          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-100 transition group-hover:scale-105">
            <FaChartLine className="text-lg text-blue-600" />
          </div>

          <div>
            <h3 className="font-semibold text-gray-900">
              Performance Analytics
            </h3>

            <p className="text-sm text-gray-500">
              Track your improvement over time
            </p>
          </div>

        </div>

      </div>

      {/* Start Practicing Button */}
      <button
        className="
          relative
          mt-7
          w-56
          rounded-xl
          bg-gradient-to-r
          from-indigo-600
          via-purple-600
          to-blue-500
          px-6
          py-3.5
          font-semibold
          text-white
          shadow-lg
          shadow-indigo-200
          transition-all
          duration-300
          hover:-translate-y-1
          hover:shadow-xl
        "
      >
        Start Practicing →
      </button>

      {/* AI Coach Card */}
      <div className="absolute -bottom-6 -right-4 hidden w-48 rounded-2xl border border-white/80 bg-white/80 p-4 shadow-xl backdrop-blur-md xl:block">

        <div className="flex items-center gap-3">

          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100">
            <FaRobot className="text-indigo-600" />
          </div>

          <div>
            <p className="text-xs font-semibold text-gray-900">
              AI Coach
            </p>

            <p className="text-[10px] text-gray-500">
              Ready to practice
            </p>
          </div>

        </div>

        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
          <div className="h-full w-[85%] rounded-full bg-gradient-to-r from-indigo-500 to-cyan-400"></div>
        </div>

        <p className="mt-2 text-[10px] text-gray-500">
          Interview readiness:{" "}
          <span className="font-semibold text-indigo-600">
            85%
          </span>
        </p>

      </div>

    </div>
  );
}



export default Hero;