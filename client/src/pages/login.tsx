import React from "react";
import { useState } from "react";
import { Link } from "react-router";
import Icon from "./icon.tsx";
import  classroom from "/assets/Students.png";

const API_BASE = import.meta.env.VITE_API_URL || "";

const NeonLogin: React.FC = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"student" | "professor">("student");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/signin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.message || "Invalid email or password");
        return;
      }

      const user = data.data?.user;
      if (!user) {
        setError("User data missing in response");
        return;
      }

      // Check if selected role matches user role
      if (user.role !== role) {
        setError(`Invalid role selected. This account is registered as a ${user.role}.`);
        return;
      }

      // Success: store access token
      if (data.data?.accessToken) {
        localStorage.setItem("accessToken", data.data.accessToken);
      }

      // Redirect based on role
      if (user.role === "professor") {
        window.location.href = "/prof-dashboard";
      } else {
        window.location.href = "/student-dashboard";
      }
    } catch {
      setError("Network error. Is the server running?");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-hidden bg-orange-500">

      {/* HEADER */}
      <header className="flex items-center justify-between px-10 py-6 relative z-10">
        <div className="flex items-center gap-3">
          <div className="size-20 rounded-lg flex items-center justify-center">
            <Icon />
          </div>
          <h2 className="text-2xl font-black text-white tracking-tight">

          </h2>
        </div>

        <div className="flex items-center gap-8">
          <nav className="hidden md:flex items-center gap-8">
            <a className="text-sm font-semibold text-white/90 hover:text-white transition-colors" href="#">
              Product
            </a>
            <a className="text-sm font-semibold text-white/90 hover:text-white transition-colors" href="#">
              Solutions
            </a>
            <a className="text-sm font-semibold text-white/90 hover:text-white transition-colors" href="#">
              Pricing
            </a>
          </nav>

          <Link
            to="/signup"
            className="flex min-w-[120px] items-center justify-center rounded-full h-11 px-6 bg-white text-orange-600 text-sm font-bold transition-all hover:shadow-xl hover:-translate-y-0.5"
          >
            Sign up
          </Link>
        </div>
      </header>

      {/* MAIN */}
      <main className="flex flex-1 relative z-10 px-6 py-12 items-center justify-center">
        <div className="flex w-full max-w-6xl bg-white rounded-xl overflow-hidden white-card-shadow min-h-[700px]">

          {/* LEFT SIDE */}
          <div className="hidden lg:flex flex-1 flex-col justify-center items-center p-16 bg-slate-50 border-r border-slate-100">
            <div className="max-w-md w-full">
              <div
                className="w-full aspect-[4/3] rounded-lg bg-center bg-cover shadow-2xl overflow-hidden border-4 border-white"
                style={{
                  backgroundImage:
                    `url(${classroom})`,
                }}
              ></div>

              <div className="mt-12 space-y-4">
                <h1 className="text-4xl font-extrabold text-slate-900">
                  Join <span className="text-orange-500">MarkMe</span>.
                </h1>
                <p className="text-slate-500 text-lg">
                  Create your account as a student or professor to get started.
                </p>
              </div>
            </div>
          </div>

          {/* RIGHT SIDE LOGIN */}
          <div className="flex-1 flex flex-col justify-center items-center px-8 lg:px-20 py-12">
            <div className="w-full max-w-sm">

              <div className="mb-10">
                <h2 className="text-3xl font-bold text-slate-900 mb-2">
                  Welcome back
                </h2>
                <p className="text-slate-500">
                  Enter your credentials to access your account
                </p>
              </div>

              <form className="space-y-5" onSubmit={handleSubmit}>

                {error && (
                  <p className="text-red-500 text-sm font-semibold bg-red-50 p-3 rounded-lg">
                    {error}
                  </p>
                )}

                {/* EMAIL */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500 ml-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                    className="w-full rounded-lg border-2 border-slate-200 h-14 p-4 focus:border-orange-500 focus:outline-none"
                  />
                </div>

                {/* PASSWORD */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500 ml-1">
                    Password
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    minLength={6}
                    className="w-full rounded-lg border-2 border-slate-200 h-14 p-4 focus:border-orange-500 focus:outline-none"
                  />
                </div>

                {/* ROLE SELECTION */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500 ml-1">
                    I am a
                  </label>
                  <div className="flex gap-4">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="role"
                        checked={role === "student"}
                        onChange={() => setRole("student")}
                        className="w-4 h-4 accent-orange-500"
                      />
                      <span className="text-slate-700 font-medium">Student</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="role"
                        checked={role === "professor"}
                        onChange={() => setRole("professor")}
                        className="w-4 h-4 accent-orange-500"
                      />
                      <span className="text-slate-700 font-medium">Professor</span>
                    </label>
                  </div>
                </div>

                {/* REMEMBER */}
                <div className="flex items-center gap-2 justify-between-items">
                  <input type="checkbox" className="w-5 h-5 font-semibold" />
                  <span className="text-sm text-slate-600 font-semibold">
                    Remember this device
                  </span>
                  <button className="text-sm text-slate-600 ml-20 font-semibold">Forgot Password</button>
                </div>


                {/* LOGIN BUTTON */}
                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-3 rounded-lg h-14 bg-orange-gradient text-white font-extrabold disabled:opacity-70 disabled:cursor-not-allowed"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <div className="loader"></div>
                      Logging in...
                    </>
                  ) : (
                    "Log in"
                  )}
                </button>

                <p className="text-center text-slate-600 text-sm">
                  Don&apos;t have an account?{" "}
                  <Link to="/signup" className="font-semibold text-orange-500 hover:underline">
                    Sign up
                  </Link>
                </p>

              </form>

            </div>
          </div>
        </div>
      </main>

      {/* FOOTER */}
      <footer className="px-10 py-8 flex justify-between items-center text-white text-xs">
        <p>© 2024 NEON INC. High-contrast white theme v2.0</p>
        <div className="flex gap-8">
          <a href="#">Privacy</a>
          <a href="#">Terms</a>
          <a href="#">Security</a>
        </div>
      </footer>
    </div>
  );
};

export default NeonLogin;