import Navbar from "../components/Navbar";
import LoginForm from "../components/LoginForm";
import { FaRobot, FaCheckCircle } from "react-icons/fa";

function LoginPage() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors duration-200">

      {/* Navbar */}
      <Navbar />

      {/* Login Section */}
      <main className="relative flex min-h-[calc(100vh-70px)] items-center justify-center overflow-hidden px-6 py-12">

        {/* Background Decorations */}
        <div className="pointer-events-none absolute -left-32 top-20 h-80 w-80 rounded-full bg-indigo-200/30 dark:bg-indigo-900/20 blur-3xl"></div>

        <div className="pointer-events-none absolute -right-32 bottom-10 h-80 w-80 rounded-full bg-purple-200/30 dark:bg-purple-900/20 blur-3xl"></div>

        {/* Content */}
        <div className="relative w-full max-w-md">

          {/* Logo / Heading */}
          <div className="mb-7 text-center">

            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-purple-600 shadow-lg shadow-indigo-200 dark:shadow-indigo-950/50">
              <FaRobot className="text-2xl text-white" />
            </div>

            <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white">
              Welcome Back
            </h1>

            <p className="mt-2 text-gray-500 dark:text-gray-400">
              Login to continue your interview journey
            </p>

          </div>

          {/* Login Form */}
          <LoginForm />

          {/* Bottom Information */}
          <div className="mt-6 flex items-center justify-center gap-2 text-xs text-gray-400 dark:text-gray-500">
            <FaCheckCircle className="text-emerald-500" />

            Secure AI-powered interview preparation
          </div>

        </div>

      </main>

    </div>
  );
}

export default LoginPage;