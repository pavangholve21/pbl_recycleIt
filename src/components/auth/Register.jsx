import React, { useState } from "react";
import { auth, db } from "../../firebase/config";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import toast from "react-hot-toast";

// ─── Role Config ───────────────────────────────────────────────────────────────
const ROLES = [
  {
    id: "user",
    label: "User",
    icon: "👤",
    desc: "Sell your e-waste and earn cash",
    gradient: "linear-gradient(135deg, #d1fae5, #a7f3d0)",
    iconBg: "linear-gradient(135deg, #10b981, #059669)",
    border: "#6ee7b7",
    active: "#059669",
  },
  {
    id: "member",
    label: "Collection Member",
    icon: "🚛",
    desc: "Manage pickups and operations",
    gradient: "linear-gradient(135deg, #ccfbf1, #99f6e4)",
    iconBg: "linear-gradient(135deg, #14b8a6, #0d9488)",
    border: "#5eead4",
    active: "#0d9488",
  },
  {
    id: "center",
    label: "Recycling Center",
    icon: "🏭",
    desc: "Receive & process e-waste",
    gradient: "linear-gradient(135deg, #dcfce7, #bbf7d0)",
    iconBg: "linear-gradient(135deg, #22c55e, #16a34a)",
    border: "#86efac",
    active: "#16a34a",
  },
];

// ─── Field Definitions ─────────────────────────────────────────────────────────
const FIELDS = {
  user: [
    { name: "name",    label: "Full Name",      type: "text",  icon: "👤", placeholder: "e.g. Rahul Sharma",  required: true,  span: 1 },
    { name: "phone",   label: "Phone Number",   type: "tel",   icon: "📞", placeholder: "+91 98765 43210",    required: true,  span: 1 },
    { name: "address", label: "Pickup Address", type: "text",  icon: "📍", placeholder: "Street, Area, City", required: true,  span: 2 },
  ],
  member: [
    { name: "name",    label: "Full Name", type: "text", icon: "👤", placeholder: "e.g. Suresh Patil", required: true,  span: 2 },
    { name: "phone",   label: "Phone",     type: "tel",  icon: "📞", placeholder: "+91 98765 43210",   required: true,  span: 1 },
    { name: "city",    label: "City",      type: "text", icon: "🏙️", placeholder: "e.g. Kolhapur",     required: true,  span: 1 },
    { name: "address", label: "Address",   type: "text", icon: "📍", placeholder: "Full address",      required: true,  span: 2 },
  ],
  center: [
    { name: "name",           label: "Center Name",         type: "text",   icon: "🏭", placeholder: "EcoRecycle Pvt Ltd", required: true,  span: 2 },
    { name: "phone",          label: "Contact Phone",       type: "tel",    icon: "📞", placeholder: "+91 98765 43210",    required: true,  span: 1 },
    { name: "license",        label: "License Number",      type: "text",   icon: "📄", placeholder: "PCB/2024/XXXXX",     required: true,  span: 1 },
    { name: "gst",            label: "GST Number",          type: "text",   icon: "🧾", placeholder: "27XXXXX1234Z5",      required: false, span: 1 },
    { name: "city",           label: "City",                type: "text",   icon: "🏙️", placeholder: "e.g. Pune",          required: true,  span: 1 },
    { name: "address",        label: "Center Address",      type: "text",   icon: "📍", placeholder: "Street, Area, City", required: true,  span: 2 },
    { name: "contactPerson",  label: "Contact Person",      type: "text",   icon: "🤝", placeholder: "Manager name",       required: true,  span: 1 },
    { name: "operatingHours", label: "Operating Hours",     type: "text",   icon: "🕐", placeholder: "Mon–Sat 9AM–6PM",    required: false, span: 1 },
    { name: "capacity",       label: "Capacity (kg/month)", type: "number", icon: "⚖️", placeholder: "e.g. 5000",          required: false, span: 1 },
    { name: "certifications", label: "Certifications",      type: "text",   icon: "🏅", placeholder: "ISO 14001, CPCB",    required: false, span: 1 },
  ],
};

const EMPTY = {
  name: "", phone: "", address: "", city: "", pincode: "",
  license: "", gst: "", operatingHours: "", contactPerson: "",
  capacity: "", certifications: "",
};

// ─── Floating leaves ───────────────────────────────────────────────────────────
const Leaves = () => (
  <div className="pointer-events-none absolute inset-0 overflow-hidden">
    {["🌿","♻️","🍃","🌱","♻️","🌿","🍃","🌱"].map((e, i) => (
      <span key={i} className="absolute text-2xl select-none"
        style={{
          left: `${[5,15,80,90,55,30,70,45][i]}%`,
          top:  `${[10,70,15,60,85,40,30,90][i]}%`,
          opacity: 0.07,
          fontSize: `${[28,20,32,24,18,26,22,30][i]}px`,
          transform: `rotate(${[10,-15,20,-10,15,-20,8,-12][i]}deg)`,
          animation: `floatLeaf ${[6,8,7,9,6.5,8.5,7.5,9.5][i]}s ease-in-out infinite`,
          animationDelay: `${[0,1,2,0.5,1.5,2.5,0.8,1.8][i]}s`,
        }}>{e}</span>
    ))}
  </div>
);

