import { FaCheckCircle } from "react-icons/fa";

function ProgressCard() {
  return (
    <div className="w-full max-w-sm rounded-3xl border border-white/70 bg-white/90 p-6 shadow-xl shadow-indigo-100 backdrop-blur-sm">

      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-gray-900">
            Your Progress
          </h2>

          <p className="mt-1 text-xs text-gray-400">
            Keep improving every day
          </p>
        </div>

        <span className="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-600">
          Last 30 days
        </span>
      </div>

      {/* Overall Score */}
      <div className="mb-7 flex justify-center">
        <div className="relative flex h-32 w-32 items-center justify-center rounded-full bg-gradient-to-r from-indigo-500 via-purple-500 to-cyan-400 p-2">

          <div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-white">
            <span className="text-3xl font-extrabold text-gray-900">
              85%
            </span>

            <span className="text-xs font-medium text-gray-400">
              Overall Score
            </span>
          </div>

        </div>
      </div>

      {/* Communication */}
      <ProgressItem
        name="Communication"
        score="92%"
        width="92%"
        color="bg-cyan-500"
      />

      {/* Confidence */}
      <ProgressItem
        name="Confidence"
        score="80%"
        width="80%"
        color="bg-indigo-500"
      />

      {/* Technical */}
      <ProgressItem
        name="Technical"
        score="78%"
        width="78%"
        color="bg-purple-500"
      />

      {/* Job Readiness */}
      <ProgressItem
        name="Job Readiness"
        score="85%"
        width="85%"
        color="bg-emerald-500"
      />

      {/* Success Message */}
      <div className="mt-6 flex items-center gap-3 rounded-2xl bg-emerald-50 p-4">

        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100">
          <FaCheckCircle className="text-emerald-500" />
        </div>

        <div>
          <p className="text-sm font-semibold text-emerald-700">
            You're on the right track!
          </p>

          <p className="mt-1 text-xs text-emerald-600">
            Keep practicing to reach your goals.
          </p>
        </div>

      </div>

    </div>
  );
}


/* Reusable Progress Item */
function ProgressItem({ name, score, width, color }) {
  return (
    <div className="mb-5">

      <div className="mb-2 flex items-center justify-between">
        <span className="text-sm font-medium text-gray-700">
          {name}
        </span>

        <span className="text-sm font-bold text-gray-800">
          {score}
        </span>
      </div>

      <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-100">

        <div
          className={`h-full rounded-full ${color} transition-all duration-700`}
          style={{ width }}
        ></div>

      </div>

    </div>
  );
}

export default ProgressCard;