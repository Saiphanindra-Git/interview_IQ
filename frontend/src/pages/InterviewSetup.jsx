import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { FaRobot, FaUpload, FaSpinner, FaArrowRight } from "react-icons/fa";
import { authService, resumeAPI, interviewAPI, questionAPI } from "../services/api";

function InterviewSetup() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const rawType = searchParams.get("type") || "TECHNICAL";
  const selectedType = rawType.toUpperCase();

  const [formData, setFormData] = useState({
    role: "Java Developer",
    company: "",
    interviewType: selectedType,
    difficulty: "MEDIUM",
  });

  const [resume, setResume] = useState(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState("");

  useEffect(() => {
    if (!authService.isAuthenticated()) {
      navigate("/login");
    }
  }, [navigate]);

  // Synchronize form interviewType whenever URL query param changes
  useEffect(() => {
    if (selectedType) {
      setFormData((prev) => ({
        ...prev,
        interviewType: selectedType,
      }));
    }
  }, [selectedType]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    setMessage("");
  };

  const handleResumeChange = (event) => {
    const file = event.target.files[0];
    if (file) {
      setResume(file);
      setMessage("");
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!formData.role || !formData.company || !formData.interviewType) {
      setMessage("Please fill in all interview details.");
      return;
    }

    if (!resume) {
      setMessage("Please upload your resume to generate tailored questions.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      // 1. Upload Resume
      setLoadingStep("Analyzing resume & extracting skills...");
      const uploadedResume = await resumeAPI.uploadResume(resume);

      // 2. Start Interview Session
      setLoadingStep("Configuring AI interview environment...");
      const interview = await interviewAPI.startInterview(
        formData.interviewType,
        formData.difficulty,
        formData.role
      );

      // 3. Generate Questions using Gemini AI
      setLoadingStep("Gemini AI is crafting tailored questions based on your resume...");
      const questions = await questionAPI.generateQuestions(
        interview.id,
        uploadedResume.id,
        5,
        formData.role
      );

      console.log("Interview ID:", interview.id);
      console.log("Questions from Gemini API:", questions);

      // 4. Navigate to Interview
      navigate("/interview", {
        state: {
          interviewId: interview.id,
          role: formData.role,
          company: formData.company,
          interviewType: formData.interviewType,
          difficulty: formData.difficulty,
          resumeName: resume.name,
          questions: questions,
        },
      });
    } catch (err) {
      console.error("Setup error:", err);
      const serverMsg =
        err.response?.data?.message ||
        err.response?.data?.detail ||
        err.response?.data?.error ||
        err.message;
      setMessage(
        serverMsg ||
          "Failed to initialize interview. Please check your backend connection and try again."
      );
    } finally {
      setLoading(false);
      setLoadingStep("");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 px-6 py-10 transition-colors duration-200">
      <div className="mx-auto max-w-2xl">
        {/* Heading */}
        <div className="mb-8">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-white dark:bg-slate-900 dark:border-indigo-900/50 px-4 py-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-400 shadow-sm">
            <FaRobot className="text-indigo-500" />
            AI Interview Customization
          </div>
          <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white">
            Set Up Your AI Interview
          </h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            Provide your target role, company, and resume so our Gemini AI agent can generate customized questions.
          </p>
        </div>

        {/* Form Card */}
        <div className="rounded-3xl bg-white dark:bg-slate-900 p-8 shadow-xl shadow-indigo-50/50 dark:shadow-none border border-gray-100 dark:border-slate-800">
          <form onSubmit={handleSubmit}>
            {/* Target Role */}
            <div className="mb-5">
              <label className="mb-2 block text-sm font-semibold text-gray-700 dark:text-gray-300">
                Target Role
              </label>
              <select
                name="role"
                value={formData.role}
                onChange={handleChange}
                className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-950"
              >
                <option value="Java Developer">Java Developer</option>
                <option value="Frontend Developer">Frontend Developer</option>
                <option value="Backend Developer">Backend Developer</option>
                <option value="Full Stack Developer">Full Stack Developer</option>
                <option value="Software Engineer">Software Engineer</option>
                <option value="Data Analyst">Data Analyst</option>
                <option value="DevOps Engineer">DevOps Engineer</option>
              </select>
            </div>

            {/* Target Company */}
            <div className="mb-5">
              <label className="mb-2 block text-sm font-semibold text-gray-700 dark:text-gray-300">
                Target Company
              </label>
              <input
                type="text"
                name="company"
                value={formData.company}
                onChange={handleChange}
                placeholder="Example: Google, Microsoft, Infosys, Amazon"
                required
                className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-950"
              />
            </div>

            {/* Interview Type */}
            <div className="mb-5">
              <label className="mb-2 block text-sm font-semibold text-gray-700 dark:text-gray-300">
                Interview Round / Type
              </label>
              <select
                name="interviewType"
                value={formData.interviewType}
                onChange={handleChange}
                className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-950 font-medium"
              >
                <option value="TECHNICAL">💻 Technical Core Interview</option>
                <option value="HR">👔 HR Screening Round</option>
                <option value="BEHAVIORAL">⭐ Behavioral (STAR Method) Round</option>
                <option value="CODING">⚡ LeetCode Coding Round</option>
              </select>
            </div>

            {/* Difficulty */}
            <div className="mb-5">
              <label className="mb-2 block text-sm font-semibold text-gray-700 dark:text-gray-300">
                Difficulty Level
              </label>
              <div className="grid grid-cols-3 gap-3">
                {["EASY", "MEDIUM", "HARD"].map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setFormData((p) => ({ ...p, difficulty: level }))}
                    className={`py-2.5 rounded-xl text-xs font-bold border transition ${
                      formData.difficulty === level
                        ? "bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-100 dark:shadow-indigo-950/50"
                        : "bg-gray-50 dark:bg-slate-800 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-slate-700 hover:bg-gray-100 dark:hover:bg-slate-700"
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>

            {/* Resume Upload */}
            <div className="mb-6">
              <label className="mb-2 block text-sm font-semibold text-gray-700 dark:text-gray-300">
                Upload Resume (PDF, DOC, DOCX, TXT)
              </label>
              <div className="relative border-2 border-dashed border-gray-200 dark:border-slate-700 rounded-2xl p-6 text-center hover:border-indigo-400 dark:hover:border-indigo-500 transition bg-slate-50 dark:bg-slate-800/60">
                <FaUpload className="mx-auto text-2xl text-indigo-500 mb-2" />
                <p className="text-sm font-medium text-gray-700 dark:text-gray-200">
                  {resume ? resume.name : "Click or drag resume file here"}
                </p>
                <p className="text-xs text-gray-400 dark:text-gray-400 mt-1">
                  AI will analyze skills & experience from your resume
                </p>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.txt"
                  onChange={handleResumeChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
              </div>
            </div>

            {/* Message */}
            {message && (
              <div className="mb-6 rounded-xl bg-red-50 dark:bg-red-950/40 p-3.5 text-center text-sm font-medium text-red-600 dark:text-red-400 border border-red-100 dark:border-red-900/50">
                {message}
              </div>
            )}

            {/* Loading Indicator */}
            {loading && (
              <div className="mb-6 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 p-4 text-center border border-indigo-100 dark:border-indigo-900/50">
                <FaSpinner className="mx-auto text-2xl text-indigo-600 dark:text-indigo-400 animate-spin mb-2" />
                <p className="text-sm font-semibold text-indigo-800 dark:text-indigo-200">
                  {loadingStep || "Preparing your AI interview..."}
                </p>
                <p className="text-xs text-indigo-500 dark:text-indigo-400 mt-1">
                  This takes just a few seconds
                </p>
              </div>
            )}

            {/* Start Interview */}
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-500 py-3.5 font-semibold text-white shadow-lg shadow-indigo-200 dark:shadow-indigo-950/50 transition hover:from-indigo-700 hover:to-blue-600 disabled:opacity-60"
            >
              {loading ? "Generating Interview..." : "Start AI Interview"}
              {!loading && <FaArrowRight />}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default InterviewSetup;