export default function Register() {
  const { setUserRole } = useAuth();
  const navigate = useNavigate();

  const [role,        setRole]        = useState("user");
  const [form,        setForm]        = useState(EMPTY);
  const [email,       setEmail]       = useState("");
  const [password,    setPassword]    = useState("");
  const [confirmPwd,  setConfirmPwd]  = useState("");
  const [showPwd,     setShowPwd]     = useState(false);
  const [agreed,      setAgreed]      = useState(false);
  const [submitting,  setSubmitting]  = useState(false);

  const handleChange = (e) =>
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!agreed) return toast.error("Please accept the Terms & Conditions.");
    if (password.length < 6) return toast.error("Password must be at least 6 characters.");
    if (password !== confirmPwd) return toast.error("Passwords do not match.");

    setSubmitting(true);
    try {
      // 1. Create Firebase Auth account
      const { user } = await createUserWithEmailAndPassword(auth, email.trim(), password);

      // 2. Save profile to Firestore
      await setDoc(doc(db, "users", user.uid), {
        role,
        email: email.trim(),
        ...form,
        ecoPoints: 0,
        status: "active",
        createdAt: serverTimestamp(),
      });

      toast.success("Welcome to RecycleIt! 🌿 Account created!");
      setUserRole(role);
      navigate("/dashboard");
    } catch (err) {
      const map = {
        "auth/email-already-in-use": "An account with this email already exists. Please log in.",
        "auth/invalid-email":        "Invalid email address.",
        "auth/weak-password":        "Password is too weak. Use at least 6 characters.",
      };
      toast.error(map[err.code] || err.message || "Registration failed. Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const activeRole = ROLES.find((r) => r.id === role);
  const fields     = FIELDS[role] || [];

  return (
    <>
      <style>{`
        @keyframes floatLeaf {
          0%,100% { transform: translateY(0) rotate(10deg); }
          50%      { transform: translateY(-18px) rotate(-5deg); }
        }
        @keyframes fadeUp {
          from { opacity:0; transform:translateY(20px); }
          to   { opacity:1; transform:translateY(0); }
        }
        .fade-up { animation: fadeUp 0.45s ease both; }
        .d1 { animation-delay:.05s } .d2 { animation-delay:.15s }
        .d3 { animation-delay:.25s } .d4 { animation-delay:.35s }
        .d5 { animation-delay:.45s }
        .page-bg {
          background:
            radial-gradient(ellipse at 0% 0%,   rgba(167,243,208,.55) 0%, transparent 45%),
            radial-gradient(ellipse at 100% 100%,rgba(187,247,208,.45) 0%, transparent 45%),
            #f0fdf4;
        }
        .card {
          background: rgba(255,255,255,.88);
          border: 1px solid rgba(134,239,172,.35);
          box-shadow: 0 4px 24px rgba(16,185,129,.08);
          backdrop-filter: blur(12px);
        }
        .role-card { cursor:pointer; transition:transform .22s ease,box-shadow .22s ease; }
        .role-card:hover { transform:translateY(-3px); }
        .field-input {
          width:100%; padding:11px 14px 11px 40px;
          border-radius:12px; border:1.5px solid #d1fae5;
          background:#f0fdf4; color:#14532d; font-size:14px;
          outline:none; transition:border-color .2s,box-shadow .2s,background .2s;
        }
        .field-input:focus { border-color:#34d399; background:#fff; box-shadow:0 0 0 3px rgba(52,211,153,.15); }
        .field-input::placeholder { color:#a7f3d0; }
        .pwd-input {
          width:100%; padding:11px 48px 11px 40px;
          border-radius:12px; border:1.5px solid #d1fae5;
          background:#f0fdf4; color:#14532d; font-size:14px;
          outline:none; transition:border-color .2s,box-shadow .2s,background .2s;
        }
        .pwd-input:focus { border-color:#34d399; background:#fff; box-shadow:0 0 0 3px rgba(52,211,153,.15); }
        .pwd-input::placeholder { color:#a7f3d0; }
        .submit-btn {
          background:linear-gradient(135deg,#059669 0%,#10b981 50%,#34d399 100%);
          background-size:200% auto;
          transition:background-position .4s ease,transform .2s,box-shadow .2s;
          box-shadow:0 6px 24px rgba(16,185,129,.35);
        }
        .submit-btn:hover:not(:disabled) { background-position:right center; transform:translateY(-2px); }
        .submit-btn:active:not(:disabled) { transform:translateY(0); }
        .check-box {
          appearance:none; width:20px; height:20px;
          border:2px solid #6ee7b7; border-radius:6px;
          background:#f0fdf4; cursor:pointer; flex-shrink:0;
          transition:border-color .2s,background .2s; position:relative;
        }
        .check-box:checked { background:linear-gradient(135deg,#059669,#10b981); border-color:#059669; }
        .check-box:checked::after {
          content:''; position:absolute; left:5px; top:2px;
          width:6px; height:10px; border:2px solid white;
          border-top:none; border-left:none; transform:rotate(45deg);
        }
        .step-dot {
          width:28px; height:28px; border-radius:50%;
          display:flex; align-items:center; justify-content:center;
          font-size:12px; font-weight:700; flex-shrink:0;
        }
      `}</style>

      <div className="page-bg min-h-screen relative">
        <Leaves />
        <main className="relative z-10 px-4 py-10 flex justify-center">
          <div className="w-full max-w-2xl">

            {/* Title */}
            <div className="text-center mb-8 fade-up d1">
              <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold mb-4"
                style={{ background:"linear-gradient(135deg,#d1fae5,#a7f3d0)", border:"1px solid #6ee7b7", color:"#065f46" }}>
                ♻️ Join the RecycleIt Community
              </span>
              <h1 className="text-4xl sm:text-5xl font-extrabold leading-tight mb-2" style={{ color:"#14532d" }}>
                Create Your Account
              </h1>
              <p className="text-gray-500 text-sm">
                Already have an account?{" "}
                <Link to="/login" className="font-semibold underline underline-offset-2" style={{ color:"#059669" }}>
                  Sign in here →
                </Link>
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">

              {/* ── Step 1: Role ── */}
              <div className="card rounded-3xl p-6 fade-up d2">
                <div className="flex items-center gap-3 mb-5">
                  <div className="step-dot" style={{ background:"linear-gradient(135deg,#10b981,#059669)", color:"#fff" }}>1</div>
                  <div>
                    <p className="font-bold text-sm" style={{ color:"#065f46" }}>Choose Your Role</p>
                    <p className="text-xs text-gray-400">How will you use RecycleIt?</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {ROLES.map((r) => {
                    const isActive = role === r.id;
                    return (
                      <div key={r.id} onClick={() => setRole(r.id)}
                        className="role-card rounded-2xl p-4 relative overflow-hidden"
                        style={{
                          background: isActive ? r.gradient : "#f0fdf4",
                          border: `2px solid ${isActive ? r.active : "#d1fae5"}`,
                          boxShadow: isActive ? "0 8px 24px rgba(16,185,129,.18)" : "none",
                        }}>
                        {isActive && (
                          <div className="absolute top-2 right-2 w-5 h-5 rounded-full flex items-center justify-center text-white text-xs font-bold"
                            style={{ background: r.active }}>✓</div>
                        )}
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl mb-3"
                          style={{ background: isActive ? r.iconBg : "rgba(16,185,129,.1)" }}>
                          {r.icon}
                        </div>
                        <p className="font-bold text-sm mb-1" style={{ color: isActive ? r.active : "#065f46" }}>
                          {r.label}
                        </p>
                        <p className="text-xs leading-relaxed text-gray-500">{r.desc}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* ── Step 2: Login Credentials ── */}
              <div className="card rounded-3xl p-6 fade-up d3">
                <div className="flex items-center gap-3 mb-5">
                  <div className="step-dot" style={{ background:"linear-gradient(135deg,#10b981,#059669)", color:"#fff" }}>2</div>
                  <div>
                    <p className="font-bold text-sm" style={{ color:"#065f46" }}>Login Credentials</p>
                    <p className="text-xs text-gray-400">Used to sign in to your account</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Email */}
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold mb-1.5" style={{ color:"#065f46" }}>
                      📧 Email Address <span className="text-rose-400">*</span>
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-base pointer-events-none">📧</span>
                      <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com" required autoComplete="email"
                        className="field-input" />
                    </div>
                  </div>
                  {/* Password */}
                  <div>
                    <label className="block text-xs font-semibold mb-1.5" style={{ color:"#065f46" }}>
                      🔑 Password <span className="text-rose-400">*</span>
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-base pointer-events-none">🔑</span>
                      <input type={showPwd ? "text" : "password"} value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Min. 6 characters" required autoComplete="new-password"
                        className="pwd-input" />
                      <button type="button" onClick={() => setShowPwd((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold"
                        style={{ color:"#059669" }}>
                        {showPwd ? "Hide" : "Show"}
                      </button>
                    </div>
                  </div>
                  {/* Confirm Password */}
                  <div>
                    <label className="block text-xs font-semibold mb-1.5" style={{ color:"#065f46" }}>
                      🔑 Confirm Password <span className="text-rose-400">*</span>
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-base pointer-events-none">🔑</span>
                      <input type={showPwd ? "text" : "password"} value={confirmPwd}
                        onChange={(e) => setConfirmPwd(e.target.value)}
                        placeholder="Repeat your password" required autoComplete="new-password"
                        className="pwd-input" />
                    </div>
                  </div>
                </div>
              </div>

              {/* ── Step 3: Profile Details ── */}
              <div className="card rounded-3xl p-6 fade-up d3">
                <div className="flex items-center justify-between gap-3 mb-5">
                  <div className="flex items-center gap-3">
                    <div className="step-dot" style={{ background:"linear-gradient(135deg,#10b981,#059669)", color:"#fff" }}>3</div>
                    <div>
                      <p className="font-bold text-sm" style={{ color:"#065f46" }}>Profile Details</p>
                      <p className="text-xs text-gray-400">Your information</p>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-semibold"
                    style={{ background: activeRole?.gradient, color: activeRole?.active, border:`1px solid ${activeRole?.border}` }}>
                    {activeRole?.icon} {activeRole?.label}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {fields.map((f) => (
                    <div key={f.name} className={f.span === 2 ? "sm:col-span-2" : ""}>
                      <label className="block text-xs font-semibold mb-1.5" style={{ color:"#065f46" }}>
                        {f.icon} {f.label}{f.required && <span className="text-rose-400 ml-0.5">*</span>}
                      </label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-base pointer-events-none">{f.icon}</span>
                        <input type={f.type} name={f.name} value={form[f.name] ?? ""}
                          onChange={handleChange} placeholder={f.placeholder} required={f.required}
                          className="field-input" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* ── Step 4: Terms ── */}
              <div className="card rounded-3xl p-6 fade-up d4">
                <div className="flex items-center gap-3 mb-5">
                  <div className="step-dot" style={{ background:"linear-gradient(135deg,#10b981,#059669)", color:"#fff" }}>4</div>
                  <div>
                    <p className="font-bold text-sm" style={{ color:"#065f46" }}>Terms & Privacy</p>
                    <p className="text-xs text-gray-400">Please read and accept</p>
                  </div>
                </div>
                <div className="rounded-2xl p-4 mb-4 text-xs leading-relaxed space-y-2"
                  style={{ background:"#f0fdf4", border:"1px solid #a7f3d0", color:"#374151" }}>
                  <p>📋 <strong style={{ color:"#065f46" }}>Data Usage:</strong> Personal data is used only for pickup and recycling services.</p>
                  <p>🔒 <strong style={{ color:"#065f46" }}>Privacy:</strong> Contact details are hidden from other parties until you consent.</p>
                  <p>💸 <strong style={{ color:"#065f46" }}>Payments:</strong> Amounts are determined by certified centers and are final once accepted.</p>
                  <p>♻️ <strong style={{ color:"#065f46" }}>Responsibility:</strong> Items must be genuine e-waste. Fraudulent requests may lead to suspension.</p>
                </div>
                <label className="flex items-start gap-3 cursor-pointer">
                  <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)}
                    className="check-box mt-0.5" required />
                  <span className="text-sm leading-relaxed" style={{ color:"#374151" }}>
                    I have read and agree to RecycleIt's{" "}
                    <span className="font-semibold underline underline-offset-2" style={{ color:"#059669" }}>Terms of Service</span>
                    {" "}and{" "}
                    <span className="font-semibold underline underline-offset-2" style={{ color:"#059669" }}>Privacy Policy</span>.
                    I confirm all information is accurate.
                  </span>
                </label>
              </div>

              {/* ── Submit ── */}
              <div className="fade-up d5">
                <button type="submit" disabled={submitting}
                  className="submit-btn w-full py-4 rounded-2xl font-bold text-white text-base disabled:opacity-50 disabled:cursor-not-allowed">
                  {submitting ? (
                    <span className="flex items-center justify-center gap-3">
                      <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                      </svg>
                      Creating account…
                    </span>
                  ) : (
                    `Create Account as ${activeRole?.label} →`
                  )}
                </button>
                <p className="text-center text-xs text-gray-400 mt-4">
                  Already have an account?{" "}
                  <Link to="/login" className="font-semibold underline underline-offset-2" style={{ color:"#059669" }}>
                    Log in here →
                  </Link>
                </p>
              </div>

            </form>
          </div>
        </main>

        <footer className="relative z-10 py-5 text-center text-xs text-gray-400"
          style={{ borderTop:"1px solid rgba(134,239,172,.3)" }}>
          © {new Date().getFullYear()} RecycleIt — Building a Greener Future ♻️
        </footer>
      </div>
    </>
  );
}
