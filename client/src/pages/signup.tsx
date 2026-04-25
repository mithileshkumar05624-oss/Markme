import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import Icon from "./icon.tsx";
import  classroom2 from "/assets/Students2.png";

const API_BASE = import.meta.env.VITE_API_URL || "";

type Section = { _id: string; course: string; branch: string; year: number; name: string };

const Signup: React.FC = () => {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"student" | "professor">("student");
  const [rollNumber, setRollNumber] = useState("");
  const [sectionId, setSectionId] = useState("");
  const [sections, setSections] = useState<Section[]>([]);
  const [sectionsLoading, setSectionsLoading] = useState(true);
  const [sectionsError, setSectionsError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSectionsLoading(true);
    setSectionsError(null);
    fetch(`${API_BASE}/api/sections`, { credentials: "include" })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load sections");
        return res.json();
      })
      .then((data) => {
        const list = Array.isArray(data?.data) ? data.data : [];
        setSections(list);
      })
      .catch(() => setSectionsError("Could not load sections. Is the server running?"))
      .finally(() => setSectionsLoading(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const body: Record<string, unknown> = {
        name,
        email,
        password,
        role,
      };
      if (role === "student") {
        body.rollNumber = rollNumber;
        body.section = sectionId;
      }
      const res = await fetch(`${API_BASE}/api/auth/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.message || "Registration failed");
        toast.error(data.message || "Signup failed");
        return;
      }
      if (data.data?.accessToken) {
        localStorage.setItem("accessToken", data.data.accessToken);
      }
      toast.success("Signup Successful");
      navigate("/login");
    } catch {
      setError("Network error. Is the server running?");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-hidden bg-orange-500">
      <header className="flex items-center justify-between px-10 py-6 relative z-10">
        <div className="flex items-center gap-3">
          <div className="size-20 rounded-lg flex items-center justify-center">
            <Icon />
          </div>
          <h2 className="text-2xl font-black text-white tracking-tight" />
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
            to="/login"
            className="flex min-w-[120px] items-center justify-center rounded-full h-11 px-6 bg-white text-orange-600 text-sm font-bold transition-all hover:shadow-xl hover:-translate-y-0.5"
          >
            Log in
          </Link>
        </div>
      </header>

      <main className="flex flex-1 relative z-10 px-6 py-12 items-center justify-center">
        <div className="flex w-full max-w-6xl bg-white rounded-xl overflow-hidden white-card-shadow min-h-[700px]">
          <div className="hidden lg:flex flex-1 flex-col justify-center items-center p-16 bg-slate-50 border-r border-slate-100">
            <div className="max-w-md w-full">
              <div
                className="w-full aspect-[4/3] rounded-lg bg-center bg-cover shadow-2xl overflow-hidden border-4 border-white"
                style={{
                  backgroundImage:
                    `url(${classroom2})`,
                }}
              />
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

          <div className="flex-1 flex flex-col justify-center items-center px-8 lg:px-20 py-12 overflow-y-auto">
            <div className="w-full max-w-sm">
              <div className="mb-8">
                <h2 className="text-3xl font-bold text-slate-900 mb-2">Create account</h2>
                <p className="text-slate-500">Fill in your details to register</p>
              </div>

              <form className="space-y-4" onSubmit={handleSubmit}>
                {error && (
                  <p className="text-red-500 text-sm font-semibold bg-red-50 p-3 rounded-lg">{error}</p>
                )}

                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500 ml-1">
                    Full name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    required
                    minLength={3}
                    maxLength={50}
                    className="w-full rounded-lg border-2 border-slate-200 h-12 p-4 focus:border-orange-500 focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500 ml-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                    className="w-full rounded-lg border-2 border-slate-200 h-12 p-4 focus:border-orange-500 focus:outline-none"
                  />
                </div>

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
                    className="w-full rounded-lg border-2 border-slate-200 h-12 p-4 focus:border-orange-500 focus:outline-none"
                  />
                </div>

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
                        className="w-4 h-4"
                      />
                      <span className="text-slate-700 font-medium">Student</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="role"
                        checked={role === "professor"}
                        onChange={() => setRole("professor")}
                        className="w-4 h-4"
                      />
                      <span className="text-slate-700 font-medium">Professor</span>
                    </label>
                  </div>
                </div>

                {role === "student" && (
                  <>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold uppercase tracking-wider text-slate-500 ml-1">
                        Roll number
                      </label>
                      <input
                        type="text"
                        value={rollNumber}
                        onChange={(e) => setRollNumber(e.target.value)}
                        placeholder="e.g. 21BCS001"
                        required={role === "student"}
                        className="w-full rounded-lg border-2 border-slate-200 h-12 p-4 focus:border-orange-500 focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold uppercase tracking-wider text-slate-500 ml-1">
                        Section
                      </label>
                      <select
                        value={sectionId}
                        onChange={(e) => setSectionId(e.target.value)}
                        required={role === "student"}
                        disabled={sectionsLoading}
                        className="w-full rounded-lg border-2 border-slate-200 h-12 p-4 focus:border-orange-500 focus:outline-none bg-white disabled:opacity-70"
                      >
                        <option value="">
                          {sectionsLoading
                            ? "Loading sections..."
                            : sectionsError
                              ? "Error loading sections"
                              : sections.length === 0
                                ? "No sections (run seed first)"
                                : "Select section"}
                        </option>
                        {sections.map((s) => (
                          <option key={s._id} value={s._id}>
                            {s.course} {s.branch} Y{s.year} - {s.name}
                          </option>
                        ))}
                      </select>
                      {sectionsError && (
                        <p className="text-red-500 text-xs font-semibold">{sectionsError}</p>
                      )}
                      {!sectionsLoading && !sectionsError && sections.length === 0 && (
                        <p className="text-amber-600 text-xs font-semibold">
                          No sections in database. Run in server folder: npm run seed:sections
                        </p>
                      )}
                    </div>
                  </>
                )}

                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-3 rounded-lg h-14 bg-orange-500 text-white font-extrabold disabled:opacity-70 disabled:cursor-not-allowed hover:bg-orange-600 transition-colors mt-4"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <div className="loader" />
                      Creating account...
                    </>
                  ) : (
                    "Sign up"
                  )}
                </button>

                <p className="text-center text-slate-600 text-sm">
                  Already have an account?{" "}
                  <Link to="/login" className="font-semibold text-orange-500 hover:underline">
                    Log in
                  </Link>
                </p>
              </form>
            </div>
          </div>
        </div>
      </main>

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

export default Signup;
