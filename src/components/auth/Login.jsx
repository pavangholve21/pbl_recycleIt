import React, { useState } from "react";
import { auth, db } from "../../firebase/config";
import {
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
} from "firebase/auth";
import { collection, getDocs, query, where } from "firebase/firestore";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import toast from "react-hot-toast";

const inp =
  "w-full px-4 py-3.5 bg-white/10 border border-white/20 rounded-2xl text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:border-transparent transition text-base";

export default function Login() {
  const { loginCollector } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState("user"); // "user" | "collector"

  // ── User / Member ──────────────────────────────────────────────────────────
  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [showPwd,  setShowPwd]  = useState(false);
  const [busy,     setBusy]     = useState(false);

  // ── Forgot password ────────────────────────────────────────────────────────
  const [showReset, setShowReset]   = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetBusy,  setResetBusy]  = useState(false);

  // ── Collector ──────────────────────────────────────────────────────────────
  const [collForm,    setCollForm]    = useState({ username: "", password: "" });
  const [showCollPwd, setShowCollPwd] = useState(false);
  const [collLoading, setCollLoading] = useState(false);

  // ── Sign in ─────────────────────────────────────────────────────────────────
  const handleLogin = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) return toast.error("Enter your email and password");
    setBusy(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      toast.success("Logged in successfully! 🌿");
      navigate("/dashboard");
    } catch (err) {
      const map = {
        "auth/user-not-found":      "No account found with this email.",
        "auth/wrong-password":      "Incorrect password.",
        "auth/invalid-credential":  "Incorrect email or password.",
        "auth/invalid-email":       "Invalid email address.",
        "auth/too-many-requests":   "Too many attempts. Please wait a moment.",
        "auth/user-disabled":       "This account has been disabled.",
      };
      toast.error(map[err.code] || "Login failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  // ── Password reset ──────────────────────────────────────────────────────────
  const handleReset = async (e) => {
    e.preventDefault();
    if (!resetEmail.trim()) return toast.error("Enter your registered email");
    setResetBusy(true);
    try {
      await sendPasswordResetEmail(auth, resetEmail.trim());
      toast.success("Reset link sent! Check your inbox.");
      setShowReset(false);
    } catch (err) {
      const map = {
        "auth/user-not-found": "No account found with this email.",
        "auth/invalid-email":  "Invalid email address.",
      };
      toast.error(map[err.code] || "Failed to send reset email.");
    } finally {
      setResetBusy(false);
    }
  };

  // ── Collector login ─────────────────────────────────────────────────────────
  const handleCollectorLogin = async (e) => {
    e.preventDefault();
    const { username, password: pass } = collForm;
    if (!username || !pass) return toast.error("Enter email/username and password");
    setCollLoading(true);
    try {
      const input = username.trim().toLowerCase();

      // Try email match first, then fall back to username field
      let snap = await getDocs(
        query(collection(db, "collectors"), where("email", "==", input))
      );
      if (snap.empty) {
        snap = await getDocs(
          query(collection(db, "collectors"), where("username", "==", username.trim()))
        );
      }

      if (snap.empty) return toast.error("Collector not found.");
      const docData = snap.docs[0];
      const data = docData.data();
      if (data.password !== pass) return toast.error("Incorrect password.");
      loginCollector({ id: docData.id, ...data });
      toast.success(`Welcome, ${data.name || "Collector"}! 🚛`);
      navigate("/dashboard");
    } catch (err) {
      console.error(err);
      toast.error("Login failed. Please try again.");
    } finally {
      setCollLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-950 via-green-900 to-teal-900 px-4 py-10">
      <div className="w-full max-w-md">

        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-emerald-500 shadow-lg shadow-emerald-500/30 mb-4">
            <span className="text-3xl">♻️</span>
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">RecycleIt</h1>
          <p className="text-emerald-300 text-sm mt-1">Smart E-Waste Management</p>
        </div>

        {/* Card */}
        <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-6 shadow-2xl">

          {/* Tabs */}
          <div className="flex gap-2 p-1 bg-black/20 rounded-2xl mb-6">
            {[
              { id: "user",      label: "User / Member", icon: "👤" },
              { id: "collector", label: "Collector",     icon: "🚛" },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => { setTab(t.id); setShowReset(false); }}
                className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  tab === t.id
                    ? "bg-emerald-500 text-white shadow-lg shadow-emerald-500/30"
                    : "text-emerald-200 hover:text-white"
                }`}
              >
                {t.icon} {t.label}
              </button>
            ))}
          </div>

          {/* ── User / Member — Sign In ── */}
          {tab === "user" && !showReset && (
            <form onSubmit={handleLogin} className="space-y-4">
              {/* Email */}
              <div>
                <label className="block text-xs font-semibold text-emerald-200 uppercase tracking-wider mb-2">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  autoComplete="email"
                  className={inp}
                />
              </div>

              {/* Password */}
              <div>
                <label className="block text-xs font-semibold text-emerald-200 uppercase tracking-wider mb-2">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPwd ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    required
                    autoComplete="current-password"
                    className={inp + " pr-12"}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-white/50 hover:text-white text-sm transition"
                  >
                    {showPwd ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              {/* Forgot password */}
              <div className="flex justify-end -mt-1">
                <button
                  type="button"
                  onClick={() => { setShowReset(true); setResetEmail(email); }}
                  className="text-xs text-emerald-300 hover:text-white underline underline-offset-2 transition"
                >
                  Forgot password?
                </button>
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={busy}
                className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-400 active:scale-[.98] text-white font-bold rounded-2xl transition-all disabled:opacity-50 shadow-lg shadow-emerald-500/30 text-base"
              >
                {busy ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                    </svg>
                    Signing in…
                  </span>
                ) : "Sign In →"}
              </button>

              <p className="text-center text-sm text-emerald-300 pt-1">
                Don't have an account?{" "}
                <Link
                  to="/register"
                  className="text-emerald-400 font-semibold hover:text-white underline underline-offset-2"
                >
                  Register here
                </Link>
              </p>
            </form>
          )}

          {/* ── User / Member — Forgot Password ── */}
          {tab === "user" && showReset && (
            <form onSubmit={handleReset} className="space-y-4">
              <div className="text-center mb-4">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 flex items-center justify-center mx-auto mb-3">
                  <span className="text-2xl">🔑</span>
                </div>
                <p className="text-white font-bold text-lg">Reset Password</p>
                <p className="text-emerald-300 text-sm mt-1">
                  Enter your email — we'll send a reset link
                </p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-emerald-200 uppercase tracking-wider mb-2">
                  Registered Email
                </label>
                <input
                  type="email"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className={inp}
                />
              </div>
              <button
                type="submit"
                disabled={resetBusy}
                className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-400 text-white font-bold rounded-2xl transition-all disabled:opacity-50"
              >
                {resetBusy ? "Sending…" : "Send Reset Link →"}
              </button>
              <button
                type="button"
                onClick={() => setShowReset(false)}
                className="w-full py-2.5 text-sm text-emerald-300 hover:text-white border border-white/10 rounded-2xl transition"
              >
                ← Back to Sign In
              </button>
            </form>
          )}

          {/* ── Collector ── */}
          {tab === "collector" && (
            <form onSubmit={handleCollectorLogin} className="space-y-4">
              <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-3 text-center">
                <p className="text-emerald-300 text-sm">
                  🚛 Field Agent — use credentials provided by HQ
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-emerald-200 uppercase tracking-wider mb-2">
                  Email / Username
                </label>
                <input
                  type="text"
                  value={collForm.username}
                  onChange={(e) => setCollForm((f) => ({ ...f, username: e.target.value }))}
                  placeholder="Enter email or username"
                  autoComplete="username"
                  className={inp}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-emerald-200 uppercase tracking-wider mb-2">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showCollPwd ? "text" : "password"}
                    value={collForm.password}
                    onChange={(e) => setCollForm((f) => ({ ...f, password: e.target.value }))}
                    placeholder="Enter password"
                    autoComplete="current-password"
                    className={inp + " pr-12"}
                  />
                  <button
                    type="button"
                    onClick={() => setShowCollPwd((v) => !v)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-white/50 hover:text-white text-sm transition"
                  >
                    {showCollPwd ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={collLoading}
                className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-400 active:scale-[.98] text-white font-bold rounded-2xl transition-all disabled:opacity-50 shadow-lg shadow-emerald-500/30"
              >
                {collLoading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                    </svg>
                    Logging in…
                  </span>
                ) : "Login as Collector →"}
              </button>
            </form>
          )}
        </div>

        <p className="text-center text-xs text-emerald-600 mt-6">
          RecycleIt · Smart E-Waste Management Platform
        </p>
      </div>
    </div>
  );
}
