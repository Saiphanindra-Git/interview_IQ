import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FaRobot,
  FaUser,
  FaEnvelope,
  FaLock,
  FaCheckCircle,
  FaArrowRight,
} from "react-icons/fa";
import Navbar from "../components/Navbar";
import { authAPI } from "../services/api";

function Register() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [message, setMessage] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData({
      ...formData,
      [name]: value,
    });

    setMessage("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (
      !formData.name ||
      !formData.email ||
      !formData.password ||
      !formData.confirmPassword
    ) {
      setMessage("Please fill in all fields.");
      setIsSuccess(false);
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setMessage("Passwords do not match.");
      setIsSuccess(false);
      return;
    }

    if (formData.password.length < 8) {
      setMessage("Password must contain at least 8 characters.");
      setIsSuccess(false);
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      await authAPI.register({
        name: formData.name.trim(),
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
      });

      setIsSuccess(true);
      setMessage("Account created successfully! Redirecting to login...");
      setTimeout(() => {
        navigate("/login");
      }, 1500);
    } catch (err) {
      setIsSuccess(false);
      if (err.response) {
        if (err.response.status === 409) {
          setMessage("An account with that email already exists.");
        } else if (err.response.status === 400) {
          setMessage(err.response.data?.message || "Invalid registration details.");
        } else {
          setMessage(`Registration failed (HTTP ${err.response.status}).`);
        }
      } else {
        setMessage("Network error: Cannot reach the backend. Please check server.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors duration-200">

      {/* Navbar */}
      <Navbar />

      {/* Register Section */}
      <main className="relative flex min-h-[calc(100vh-73px)] items-center justify-center overflow-hidden px-6 py-10">

        {/* Background Decorations */}
        <div className="pointer-events-none absolute -left-32 top-20 h-80 w-80 rounded-full bg-indigo-200/30 dark:bg-indigo-900/20 blur-3xl"></div>

        <div className="pointer-events-none absolute -right-32 bottom-10 h-80 w-80 rounded-full bg-purple-200/30 dark:bg-purple-900/20 blur-3xl"></div>

        {/* Register Container */}
        <div className="relative w-full max-w-md">

          {/* Heading */}
          <div className="mb-6 text-center">

            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-purple-600 shadow-lg shadow-indigo-200 dark:shadow-indigo-950/50">
              <FaRobot className="text-2xl text-white" />
            </div>

            <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white">
              Create Account
            </h1>

            <p className="mt-2 text-gray-500 dark:text-gray-400">
              Start your AI interview preparation journey
            </p>

          </div>

          {/* Form Card */}
          <div className="rounded-3xl bg-white dark:bg-slate-900 p-8 shadow-xl shadow-indigo-100/50 dark:shadow-none border border-gray-100 dark:border-slate-800">

            <form onSubmit={handleSubmit}>

              {/* Full Name */}
              <div className="mb-5">

                <label className="mb-2 block text-sm font-semibold text-gray-700 dark:text-gray-300">
                  Full Name
                </label>

                <div className="relative">

                  <FaUser className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500" />

                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Enter your full name"
                    className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 py-3 pl-11 pr-4 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-950"
                  />

                </div>

              </div>

              {/* Email */}
              <div className="mb-5">

                <label className="mb-2 block text-sm font-semibold text-gray-700 dark:text-gray-300">
                  Email Address
                </label>

                <div className="relative">

                  <FaEnvelope className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500" />

                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="Enter your email"
                    className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 py-3 pl-11 pr-4 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-950"
                  />

                </div>

              </div>

              {/* Password */}
              <div className="mb-5">

                <label className="mb-2 block text-sm font-semibold text-gray-700 dark:text-gray-300">
                  Password
                </label>

                <div className="relative">

                  <FaLock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500" />

                  <input
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Create a password"
                    className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 py-3 pl-11 pr-4 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-950"
                  />

                </div>

              </div>

              {/* Confirm Password */}
              <div className="mb-5">

                <label className="mb-2 block text-sm font-semibold text-gray-700 dark:text-gray-300">
                  Confirm Password
                </label>

                <div className="relative">

                  <FaLock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500" />

                  <input
                    type="password"
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="Confirm your password"
                    className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 py-3 pl-11 pr-4 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-950"
                  />

                </div>

              </div>

              {/* Message */}
              {message && (
                <div
                  className={`mb-5 rounded-xl p-3 text-center text-sm font-medium border ${
                    isSuccess
                      ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900/50"
                      : "bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border-red-100 dark:border-red-900/50"
                  }`}
                >
                  {message}
                </div>
              )}

              {/* Create Account */}
              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-500 py-3.5 font-semibold text-white shadow-lg shadow-indigo-200 dark:shadow-indigo-950/50 transition hover:-translate-y-0.5 hover:from-indigo-700 hover:to-blue-600 hover:shadow-xl disabled:opacity-60"
              >
                {loading ? "Creating Account..." : "Create Account"}
                {!loading && <FaArrowRight />}
              </button>

            </form>

            {/* Sign In */}
            <p className="mt-7 text-center text-sm text-gray-500 dark:text-gray-400">
              Already have an account?{" "}

              <Link
                to="/login"
                className="font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300"
              >
                Sign In
              </Link>
            </p>

          </div>

          {/* Security Message */}
          <div className="mt-6 flex items-center justify-center gap-2 text-xs text-gray-400 dark:text-gray-500">

            <FaCheckCircle className="text-emerald-500" />

            Secure AI-powered interview preparation

          </div>

        </div>

      </main>

    </div>
  );
}

export default Register;