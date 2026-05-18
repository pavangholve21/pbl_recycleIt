import React, { useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Footer from "../components/common/Footer";

// ─── Data ─────────────────────────────────────────────────────────────────────
const CATEGORIES = [
  { icon: "📱", label: "Mobile Phones",     color: "from-emerald-400 to-teal-500" },
  { icon: "💻", label: "Laptops",           color: "from-teal-400 to-cyan-500" },
  { icon: "📺", label: "Televisions",       color: "from-green-400 to-emerald-500" },
  { icon: "❄️", label: "Refrigerators",     color: "from-cyan-400 to-blue-500" },
  { icon: "🔋", label: "Batteries",         color: "from-lime-400 to-green-500" },
  { icon: "🖨️", label: "Office Waste",      color: "from-emerald-500 to-green-600" },
];

const STEPS = [
  { num: "01", title: "Submit Request",    desc: "Fill out a quick form with your item details. Takes under 2 minutes.",    icon: "📋" },
  { num: "02", title: "Get Quoted",        desc: "Certified recyclers review and provide you the best market price.",        icon: "💰" },
  { num: "03", title: "Schedule Pickup",   desc: "Choose a convenient time. Our member arrives at your doorstep.",           icon: "🚛" },
  { num: "04", title: "Get Paid",          desc: "Receive payment instantly once pickup is confirmed with your PIN.",        icon: "✅" },
];

const STATS = [
  { value: "12,000+", label: "Devices Recycled" },
  { value: "₹48L+",   label: "Paid to Users" },
  { value: "200+",    label: "Certified Centers" },
  { value: "99%",     label: "Satisfaction Rate" },
];

const TRUST = [
  { icon: "🛡️", title: "Certified Centers",    desc: "Every recycling partner is government-certified and audited." },
  { icon: "💸", title: "Best Market Price",     desc: "We compare rates across centers so you always earn the most." },
  { icon: "🔒", title: "Secure & Private",      desc: "Your contact details stay hidden until final acceptance." },
  { icon: "🌱", title: "Zero Landfill Policy",  desc: "100% of collected e-waste is processed, not dumped." },
];

// ─── Floating particle background ────────────────────────────────────────────
const Particles = () => (
  <div className="absolute inset-0 overflow-hidden pointer-events-none">
    {[...Array(20)].map((_, i) => (
      <div
        key={i}
        className="absolute rounded-full opacity-10"
        style={{
          width:  `${Math.random() * 80 + 20}px`,
          height: `${Math.random() * 80 + 20}px`,
          left:   `${Math.random() * 100}%`,
          top:    `${Math.random() * 100}%`,
          background: i % 3 === 0 ? "#34d399" : i % 3 === 1 ? "#10b981" : "#6ee7b7",
          animation: `float ${Math.random() * 8 + 6}s ease-in-out infinite`,
          animationDelay: `${Math.random() * 4}s`,
        }}
      />
    ))}
  </div>
);

// ─── Main Component ───────────────────────────────────────────────────────────
export default function HomePage() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  // Auto-redirect logged-in users
  useEffect(() => {
    if (currentUser) navigate("/dashboard", { replace: true });
  }, [currentUser, navigate]);

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=DM+Sans:wght@300;400;500&display=swap');

        .font-display { font-family: 'Syne', sans-serif; }
        .font-body    { font-family: 'DM Sans', sans-serif; }

        @keyframes float {
          0%, 100% { transform: translateY(0px) scale(1); }
          50%       { transform: translateY(-30px) scale(1.05); }
        }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(32px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes slideRight {
          from { opacity: 0; transform: translateX(-24px); }
          to   { opacity: 1; transform: translateX(0); }
        }
        @keyframes scaleIn {
          from { opacity: 0; transform: scale(0.9); }
          to   { opacity: 1; transform: scale(1); }
        }
        .anim-fade-up   { animation: fadeUp   0.7s ease forwards; }
        .anim-slide-r   { animation: slideRight 0.6s ease forwards; }
        .anim-scale-in  { animation: scaleIn  0.5s ease forwards; }
        .delay-1 { animation-delay: 0.1s; opacity: 0; }
        .delay-2 { animation-delay: 0.25s; opacity: 0; }
        .delay-3 { animation-delay: 0.4s; opacity: 0; }
        .delay-4 { animation-delay: 0.55s; opacity: 0; }
        .delay-5 { animation-delay: 0.7s; opacity: 0; }

        .card-hover {
          transition: transform 0.3s ease, box-shadow 0.3s ease;
        }
        .card-hover:hover {
          transform: translateY(-6px);
          box-shadow: 0 20px 40px rgba(16,185,129,0.15);
        }

        .gradient-text {
          background: linear-gradient(135deg, #10b981, #34d399, #6ee7b7);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }

        .hero-bg {
          background:
            radial-gradient(ellipse at 20% 50%, rgba(16,185,129,0.18) 0%, transparent 60%),
            radial-gradient(ellipse at 80% 20%, rgba(52,211,153,0.12) 0%, transparent 50%),
            radial-gradient(ellipse at 60% 80%, rgba(5,150,105,0.10) 0%, transparent 50%),
            linear-gradient(160deg, #0a0f0a 0%, #0d1a0e 40%, #0a1510 100%);
        }

        .section-dark {
          background: linear-gradient(160deg, #0a0f0a 0%, #0d1a0e 100%);
        }

        .section-mid {
          background: linear-gradient(160deg, #0d1a0e 0%, #111f12 100%);
        }

        .glass-card {
          background: rgba(255,255,255,0.03);
          border: 1px solid rgba(52,211,153,0.12);
          backdrop-filter: blur(8px);
        }

        .pill-badge {
          background: rgba(52,211,153,0.15);
          border: 1px solid rgba(52,211,153,0.3);
          color: #6ee7b7;
        }
      `}</style>

      <div className="font-body min-h-screen flex flex-col">

        {/* ── HEADER ─────────────────────────────────────────────────────────── */}
        <header className="fixed top-0 left-0 right-0 z-50 px-6 py-4"
          style={{ background: "rgba(10,15,10,0.85)", backdropFilter: "blur(16px)", borderBottom: "1px solid rgba(52,211,153,0.1)" }}>
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <div className="font-display text-2xl font-bold gradient-text">RecycleIt</div>
            <nav className="hidden md:flex items-center gap-6 text-sm text-gray-400">
              {["Home","Awareness","How It Works","Contact"].map((item, i) => (
                <Link key={i} to={item === "Home" ? "/" : `/${item.toLowerCase().replace(/ /g,"-")}`}
                  className="hover:text-emerald-400 transition-colors">{item}</Link>
              ))}
            </nav>
            <Link to="/login"
              className="px-5 py-2 rounded-xl text-sm font-semibold text-white transition-all hover:scale-105"
              style={{ background: "linear-gradient(135deg, #059669, #10b981)" }}>
              Login / Sign Up
            </Link>
          </div>
        </header>

        <main className="flex-grow">

          {/* ── HERO ─────────────────────────────────────────────────────────── */}
          <section className="hero-bg relative min-h-screen flex items-center pt-20 overflow-hidden">
            <Particles />

            {/* Decorative rings */}
            <div className="absolute right-0 top-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full opacity-5"
              style={{ border: "120px solid #10b981", filter: "blur(2px)" }} />
            <div className="absolute right-20 top-1/2 -translate-y-1/2 w-[400px] h-[400px] rounded-full opacity-5"
              style={{ border: "60px solid #34d399", filter: "blur(1px)" }} />

            <div className="relative z-10 max-w-7xl mx-auto px-6 py-24 grid lg:grid-cols-2 gap-16 items-center">
              {/* Left */}
              <div>
                <div className="pill-badge inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-medium mb-6 anim-fade-up delay-1">
                  ♻️ India's Trusted E-Waste Marketplace
                </div>
                <h1 className="font-display text-5xl sm:text-6xl xl:text-7xl font-bold text-white leading-[1.05] mb-6 anim-fade-up delay-2">
                  Sell Your<br />
                  <span className="gradient-text">E‑Waste</span><br />
                  Get Paid Today.
                </h1>
                <p className="text-gray-400 text-lg leading-relaxed mb-8 max-w-lg anim-fade-up delay-3">
                  Easy, transparent, and eco‑friendly. Get the best market price from certified recyclers — directly at your doorstep.
                </p>
                <div className="flex flex-wrap gap-4 anim-fade-up delay-4">
                  <Link to="/login"
                    className="px-8 py-4 rounded-2xl text-white font-semibold text-base transition-all hover:scale-105 hover:shadow-xl"
                    style={{ background: "linear-gradient(135deg, #059669, #10b981)", boxShadow: "0 8px 32px rgba(16,185,129,0.3)" }}>
                    Sell Now →
                  </Link>
                  <a href="https://wa.me/919876543210"
                    className="px-8 py-4 rounded-2xl font-semibold text-sm transition-all hover:scale-105 flex items-center gap-2"
                    style={{ background: "rgba(37,211,102,0.1)", border: "1px solid rgba(37,211,102,0.3)", color: "#4ade80" }}>
                    <span>💬</span> WhatsApp Pickup
                  </a>
                </div>

                {/* Mini stats */}
                <div className="flex flex-wrap gap-6 mt-10 anim-fade-up delay-5">
                  {STATS.map((s) => (
                    <div key={s.label}>
                      <p className="font-display text-2xl font-bold text-emerald-400">{s.value}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right — visual card stack */}
              <div className="hidden lg:flex items-center justify-center anim-scale-in delay-3">
                <div className="relative w-80 h-80">
                  {/* Background card */}
                  <div className="absolute -right-6 -bottom-6 w-72 h-72 rounded-3xl rotate-6 opacity-40"
                    style={{ background: "linear-gradient(135deg, rgba(16,185,129,0.2), rgba(52,211,153,0.1))", border: "1px solid rgba(52,211,153,0.2)" }} />
                  {/* Main card */}
                  <div className="relative z-10 w-72 h-72 rounded-3xl p-6 flex flex-col justify-between"
                    style={{ background: "linear-gradient(135deg, rgba(16,185,129,0.15), rgba(5,150,105,0.08))", border: "1px solid rgba(52,211,153,0.25)", backdropFilter: "blur(12px)" }}>
                    <div className="flex items-center justify-between">
                      <span className="text-4xl">📱</span>
                      <span className="pill-badge px-3 py-1 rounded-full text-xs">Pending Pickup</span>
                    </div>
                    <div>
                      <p className="text-gray-400 text-sm">iPhone 12 Pro · 256GB</p>
                      <p className="font-display text-3xl font-bold text-emerald-400 mt-1">₹18,500</p>
                      <p className="text-gray-500 text-xs mt-1">Best quote received</p>
                    </div>
                    <div className="w-full bg-white/10 rounded-full h-1.5">
                      <div className="h-1.5 rounded-full" style={{ width: "65%", background: "linear-gradient(90deg, #10b981, #34d399)" }} />
                    </div>
                    <div className="flex gap-2">
                      {["PENDING","QUOTED","ASSIGNED","DONE"].map((s, i) => (
                        <div key={s} className={`flex-1 h-1 rounded-full ${i < 2 ? "bg-emerald-400" : "bg-white/10"}`} />
                      ))}
                    </div>
                  </div>
                  {/* Floating badge */}
                  <div className="absolute -top-4 -right-4 z-20 px-4 py-2 rounded-xl text-sm font-semibold"
                    style={{ background: "linear-gradient(135deg, #059669, #10b981)", boxShadow: "0 4px 20px rgba(16,185,129,0.4)", color: "white" }}>
                    +₹18,500 💰
                  </div>
                </div>
              </div>
            </div>

            {/* Wave divider */}
            <div className="absolute bottom-0 left-0 right-0">
              <svg viewBox="0 0 1440 80" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M0 80L1440 80L1440 40C1200 0 960 80 720 40C480 0 240 80 0 40L0 80Z" fill="#0d1a0e"/>
              </svg>
            </div>
          </section>

          {/* ── CATEGORIES ───────────────────────────────────────────────────── */}
          <section className="section-mid py-20 px-6">
            <div className="max-w-7xl mx-auto">
              <div className="text-center mb-12">
                <p className="text-emerald-400 text-sm font-medium tracking-widest uppercase mb-3">What We Accept</p>
                <h2 className="font-display text-4xl font-bold text-white">Waste Categories</h2>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                {CATEGORIES.map((cat, i) => (
                  <div key={i} className="glass-card card-hover rounded-2xl p-5 text-center cursor-pointer group">
                    <div className={`w-14 h-14 mx-auto rounded-xl bg-gradient-to-br ${cat.color} flex items-center justify-center text-2xl mb-3 group-hover:scale-110 transition-transform`}>
                      {cat.icon}
                    </div>
                    <p className="text-sm text-gray-300 font-medium">{cat.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* ── HOW IT WORKS ─────────────────────────────────────────────────── */}
          <section className="section-dark py-24 px-6 relative overflow-hidden">
            {/* Background accent */}
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full opacity-5"
              style={{ background: "radial-gradient(circle, #10b981, transparent)" }} />

            <div className="max-w-7xl mx-auto relative z-10">
              <div className="text-center mb-14">
                <p className="text-emerald-400 text-sm font-medium tracking-widest uppercase mb-3">Simple Process</p>
                <h2 className="font-display text-4xl font-bold text-white">How It Works</h2>
                <p className="text-gray-500 mt-3 max-w-xl mx-auto">From request to payment in 4 easy steps</p>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {STEPS.map((step, i) => (
                  <div key={i} className="relative glass-card card-hover rounded-2xl p-6">
                    {/* Connector line */}
                    {i < STEPS.length - 1 && (
                      <div className="hidden lg:block absolute top-10 left-full w-6 h-px z-10"
                        style={{ background: "linear-gradient(90deg, rgba(52,211,153,0.4), transparent)" }} />
                    )}
                    <div className="flex items-center gap-3 mb-4">
                      <span className="font-display text-4xl font-bold opacity-20 text-emerald-400">{step.num}</span>
                      <span className="text-3xl">{step.icon}</span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-white mb-2">{step.title}</h3>
                    <p className="text-gray-500 text-sm leading-relaxed">{step.desc}</p>
                  </div>
                ))}
              </div>

              <div className="mt-12 text-center">
                <Link to="/login"
                  className="inline-flex items-center gap-2 px-8 py-4 rounded-2xl text-white font-semibold transition-all hover:scale-105"
                  style={{ background: "linear-gradient(135deg, #059669, #10b981)", boxShadow: "0 8px 32px rgba(16,185,129,0.25)" }}>
                  Get Started Now →
                </Link>
              </div>
            </div>
          </section>

          {/* ── TRUST SECTION ────────────────────────────────────────────────── */}
          <section className="section-mid py-20 px-6">
            <div className="max-w-7xl mx-auto">
              <div className="text-center mb-12">
                <p className="text-emerald-400 text-sm font-medium tracking-widest uppercase mb-3">Why Choose Us</p>
                <h2 className="font-display text-4xl font-bold text-white">Built on Trust</h2>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {TRUST.map((item, i) => (
                  <div key={i} className="glass-card card-hover rounded-2xl p-6">
                    <div className="text-4xl mb-4">{item.icon}</div>
                    <h3 className="font-display text-base font-bold text-white mb-2">{item.title}</h3>
                    <p className="text-gray-500 text-sm leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* ── AWARENESS TEASER ─────────────────────────────────────────────── */}
          <section className="section-dark py-20 px-6">
            <div className="max-w-7xl mx-auto">
              <div className="rounded-3xl p-10 sm:p-16 text-center relative overflow-hidden"
                style={{ background: "linear-gradient(135deg, rgba(5,150,105,0.2), rgba(16,185,129,0.08))", border: "1px solid rgba(52,211,153,0.15)" }}>
                <div className="absolute inset-0 opacity-5">
                  {[...Array(8)].map((_, i) => (
                    <div key={i} className="absolute text-8xl" style={{
                      left: `${Math.random() * 100}%`, top: `${Math.random() * 100}%`, transform: `rotate(${Math.random()*360}deg)`
                    }}>♻</div>
                  ))}
                </div>
                <div className="relative z-10">
                  <p className="text-emerald-400 text-sm font-medium tracking-widest uppercase mb-3">Did You Know?</p>
                  <h2 className="font-display text-4xl sm:text-5xl font-bold text-white mb-4">
                    1 ton of circuit boards<br />has more gold than
                  </h2>
                  <p className="font-display text-6xl font-bold gradient-text mb-6">100 tons of ore</p>
                  <p className="text-gray-400 max-w-xl mx-auto mb-8">
                    Your old devices are worth more than you think. Proper recycling recovers precious metals and keeps toxic chemicals out of our soil and water.
                  </p>
                  <Link to="/awareness"
                    className="inline-flex items-center gap-2 px-7 py-3 rounded-xl font-semibold text-white transition hover:scale-105"
                    style={{ background: "rgba(52,211,153,0.15)", border: "1px solid rgba(52,211,153,0.3)" }}>
                    Learn More About E-Waste →
                  </Link>
                </div>
              </div>
            </div>
          </section>

          {/* ── FINAL CTA ────────────────────────────────────────────────────── */}
          <section className="section-dark py-24 px-6">
            <div className="max-w-3xl mx-auto text-center">
              <h2 className="font-display text-5xl font-bold text-white mb-4">
                Ready to <span className="gradient-text">Recycle</span>?
              </h2>
              <p className="text-gray-400 text-lg mb-8">
                Join thousands of users who've already turned their e-waste into cash while protecting the environment.
              </p>
              <div className="flex flex-wrap justify-center gap-4">
                <Link to="/login"
                  className="px-10 py-4 rounded-2xl text-white font-bold text-base transition-all hover:scale-105"
                  style={{ background: "linear-gradient(135deg, #059669, #10b981)", boxShadow: "0 8px 32px rgba(16,185,129,0.35)" }}>
                  Start Selling Today
                </Link>
                <Link to="/contact"
                  className="px-10 py-4 rounded-2xl font-semibold text-sm"
                  style={{ background: "rgba(52,211,153,0.08)", border: "1px solid rgba(52,211,153,0.2)", color: "#6ee7b7" }}>
                  Contact Us
                </Link>
              </div>
            </div>
          </section>

        </main>

        <Footer />
      </div>
    </>
  );
}