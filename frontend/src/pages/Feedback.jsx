import { useState, useEffect } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import {
  FaRobot,
  FaStar,
  FaCheckCircle,
  FaExclamationCircle,
  FaArrowLeft,
  FaRedo,
  FaSpinner,
  FaLightbulb,
  FaComments,
  FaUserTie,
  FaCode,
  FaDatabase,
  FaServer,
  FaNetworkWired,
  FaCubes,
  FaLaptopCode,
  FaArrowUp,
  FaArrowDown,
} from "react-icons/fa";
import { interviewAPI } from "../services/api";

function Feedback() {
  const location = useLocation();
  const navigate = useNavigate();

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const interviewData = location.state;
  const interviewId = interviewData?.interviewId;

  useEffect(() => {
    if (!interviewId) {
      setError("No interview ID provided. Please complete an interview first.");
      setLoading(false);
      return;
    }

    interviewAPI
      .getReport(interviewId)
      .then((data) => {
        setReport(data);
      })
      .catch((err) => {
        console.error("Error fetching report:", err);
        setError("Failed to load interview report. Please try again.");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [interviewId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
        <div className="text-center">
          <FaSpinner className="mx-auto text-4xl text-indigo-600 dark:text-indigo-400 animate-spin mb-4" />
          <h2 className="text-xl font-bold text-gray-800 dark:text-white">
            Generating AI Performance Report...
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Synthesizing scores, communication metrics, and core CS fundamentals
          </p>
        </div>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center px-6">
        <div className="rounded-3xl bg-white dark:bg-slate-900 p-8 text-center shadow-xl max-w-md border border-gray-100 dark:border-slate-800">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 dark:bg-red-950/50 text-red-500">
            <FaExclamationCircle className="text-2xl" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            Report Unavailable
          </h2>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
            {error || "Could not retrieve the interview summary."}
          </p>
          <button
            onClick={() => navigate("/dashboard")}
            className="mt-6 w-full rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white hover:bg-indigo-700 transition"
          >
            Go to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const evaluations = report.questionEvaluations || [];
  const totalQuestions = Math.max(1, report.totalQuestions || evaluations.length || 1);

  // Filter valid answered questions (ignore empty/blank/unanswered)
  const answeredEvaluations = evaluations.filter(
    (e) =>
      e.userAnswer &&
      e.userAnswer.trim().length > 0 &&
      e.userAnswer !== "Candidate provided a verbal response during the session." &&
      e.userAnswer !== "Question was not answered." &&
      e.userAnswer !== "null"
  );

  const answeredCount = answeredEvaluations.length;
  const isUnansweredSession = answeredCount === 0 || (report.overallScore === 0 && answeredCount === 0);

  // 1. Accurate Percentage Calculations strictly based on actual candidate performance
  let technicalScorePercent = 0;
  let answerQualityPercent = 0;
  let communicationPercent = 0;
  let confidencePercent = 0;

  if (!isUnansweredSession) {
    const scores = answeredEvaluations.map((e) => (e.score != null ? Number(e.score) : 0));
    const avgScore = scores.reduce((sum, s) => sum + s, 0) / scores.length;
    const completionRatio = answeredCount / totalQuestions;

    // Technical score reflects average score scaled by overall session completion
    technicalScorePercent = Math.min(100, Math.max(0, Math.round((avgScore / 10) * 100 * completionRatio)));

    // Quality reflects answer quality of attempted questions
    answerQualityPercent = Math.min(100, Math.max(0, Math.round((avgScore / 10) * 100)));

    // Communication reflects completeness and articulate explanation length
    const avgWords =
      answeredEvaluations.reduce((acc, e) => acc + (e.userAnswer ? e.userAnswer.trim().split(/\s+/).length : 0), 0) /
      answeredCount;
    const lengthMultiplier = Math.min(1.0, Math.max(0.4, avgWords / 20));
    communicationPercent = Math.min(100, Math.max(0, Math.round(answerQualityPercent * lengthMultiplier)));

    // Confidence reflects completion rate and answer directness
    confidencePercent = Math.min(100, Math.max(0, Math.round(completionRatio * answerQualityPercent)));
  }

  // 2. Accurate Core CS Category Rating matching actual session questions
  const getTopicRating = (keywords) => {
    if (isUnansweredSession) {
      return { label: "weak", badgeClass: "bg-red-500/15 text-red-400 border-red-500/30" };
    }

    // Find if any question matches this CS topic
    const matchedEval = evaluations.find((item) => {
      const qText = (item.questionText || "").toUpperCase();
      return keywords.some((kw) => qText.includes(kw.toUpperCase()));
    });

    if (!matchedEval) {
      // General fallback based on overall performance if not specifically asked
      if (technicalScorePercent >= 80) return { label: "strong", badgeClass: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" };
      if (technicalScorePercent >= 60) return { label: "good", badgeClass: "bg-indigo-500/15 text-indigo-400 border-indigo-500/30" };
      if (technicalScorePercent >= 40) return { label: "moderate", badgeClass: "bg-amber-500/15 text-amber-400 border-amber-500/30" };
      return { label: "weak", badgeClass: "bg-red-500/15 text-red-400 border-red-500/30" };
    }

    const s = matchedEval.score != null ? Number(matchedEval.score) : 0;
    const hasAns =
      matchedEval.userAnswer &&
      matchedEval.userAnswer.trim().length > 0 &&
      matchedEval.userAnswer !== "Question was not answered.";

    if (!hasAns || s < 3.5) {
      return { label: "weak", badgeClass: "bg-red-500/15 text-red-400 border-red-500/30" };
    }
    if (s < 6.5) {
      return { label: "moderate", badgeClass: "bg-amber-500/15 text-amber-400 border-amber-500/30" };
    }
    if (s < 8.5) {
      return { label: "good", badgeClass: "bg-indigo-500/15 text-indigo-400 border-indigo-500/30" };
    }
    return { label: "strong", badgeClass: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" };
  };

  const coreCS = [
    {
      topic: "DBMS",
      icon: FaDatabase,
      proficiency: getTopicRating(["DBMS", "SQL", "INDEX", "TRANSACTION", "ACID", "DATABASE", "JOIN", "NORMALIZ"]),
      note: "Focus on indexing mechanisms (B-Tree vs Hash), ACID transactions, isolation levels, and SQL query optimization.",
    },
    {
      topic: "OS",
      icon: FaServer,
      proficiency: getTopicRating(["OS", "OPERATING SYSTEM", "PROCESS", "THREAD", "MEMORY", "PAGING", "DEADLOCK", "MUTEX", "SEMAPHORE"]),
      note: "Review process vs thread lifecycles, virtual memory paging, deadlock conditions, and CPU scheduling algorithms.",
    },
    {
      topic: "CN",
      icon: FaNetworkWired,
      proficiency: getTopicRating(["CN", "NETWORK", "TCP", "UDP", "HTTP", "DNS", "SOCKET", "PROTOCOL", "OSI"]),
      note: "Master TCP 3-way handshake vs UDP, HTTP/2 multiplexing, DNS resolution sequence, and OSI layer responsibilities.",
    },
    {
      topic: "OOPS",
      icon: FaCubes,
      proficiency: getTopicRating(["OOP", "OBJECT", "POLYMORPHISM", "ENCAPSULATION", "INHERITANCE", "SOLID", "DESIGN PATTERN", "CLASS"]),
      note: "Strengthen polymorphism, encapsulation, composition vs inheritance, and core SOLID software design principles.",
    },
    {
      topic: "Programming",
      icon: FaLaptopCode,
      proficiency: getTopicRating(["PROGRAMMING", "DSA", "DATA STRUCTURE", "ARRAY", "HASH", "COMPLEXITY", "ALGORITHM", "CODE"]),
      note: "Practice algorithmic time/space trade-offs, hash collisions handling, and edge case boundary verification.",
    },
  ];

  // 3. Accurate Strengths & Weaknesses based on real answers
  let strengths = [];
  let weaknesses = [];

  if (isUnansweredSession) {
    strengths = [
      { name: "No responses submitted during this interview session", percent: 0 },
    ];
    weaknesses = [
      { name: "All questions remained unattempted or unanswered", percent: 0 },
      { name: "Verbal answer articulation & core technical discussion", percent: 0 },
      { name: "Conceptual explanations & problem-solving walkthroughs", percent: 0 },
    ];
  } else {
    // Collect strengths from high-scoring questions
    evaluations.forEach((item, idx) => {
      const scoreNum = item.score != null ? Number(item.score) : 0;
      const pct = Math.min(100, Math.max(0, Math.round(scoreNum * 10)));
      const shortTitle = `Question ${idx + 1}: ${item.questionText.slice(0, 45)}...`;

      if (scoreNum >= 6.0) {
        strengths.push({ name: shortTitle, percent: pct });
      } else {
        weaknesses.push({ name: shortTitle, percent: pct });
      }
    });

    if (strengths.length === 0) {
      strengths.push({ name: "Session attempted; continue building foundational depth", percent: technicalScorePercent });
    }
    if (weaknesses.length === 0) {
      weaknesses.push({ name: "Edge-case analysis & complex scalability trade-offs", percent: 75 });
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 px-4 md:px-8 py-10 transition-colors duration-200 font-sans">
      <div className="mx-auto max-w-5xl">
        {/* Navigation / Header */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 transition"
          >
            <FaArrowLeft />
            Back to Dashboard
          </Link>

          <button
            onClick={() => navigate("/interview-setup")}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-600/30 hover:bg-indigo-500 transition"
          >
            <FaRedo />
            Practice Another Interview
          </button>
        </div>

        {/* Title */}
        <div className="mb-8">
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-white dark:bg-slate-900 dark:border-indigo-900/50 px-4 py-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-400 shadow-sm">
            <FaRobot className="text-indigo-500" />
            AI Performance Evaluation
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-gray-900 dark:text-white">
            Interview Performance Report
          </h1>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
            Session #{report.interviewId} • {report.type} • {report.difficulty} ({answeredCount}/{totalQuestions} Answered)
          </p>
        </div>

        {/* 1. KEY PERFORMANCE METRICS (ACCURATE PERCENTAGE FORMAT) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5 mb-8">
          {/* Technical Performance */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 p-5 shadow-lg border border-gray-100 dark:border-slate-800 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Technical
              </span>
              <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
                <FaCode className="text-sm" />
              </div>
            </div>
            <div>
              <div className="text-2xl md:text-3xl font-extrabold text-gray-900 dark:text-white">
                {technicalScorePercent}%
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Technical performance
              </p>
            </div>
            <div className="mt-3 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-indigo-600 transition-all duration-500"
                style={{ width: `${technicalScorePercent}%` }}
              ></div>
            </div>
          </div>

          {/* Answer Quality */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 p-5 shadow-lg border border-gray-100 dark:border-slate-800 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Quality
              </span>
              <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
                <FaCheckCircle className="text-sm" />
              </div>
            </div>
            <div>
              <div className="text-2xl md:text-3xl font-extrabold text-gray-900 dark:text-white">
                {answerQualityPercent}%
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Answer quality
              </p>
            </div>
            <div className="mt-3 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                style={{ width: `${answerQualityPercent}%` }}
              ></div>
            </div>
          </div>

          {/* Communication */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 p-5 shadow-lg border border-gray-100 dark:border-slate-800 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Communication
              </span>
              <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
                <FaComments className="text-sm" />
              </div>
            </div>
            <div>
              <div className="text-2xl md:text-3xl font-extrabold text-gray-900 dark:text-white">
                {communicationPercent}%
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Communication
              </p>
            </div>
            <div className="mt-3 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-blue-500 transition-all duration-500"
                style={{ width: `${communicationPercent}%` }}
              ></div>
            </div>
          </div>

          {/* Confidence */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 p-5 shadow-lg border border-gray-100 dark:border-slate-800 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Confidence
              </span>
              <div className="p-2 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400">
                <FaUserTie className="text-sm" />
              </div>
            </div>
            <div>
              <div className="text-2xl md:text-3xl font-extrabold text-gray-900 dark:text-white">
                {confidencePercent}%
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Confidence
              </p>
            </div>
            <div className="mt-3 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-purple-500 transition-all duration-500"
                style={{ width: `${confidencePercent}%` }}
              ></div>
            </div>
          </div>
        </div>

        {/* 2. STRENGTHS & WEAKNESSES IN PERCENTAGE FORMAT */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          {/* Strengths Card */}
          <div className="rounded-3xl bg-white dark:bg-slate-900 p-6 shadow-xl border border-gray-100 dark:border-slate-800">
            <div className="flex items-center gap-2 mb-4">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500">
                <FaArrowUp />
              </div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                Strengths
              </h3>
            </div>

            <div className="space-y-4">
              {strengths.map((item, idx) => (
                <div key={idx}>
                  <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                    <span className="text-slate-700 dark:text-slate-300">{item.name}</span>
                    <span className="text-emerald-500 font-extrabold">{item.percent}%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                      style={{ width: `${item.percent}%` }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Weaknesses Card */}
          <div className="rounded-3xl bg-white dark:bg-slate-900 p-6 shadow-xl border border-gray-100 dark:border-slate-800">
            <div className="flex items-center gap-2 mb-4">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500">
                <FaArrowDown />
              </div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                Weaknesses
              </h3>
            </div>

            <div className="space-y-4">
              {weaknesses.map((item, idx) => (
                <div key={idx}>
                  <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                    <span className="text-slate-700 dark:text-slate-300">{item.name}</span>
                    <span className="text-amber-500 font-extrabold">{item.percent}%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-amber-500 transition-all duration-500"
                      style={{ width: `${item.percent}%` }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 3. CORE CS FUNDAMENTALS ASSESSMENT */}
        <div className="mb-8 rounded-3xl bg-white dark:bg-slate-900 p-6 md:p-8 shadow-xl border border-gray-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
            <div>
              <h3 className="text-xl font-extrabold text-gray-900 dark:text-white flex items-center gap-2.5">
                <span className="text-indigo-500">⚡</span> Core CS Fundamentals Assessment
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Evaluated based on your actual answers and topics in this interview
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {coreCS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={idx}
                  className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-4 border border-gray-200/80 dark:border-slate-700/80 flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-400 text-xs">
                        <Icon />
                      </div>
                      <span className="font-extrabold text-sm text-gray-900 dark:text-white">
                        {item.topic}
                      </span>
                    </div>

                    {/* Required exact format: DBMS → weak / moderate / good / strong */}
                    <div
                      className={`px-3 py-0.5 rounded-full text-xs font-bold border uppercase tracking-wider ${item.proficiency.badgeClass}`}
                    >
                      {item.topic} → {item.proficiency.label}
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mt-2 border-t border-gray-200 dark:border-slate-700/60 pt-2 font-medium">
                    <strong className="text-indigo-600 dark:text-indigo-400">Short Note:</strong> {item.note}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* 4. AI FEEDBACK SUMMARY */}
        <div className="mb-8 rounded-3xl bg-gradient-to-br from-indigo-900 to-blue-900 text-white p-6 md:p-8 shadow-xl border border-indigo-800/40">
          <div className="flex items-center gap-3 mb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20">
              <FaLightbulb className="text-yellow-300 text-lg" />
            </div>
            <div>
              <h2 className="text-lg font-bold">
                Gemini AI Comprehensive Feedback
              </h2>
              <p className="text-xs text-indigo-200">
                Evaluation summary
              </p>
            </div>
          </div>
          <p className="text-sm text-indigo-100 leading-relaxed font-normal">
            {report.overallFeedback ||
              (isUnansweredSession
                ? "No questions were answered during this interview session. To receive comprehensive feedback and accurate coaching scores, please practice answering each question aloud or typing your solution."
                : "Great effort in this interview session! Continue reviewing core CS concepts (DBMS, OS, Networks, OOPs) and practice structuring answers with concise, concrete examples.")}
          </p>
        </div>

        {/* 5. QUESTION-BY-QUESTION BREAKDOWN */}
        <div className="mb-8">
          <h2 className="text-xl font-extrabold text-gray-900 dark:text-white mb-4">
            Question-by-Question Breakdown
          </h2>

          <div className="space-y-4">
            {evaluations.length > 0 ? (
              evaluations.map((item, idx) => (
                <div
                  key={item.answerId || idx}
                  className="rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-sm border border-gray-100 dark:border-slate-800 transition hover:shadow-md"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
                    <span className="text-xs font-bold uppercase tracking-wider bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900/50 px-3 py-1 rounded-full">
                      Question {idx + 1}
                    </span>

                    <div className="flex items-center gap-1.5 font-extrabold text-sm text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-100 dark:border-indigo-900/50 px-3 py-1 rounded-xl">
                      <FaStar className="text-amber-400 text-xs" />
                      {item.score?.toFixed(1) || "0.0"}{" "}
                      <span className="text-xs font-normal text-indigo-400">/ 10</span>
                    </div>
                  </div>

                  <h3 className="font-bold text-gray-900 dark:text-white text-base mb-3">
                    {item.questionText}
                  </h3>

                  <div className="rounded-xl bg-slate-50 dark:bg-slate-800/80 p-4 border border-gray-100 dark:border-slate-700 mb-3">
                    <p className="text-xs font-bold text-gray-400 dark:text-gray-400 uppercase tracking-wide mb-1">
                      Your Answer
                    </p>
                    <p className="text-sm text-gray-700 dark:text-gray-200 italic">
                      {item.userAnswer && item.userAnswer.trim().length > 0
                        ? `"${item.userAnswer}"`
                        : "(No answer provided)"}
                    </p>
                  </div>

                  <div className="rounded-xl bg-indigo-50/60 dark:bg-indigo-950/30 p-4 border border-indigo-100 dark:border-indigo-900/50">
                    <p className="text-xs font-bold text-indigo-900 dark:text-indigo-300 uppercase tracking-wide mb-1 flex items-center gap-1.5">
                      <FaCheckCircle className="text-emerald-500 dark:text-emerald-400" />
                      AI Analysis & Coaching
                    </p>
                    <p className="text-sm text-indigo-950 dark:text-indigo-200 leading-relaxed whitespace-pre-line">
                      {item.feedback || "No feedback recorded."}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-gray-500 dark:text-gray-400 italic">
                No question breakdown available.
              </p>
            )}
          </div>
        </div>

        {/* Bottom CTA */}
        <div className="text-center pt-4">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-3 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-500 px-8 py-3.5 font-semibold text-white shadow-lg shadow-indigo-200 dark:shadow-indigo-950/50 transition hover:-translate-y-0.5 hover:shadow-xl"
          >
            Return to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}

export default Feedback;
