import React, { useEffect, useState, useMemo } from "react";
import { useAuth } from "../../../context/AuthContext";
import { db } from "../../../firebase/config";
import { doc, getDoc } from "firebase/firestore";
import { getUserPickups, getUserNotifications, acceptOffer, rejectOffer, cancelPickup, STATUS_LABELS, STATUS_COLORS, createPickup, markNotificationRead } from "../../../services/pickupService";
import toast from "react-hot-toast";

// ─── Status helpers ───────────────────────────────────────────────────────────
const STATUS_STEPS = [
  { key: "PENDING_REVIEW",        label: "Submitted",   icon: "📝" },
  { key: "OFFER_SENT",            label: "Offer Sent",  icon: "💰" },
  { key: "USER_ACCEPTED",         label: "Accepted",    icon: "✅" },
  { key: "ASSIGNED_TO_COLLECTOR", label: "Assigned",    icon: "🚛" },
  { key: "PICKED_UP",             label: "Picked Up",   icon: "📦" },
  { key: "COMPLETED",             label: "Done",        icon: "🎉" },
];

const Badge = ({ status }) => {
  const cls = STATUS_COLORS[status] || "bg-gray-100 text-gray-600 border-gray-200";
  return <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold border ${cls}`}>{STATUS_LABELS[status] || status}</span>;
};

const typeIcon = (type = "") => {
  if (type.includes("Mobile")) return "📱";
  if (type.includes("Laptop")) return "💻";
  if (type.includes("E-waste") || type.includes("ewaste")) return "🖥️";
  if (type === "Plastic") return "♻️";
  if (type === "Metal") return "🔩";
  return "📦";
};

// ─── Offer Card ───────────────────────────────────────────────────────────────
const OfferCard = ({ pickup, onAccept, onReject }) => {
  const [busy, setBusy] = useState(false);
  const handle = async (fn, msg) => {
    if (!window.confirm(msg)) return;
    setBusy(true);
    try { await fn(pickup.id); toast.success(msg.includes("Accept") ? "Offer accepted! 🎉" : "Offer rejected."); }
    catch { toast.error("Action failed."); }
    finally { setBusy(false); }
  };

  return (
    <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border-2 border-emerald-300 rounded-2xl p-4 shadow-sm">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-2xl">{typeIcon(pickup.type)}</span>
          <div>
            <p className="font-bold text-gray-900 text-sm">{pickup.type || "E-waste"}</p>
            <p className="text-xs text-gray-400">{pickup.estimatedWeight} kg</p>
          </div>
        </div>
        <span className="px-3 py-1 bg-blue-100 text-blue-700 text-xs font-bold rounded-full border border-blue-200">💰 New Offer</span>
      </div>

      <div className="flex items-center justify-between bg-white rounded-xl p-4 mb-4 shadow-sm">
        <div className="text-center">
          <p className="text-xs text-gray-400 mb-0.5">You receive</p>
          <p className="text-3xl font-extrabold text-emerald-600">₹{pickup.userAmount?.toLocaleString("en-IN")}</p>
        </div>
        <div className="h-12 w-px bg-gray-200" />
        <div className="text-center">
          <p className="text-xs text-gray-400 mb-0.5">Weight</p>
          <p className="text-lg font-bold text-gray-700">{pickup.estimatedWeight} kg</p>
        </div>
        <div className="h-12 w-px bg-gray-200" />
        <div className="text-center">
          <p className="text-xs text-gray-400 mb-0.5">Rate</p>
          <p className="text-lg font-bold text-gray-700">₹{pickup.estimatedWeight ? Math.round(pickup.userAmount / pickup.estimatedWeight) : "—"}/kg</p>
        </div>
      </div>

      <div className="flex gap-2">
        <button onClick={() => handle(rejectOffer, "Reject this offer?")} disabled={busy}
          className="flex-1 py-2.5 border-2 border-rose-300 text-rose-600 font-bold text-sm rounded-xl hover:bg-rose-50 transition disabled:opacity-50">
          ✕ Reject
        </button>
        <button onClick={() => handle(acceptOffer, "Accept this offer?")} disabled={busy}
          className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl transition shadow-sm shadow-emerald-200 disabled:opacity-50">
          ✓ Accept Offer
        </button>
      </div>
    </div>
  );
};

// ─── Pickup Mini Card ─────────────────────────────────────────────────────────
const MiniCard = ({ pickup, onCancel }) => {
  const [expanded, setExpanded] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const handleCancel = async () => {
    if (!window.confirm("Cancel this pickup?")) return;
    setCancelling(true);
    try { await cancelPickup(pickup.id); toast.success("Pickup cancelled."); }
    catch { toast.error("Failed to cancel."); }
    finally { setCancelling(false); }
  };

  const currentStep = STATUS_STEPS.findIndex((s) => s.key === pickup.status);

  return (
    <div className="bg-white border border-gray-100 rounded-2xl shadow-sm hover:shadow-md transition-all overflow-hidden">
      <div className={`h-1 w-full ${
        pickup.status === "COMPLETED" ? "bg-gradient-to-r from-emerald-400 to-green-500" :
        pickup.status === "REJECTED"  ? "bg-gradient-to-r from-rose-400 to-red-500" :
        pickup.status === "MISMATCH"  ? "bg-gradient-to-r from-orange-400 to-rose-400" :
        "bg-gradient-to-r from-emerald-300 to-teal-400"
      }`} />
      <div className="p-4">
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className="text-xl">{typeIcon(pickup.type)}</span>
            <div>
              <p className="font-semibold text-gray-800 text-sm">{pickup.type || "Pickup"}</p>
              <p className="text-xs text-gray-400 font-mono">{pickup.id?.slice(0,10)}…</p>
            </div>
          </div>
          <Badge status={pickup.status} />
        </div>

        <div className="grid grid-cols-3 gap-2 text-xs mb-3">
          <div><p className="text-gray-400">Weight</p><p className="font-semibold text-gray-700">{pickup.estimatedWeight ? `${pickup.estimatedWeight} kg` : "—"}</p></div>
          <div><p className="text-gray-400">Date</p><p className="font-semibold text-gray-700">{pickup.preferredDate || "—"}</p></div>
          <div><p className="text-gray-400">Offer</p><p className="font-semibold text-emerald-600">{pickup.userAmount ? `₹${pickup.userAmount}` : "Pending"}</p></div>
        </div>

        {/* PIN display */}
        {pickup.pickupPin && pickup.status !== "COMPLETED" && (
          <div className="flex items-center justify-between bg-indigo-50 border border-indigo-100 rounded-xl px-3 py-2 mb-3">
            <span className="text-xs text-indigo-400 font-medium">🔐 Your Pickup PIN</span>
            <span className="font-extrabold text-indigo-700 tracking-widest text-lg">{pickup.pickupPin}</span>
          </div>
        )}

        {/* Collector info */}
        {pickup.collectorName && (
          <div className="flex items-center gap-2 bg-teal-50 border border-teal-100 rounded-xl px-3 py-2 mb-3 text-xs">
            <span className="text-xl">🚛</span>
            <div>
              <p className="font-semibold text-teal-700">{pickup.collectorName}</p>
              {pickup.scheduledDate && <p className="text-teal-500">{pickup.scheduledDate} {pickup.scheduledTime}</p>}
            </div>
          </div>
        )}

        {/* Stepper */}
        {expanded && pickup.status !== "REJECTED" && pickup.status !== "MISMATCH" && (
          <div className="mt-2 overflow-x-auto pb-1">
            <div className="flex items-center gap-0 min-w-max">
              {STATUS_STEPS.map((s, i) => {
                const done = i < currentStep;
                const active = i === currentStep;
                return (
                  <React.Fragment key={s.key}>
                    <div className="flex flex-col items-center">
                      <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs border-2 ${
                        done ? "bg-emerald-500 border-emerald-500 text-white" :
                        active ? "bg-white border-emerald-500 text-emerald-600 shadow" :
                        "bg-gray-100 border-gray-200 text-gray-400"
                      }`}>
                        {done ? "✓" : s.icon}
                      </div>
                      <span className={`text-[9px] mt-1 w-12 text-center leading-tight ${
                        active ? "text-emerald-600 font-bold" : done ? "text-emerald-400" : "text-gray-400"
                      }`}>{s.label}</span>
                    </div>
                    {i < STATUS_STEPS.length - 1 && (
                      <div className={`h-0.5 w-6 mb-4 ${done ? "bg-emerald-400" : "bg-gray-200"}`} />
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex items-center gap-2 mt-2">
          <button onClick={() => setExpanded((v) => !v)}
            className="text-xs px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded-lg text-gray-600 font-medium transition">
            {expanded ? "Hide" : "Track"} →
          </button>
          {pickup.status === "PENDING_REVIEW" && (
            <button onClick={handleCancel} disabled={cancelling}
              className="text-xs px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg font-medium border border-rose-200 transition disabled:opacity-50">
              {cancelling ? "…" : "Cancel"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

// ─── Create Pickup Form ───────────────────────────────────────────────────────
const WASTE_TYPES = [
  { value: "Electronics - Mobile", label: "📱 Mobile Phone",   hasExtras: true },
  { value: "Electronics - Laptop", label: "💻 Laptop",         hasExtras: true },
  { value: "E-waste",              label: "🖥️ E-waste (Other)",hasExtras: true },
  { value: "Plastic",              label: "♻️ Plastic",         hasExtras: false },
  { value: "Metal",                label: "🔩 Metal",           hasExtras: false },
  { value: "Paper",                label: "📄 Paper",           hasExtras: false },
  { value: "Bulk Office Waste",    label: "🏢 Bulk Office",     hasExtras: false },
];

const TIME_SLOTS = ["09:00–11:00","11:00–13:00","14:00–16:00","16:00–18:00"];

const inp = "w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-300 bg-white";

const CreatePickupForm = ({ onSuccess, userProfile }) => {
  const { currentUser } = useAuth();
  const [form, setForm] = useState({
    type: "", estimatedWeight: "", address: userProfile?.address || "",
    description: "", preferredDate: "", preferredTime: "",
    extraDetails: { Brand: "", Model: "", Condition: "", Storage: "" },
    imageUrl: "",
  });
  const [submitting, setSubmitting] = useState(false);

  const set = (name, val) => {
    if (name.startsWith("extra.")) {
      const k = name.slice(6);
      setForm((f) => ({ ...f, extraDetails: { ...f.extraDetails, [k]: val } }));
    } else {
      setForm((f) => ({ ...f, [name]: val }));
    }
  };

  const showExtras = WASTE_TYPES.find((w) => w.value === form.type)?.hasExtras;
  const today = new Date().toISOString().split("T")[0];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!currentUser) return toast.error("Please log in first");
    setSubmitting(true);
    try {
      const { id, pin } = await createPickup({
        ...form,
        userId:      currentUser.uid,
        userName:    userProfile?.name || currentUser.displayName || "",
        userContact: currentUser.phoneNumber || currentUser.email || "",
      });
      toast.success(`Request submitted! Your PIN: ${pin} 🔐`);
      setForm({ type:"", estimatedWeight:"", address: userProfile?.address||"", description:"", preferredDate:"", preferredTime:"", extraDetails:{Brand:"",Model:"",Condition:"",Storage:""}, imageUrl:"" });
      onSuccess?.();
    } catch { toast.error("Failed to submit. Try again."); }
    finally { setSubmitting(false); }
  };

  return (
    <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">
      <div className="bg-gradient-to-r from-emerald-700 to-green-600 px-6 py-5 text-white">
        <h2 className="text-xl font-bold">New Pickup Request</h2>
        <p className="text-emerald-100 text-sm mt-0.5">Fill details — we'll give you the best offer!</p>
      </div>
      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        {/* Waste Type chips */}
        <div>
          <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Category *</label>
          <div className="flex flex-wrap gap-2">
            {WASTE_TYPES.map((w) => (
              <button key={w.value} type="button"
                onClick={() => set("type", w.value)}
                className={`px-3 py-2 rounded-xl text-sm font-medium border transition-all ${
                  form.type === w.value
                    ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                    : "bg-gray-50 text-gray-600 border-gray-200 hover:border-emerald-300"
                }`}>
                {w.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Weight (kg) *</label>
            <input type="number" value={form.estimatedWeight} onChange={(e) => set("estimatedWeight", e.target.value)}
              min="0.1" step="0.1" required placeholder="e.g. 2.5" className={inp} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Preferred Date *</label>
            <input type="date" value={form.preferredDate} onChange={(e) => set("preferredDate", e.target.value)}
              min={today} required className={inp} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Time Slot *</label>
            <select value={form.preferredTime} onChange={(e) => set("preferredTime", e.target.value)} required className={inp}>
              <option value="">Select…</option>
              {TIME_SLOTS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Pickup Address *</label>
            <input type="text" value={form.address} onChange={(e) => set("address", e.target.value)}
              required placeholder="Street, City, PIN" className={inp} />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Description *</label>
            <textarea value={form.description} onChange={(e) => set("description", e.target.value)}
              rows={2} required placeholder="Describe items to be picked up…" className={inp} />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Image URL (optional)</label>
            <input type="url" value={form.imageUrl} onChange={(e) => set("imageUrl", e.target.value)}
              placeholder="Paste Cloudinary or image URL…" className={inp} />
          </div>
        </div>

        {showExtras && (
          <div className="border border-emerald-100 rounded-xl p-4 bg-emerald-50/50">
            <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wider mb-3">📱 Device Details</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {["Brand","Model","Storage"].map((k) => (
                <div key={k}>
                  <label className="block text-xs font-semibold text-gray-400 mb-1">{k}</label>
                  <input type="text" value={form.extraDetails[k]} onChange={(e) => set(`extra.${k}`, e.target.value)}
                    placeholder={k} className={inp} />
                </div>
              ))}
              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-1">Condition</label>
                <select value={form.extraDetails.Condition} onChange={(e) => set("extra.Condition", e.target.value)} className={inp}>
                  <option value="">Select…</option>
                  <option>Working</option><option>Not Working</option><option>Damaged</option>
                </select>
              </div>
            </div>
          </div>
        )}

        <button type="submit" disabled={submitting || !form.type}
          className="w-full bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 text-white font-bold py-3.5 rounded-xl transition disabled:opacity-50 shadow-sm shadow-emerald-200">
          {submitting ? "Submitting…" : "Submit Pickup Request 🚛"}
        </button>
      </form>
    </div>
  );
};

// ─── Main UserDashboard ────────────────────────────────────────────────────────
const NAV = [
  { id: "overview",      label: "Overview",       icon: "🏠" },
  { id: "create",        label: "New Request",     icon: "➕" },
  { id: "pickups",       label: "My Pickups",      icon: "📦" },
  { id: "offers",        label: "Offers",          icon: "💰" },
  { id: "notifications", label: "Alerts",          icon: "🔔" },
  { id: "profile",       label: "Profile",         icon: "👤" },
];

export default function UserDashboard() {
  const { currentUser, logout } = useAuth();
  const [page,          setPage]          = useState("overview");
  const [pickups,       setPickups]       = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [userProfile,   setUserProfile]   = useState(null);
  const [sidebarOpen,   setSidebarOpen]   = useState(false);
  const [loading,       setLoading]       = useState(true);

  useEffect(() => {
    if (!currentUser) return;
    const unsub1 = getUserPickups(currentUser.uid, (data) => { setPickups(data); setLoading(false); });
    const unsub2 = getUserNotifications(currentUser.uid, setNotifications);
    getDoc(doc(db, "users", currentUser.uid)).then((s) => { if (s.exists()) setUserProfile(s.data()); });
    return () => { unsub1(); unsub2(); };
  }, [currentUser]);

  const stats = useMemo(() => {
    const completed  = pickups.filter((p) => p.status === "COMPLETED");
    const wasteSaved = completed.reduce((s, p) => s + (Number(p.estimatedWeight) || 0), 0);
    const co2        = wasteSaved * 1.44;
    const ecoPoints  = (userProfile?.ecoPoints ?? 0) + completed.length * 10;
    const earnings   = completed.reduce((s, p) => s + (Number(p.userAmount) || 0), 0);
    const offers     = pickups.filter((p) => p.status === "OFFER_SENT");
    return { total: pickups.length, completed: completed.length, wasteSaved, co2, ecoPoints, earnings, offers: offers.length };
  }, [pickups, userProfile]);

  const pendingOffers = useMemo(() => pickups.filter((p) => p.status === "OFFER_SENT"), [pickups]);
  const unreadCount   = notifications.filter((n) => !n.read).length;
  const nav           = (id) => { setPage(id); setSidebarOpen(false); };

  const renderPage = () => {
    switch (page) {
      case "overview":
        return (
          <div className="space-y-5">
            {/* Welcome banner */}
            <div className="bg-gradient-to-r from-emerald-700 via-green-700 to-teal-700 rounded-2xl p-5 text-white">
              <p className="text-emerald-200 text-sm">Welcome back,</p>
              <h2 className="text-2xl font-extrabold mt-0.5">{userProfile?.name || "User"} 👋</h2>
              <p className="text-emerald-200 text-xs mt-1">Making the planet greener, one pickup at a time 🌿</p>
            </div>

            {/* Eco Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: "Eco Points",    value: stats.ecoPoints,               icon: "⭐", color: "from-amber-400 to-orange-500",   sub: "points earned" },
                { label: "Waste Saved",   value: `${stats.wasteSaved.toFixed(1)} kg`, icon: "⚖️", color: "from-teal-400 to-cyan-500",    sub: "e-waste recycled" },
                { label: "CO₂ Diverted", value: `${stats.co2.toFixed(1)} kg`,   icon: "🌿", color: "from-emerald-400 to-green-500",   sub: "carbon offset" },
                { label: "Earnings",      value: `₹${stats.earnings.toLocaleString("en-IN")}`, icon: "💰", color: "from-green-500 to-emerald-600", sub: "total received" },
              ].map((s) => (
                <div key={s.label} className={`bg-gradient-to-br ${s.color} rounded-2xl p-4 text-white shadow-sm`}>
                  <span className="text-2xl">{s.icon}</span>
                  <p className="text-xl font-extrabold mt-1 leading-none">{s.value}</p>
                  <p className="text-xs text-white/70 mt-1">{s.label}</p>
                </div>
              ))}
            </div>

            {/* Pending Offers */}
            {pendingOffers.length > 0 && (
              <div>
                <h3 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
                  💰 Pending Offers
                  <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs font-bold rounded-full">{pendingOffers.length}</span>
                </h3>
                <div className="space-y-3">
                  {pendingOffers.map((p) => <OfferCard key={p.id} pickup={p} />)}
                </div>
              </div>
            )}

            {/* Recent Pickups */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold text-gray-800">Recent Requests</h3>
                <button onClick={() => nav("pickups")} className="text-xs text-emerald-600 hover:underline font-semibold">View all →</button>
              </div>
              {pickups.length === 0 ? (
                <div className="text-center py-10 bg-white rounded-2xl border border-gray-100">
                  <p className="text-4xl mb-2">♻️</p>
                  <p className="font-semibold text-gray-700">No pickups yet</p>
                  <button onClick={() => nav("create")} className="mt-2 text-sm text-emerald-600 underline">Create your first request →</button>
                </div>
              ) : (
                <div className="space-y-3">
                  {pickups.slice(0,3).map((p) => <MiniCard key={p.id} pickup={p} />)}
                </div>
              )}
            </div>
          </div>
        );

      case "create":
        return <CreatePickupForm onSuccess={() => nav("pickups")} userProfile={userProfile} />;

      case "offers":
        return (
          <div>
            <div className="flex items-center gap-2 mb-4">
              <h2 className="text-xl font-bold text-gray-900">Offers</h2>
              {pendingOffers.length > 0 && (
                <span className="px-2.5 py-1 bg-blue-100 text-blue-700 text-xs font-bold rounded-full">{pendingOffers.length} pending</span>
              )}
            </div>
            {pendingOffers.length === 0 ? (
              <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
                <p className="text-4xl mb-2">💰</p>
                <p className="font-semibold text-gray-700">No pending offers</p>
                <p className="text-sm text-gray-400 mt-1">Submit a pickup to get offers from HQ</p>
              </div>
            ) : (
              <div className="space-y-4">{pendingOffers.map((p) => <OfferCard key={p.id} pickup={p} />)}</div>
            )}
          </div>
        );

      case "pickups":
        return (
          <div>
            <h2 className="text-xl font-bold text-gray-900 mb-4">My Pickups</h2>
            {loading ? (
              <div className="flex items-center justify-center py-12 text-gray-400">
                <svg className="animate-spin h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
                Loading…
              </div>
            ) : pickups.length === 0 ? (
              <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
                <p className="text-4xl mb-2">📭</p>
                <p className="font-semibold text-gray-700">No pickups yet</p>
                <button onClick={() => nav("create")} className="mt-2 text-sm text-emerald-600 underline">Create your first pickup →</button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {pickups.map((p) => <MiniCard key={p.id} pickup={p} />)}
              </div>
            )}
          </div>
        );

      case "notifications":
        return (
          <div>
            <h2 className="text-xl font-bold text-gray-900 mb-4">Notifications</h2>
            {notifications.length === 0 ? (
              <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
                <p className="text-4xl mb-2">🔔</p>
                <p className="text-gray-600 font-semibold">No notifications yet</p>
              </div>
            ) : (
              <div className="space-y-2">
                {notifications.map((n) => (
                  <div key={n.id}
                    onClick={() => !n.read && markNotificationRead(n.id)}
                    className={`p-4 rounded-2xl border cursor-pointer transition ${n.read ? "bg-white border-gray-100 text-gray-500" : "bg-emerald-50 border-emerald-200 text-gray-800"}`}>
                    <div className="flex items-start gap-3">
                      <span className="text-xl">{n.read ? "📭" : "🔔"}</span>
                      <div className="flex-1">
                        <p className="text-sm font-medium">{n.message}</p>
                        <p className="text-xs text-gray-400 mt-1">{n.createdAt?.toDate?.()?.toLocaleString()}</p>
                      </div>
                      {!n.read && <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 mt-1 shrink-0" />}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      case "profile":
        return (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Profile</h2>
            <div className="space-y-3 text-sm">
              {[
                ["Name",    userProfile?.name],
                ["Phone",   currentUser?.phoneNumber],
                ["Email",   userProfile?.email],
                ["Address", userProfile?.address],
                ["Role",    userProfile?.role],
                ["Status",  userProfile?.status],
              ].map(([l, v]) => v ? (
                <div key={l} className="flex gap-3">
                  <span className="text-gray-400 w-20 shrink-0">{l}</span>
                  <span className="font-medium text-gray-800">{v}</span>
                </div>
              ) : null)}
            </div>
            <div className="mt-6 grid grid-cols-3 gap-3">
              {[
                { label: "Pickups",    value: stats.total },
                { label: "Eco Points", value: stats.ecoPoints },
                { label: "CO₂",       value: `${stats.co2.toFixed(1)} kg` },
              ].map((s) => (
                <div key={s.label} className="bg-emerald-50 border border-emerald-100 rounded-2xl p-3 text-center">
                  <p className="text-xl font-extrabold text-emerald-700">{s.value}</p>
                  <p className="text-xs text-emerald-500 mt-0.5">{s.label}</p>
                </div>
              ))}
            </div>
            <button onClick={logout}
              className="mt-6 w-full py-3 bg-rose-50 hover:bg-rose-100 text-rose-600 font-semibold rounded-xl border border-rose-200 transition text-sm">
              Logout
            </button>
          </div>
        );

      default: return null;
    }
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center text-gray-400 gap-3">
      <svg className="animate-spin h-6 w-6" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
      </svg>
      Loading…
    </div>
  );

  const SidebarNav = () => (
    <nav className="flex flex-col gap-1 p-3">
      {NAV.map((item) => {
        const active = page === item.id;
        return (
          <button key={item.id} onClick={() => nav(item.id)}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition text-left w-full ${
              active ? "bg-emerald-600 text-white shadow-sm" : "text-gray-600 hover:bg-emerald-50 hover:text-emerald-700"
            }`}>
            <span>{item.icon}</span>
            <span className="flex-1">{item.label}</span>
            {item.id === "notifications" && unreadCount > 0 && (
              <span className={`text-xs px-1.5 py-0.5 rounded-full font-bold ${active ? "bg-white/30 text-white" : "bg-emerald-100 text-emerald-700"}`}>{unreadCount}</span>
            )}
            {item.id === "offers" && pendingOffers.length > 0 && (
              <span className={`text-xs px-1.5 py-0.5 rounded-full font-bold ${active ? "bg-white/30 text-white" : "bg-blue-100 text-blue-700"}`}>{pendingOffers.length}</span>
            )}
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-60 shrink-0 flex-col bg-white border-r border-gray-100 shadow-sm">
        <div className="p-4 border-b border-gray-100 bg-gradient-to-r from-emerald-700 to-green-700">
          <p className="text-xs text-emerald-200 font-medium uppercase tracking-wider">User Portal</p>
          <p className="font-bold text-white mt-0.5 truncate">{userProfile?.name || "User"}</p>
          <div className="mt-2 flex items-center gap-2">
            <span className="text-xs bg-white/20 text-white px-2 py-0.5 rounded-full">⭐ {stats.ecoPoints} pts</span>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto"><SidebarNav /></div>
      </aside>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setSidebarOpen(false)} />
          <aside className="absolute left-0 top-0 bottom-0 w-64 bg-white shadow-2xl z-50 flex flex-col">
            <div className="p-4 border-b border-gray-100 bg-gradient-to-r from-emerald-700 to-green-700 flex items-center justify-between">
              <p className="font-bold text-white">{userProfile?.name || "User"}</p>
              <button onClick={() => setSidebarOpen(false)} className="text-white/80 hover:text-white">✕</button>
            </div>
            <div className="flex-1 overflow-y-auto"><SidebarNav /></div>
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile top bar */}
        <header className="lg:hidden flex items-center justify-between px-4 py-3 bg-white border-b border-gray-100 sticky top-0 z-30 shadow-sm">
          <button onClick={() => setSidebarOpen(true)} className="p-1.5 rounded-lg hover:bg-gray-100">
            <svg className="w-5 h-5 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <div className="flex items-center gap-2">
            <span className="text-lg">♻️</span>
            <span className="font-bold text-gray-800 text-sm">{NAV.find((n) => n.id === page)?.label}</span>
          </div>
          <button onClick={() => nav("notifications")} className="relative p-1.5">
            <span className="text-xl">🔔</span>
            {unreadCount > 0 && (
              <span className="absolute top-0 right-0 w-4 h-4 bg-emerald-500 rounded-full text-white text-[10px] flex items-center justify-center font-bold">{unreadCount}</span>
            )}
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6 overflow-y-auto">
          {renderPage()}
        </main>
      </div>
    </div>
  );
}
