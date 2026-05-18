import React, { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { CATEGORIES } from "../../utils/constants";
import { db } from "../../firebase/config";
import { doc, getDoc } from "firebase/firestore";
import { createPickup } from "../../services/pickupService";
import { useAuth } from "../../context/AuthContext";
import toast from "react-hot-toast";

const WASTE_TYPES = [
  { value: "Electronics - Mobile", label: "📱 Mobile Phone",    hasExtras: true  },
  { value: "Electronics - Laptop", label: "💻 Laptop",          hasExtras: true  },
  { value: "E-waste",              label: "🖥️ E-waste (Other)", hasExtras: true  },
  { value: "Plastic",              label: "♻️ Plastic",          hasExtras: false },
  { value: "Metal",                label: "🔩 Metal",            hasExtras: false },
  { value: "Paper",                label: "📄 Paper",            hasExtras: false },
  { value: "Bulk Office Waste",    label: "🏢 Bulk Office",      hasExtras: false },
];

const TIME_SLOTS = ["09:00–11:00", "11:00–13:00", "14:00–16:00", "16:00–18:00"];

const inp = "w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-300 bg-white placeholder-gray-300";

export default function DynamicRequestForm() {
  const [searchParams] = useSearchParams();
  const category = searchParams.get("category") || "";
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    type: category || "",
    estimatedWeight: "",
    address: "",
    description: "",
    preferredDate: "",
    preferredTime: "",
    imageUrl: "",
    extraDetails: { Brand: "", Model: "", Condition: "", Storage: "" },
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!currentUser) return;
    getDoc(doc(db, "users", currentUser.uid)).then((s) => {
      if (s.exists() && s.data().address) {
        setForm((f) => ({ ...f, address: s.data().address }));
      }
    }).catch(() => {});
  }, [currentUser]);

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
    if (!currentUser) {
      toast.error("Please login first");
      return navigate("/login");
    }
    if (!form.type) return toast.error("Select a waste category");
    setLoading(true);
    try {
      const { id, pin } = await createPickup({
        ...form,
        userId:      currentUser.uid,
        userName:    currentUser.displayName || "",
        userContact: currentUser.phoneNumber || currentUser.email || "",
        userEmail:   currentUser.email || "",
        category:    form.type,
      });
      toast.success(`Request submitted! Your PIN: ${pin} 🔐`);
      navigate("/dashboard");
    } catch (err) {
      toast.error("Failed to submit. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto py-8 px-4">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">
        {CATEGORIES.find((c) => c.id === category)?.label || "New Pickup Request"}
      </h1>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="bg-gradient-to-r from-emerald-700 to-green-600 px-6 py-5 text-white">
          <h2 className="text-lg font-bold">E-Waste Pickup Request</h2>
          <p className="text-emerald-100 text-sm mt-0.5">Fill in the details — we'll give you the best offer!</p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Waste Category *</label>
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
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Weight (kg) *</label>
              <input type="number" value={form.estimatedWeight} onChange={(e) => set("estimatedWeight", e.target.value)}
                min="0.1" step="0.1" required placeholder="e.g. 2.5" className={inp} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Preferred Date *</label>
              <input type="date" value={form.preferredDate} onChange={(e) => set("preferredDate", e.target.value)}
                min={today} required className={inp} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Time Slot *</label>
              <select value={form.preferredTime} onChange={(e) => set("preferredTime", e.target.value)} required className={inp}>
                <option value="">Select time slot…</option>
                {TIME_SLOTS.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Pickup Address *</label>
              <input type="text" value={form.address} onChange={(e) => set("address", e.target.value)}
                required placeholder="Street, City, PIN" className={inp} />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Description *</label>
              <textarea value={form.description} onChange={(e) => set("description", e.target.value)}
                rows={3} required placeholder="Describe the items to be picked up…" className={inp} />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Image URL (optional)</label>
              <input type="url" value={form.imageUrl} onChange={(e) => set("imageUrl", e.target.value)}
                placeholder="Paste image URL (Cloudinary, etc.)…" className={inp} />
            </div>
          </div>

          {showExtras && (
            <div className="border border-emerald-100 rounded-xl p-4 bg-emerald-50/50">
              <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wider mb-3">📱 Device Details</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {["Brand", "Model", "Storage"].map((k) => (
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
                    <option>Working</option>
                    <option>Not Working</option>
                    <option>Damaged</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          <button type="submit" disabled={loading || !form.type}
            className="w-full bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 text-white font-bold py-3.5 rounded-xl transition disabled:opacity-50 shadow-sm shadow-emerald-200">
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                </svg>
                Submitting…
              </span>
            ) : "Submit Pickup Request 🚛"}
          </button>
        </form>
      </div>
    </div>
  );
}
