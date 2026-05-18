import React, { useState, useEffect } from "react";
import { useAuth } from "../../../context/AuthContext";
import { db } from "../../../firebase/config";
import { doc, getDoc } from "firebase/firestore";
import { createPickup } from "../../../services/pickupService";
import toast from "react-hot-toast";

const WASTE_TYPES = [
  { value: "Plastic",             label: "♻️  Plastic",              hasExtras: false },
  { value: "Metal",               label: "🔩  Metal",                hasExtras: false },
  { value: "Paper",               label: "📄  Paper",                hasExtras: false },
  { value: "Electronics - Mobile",label: "📱  Electronics – Mobile", hasExtras: true  },
  { value: "Electronics - Laptop",label: "💻  Electronics – Laptop", hasExtras: true  },
  { value: "E-waste",             label: "🖥️  E-waste (Other)",       hasExtras: true  },
];

const TIME_SLOTS = [
  "09:00–11:00",
  "11:00–13:00",
  "14:00–16:00",
  "16:00–18:00",
];

const EMPTY_FORM = {
  type: "",
  estimatedWeight: "",
  address: "",
  description: "",
  preferredDate: "",
  preferredTime: "",
  extraDetails: { Brand: "", Model: "", Condition: "", Storage: "" },
};

const Field = ({ label, required, children }) => (
  <div>
    <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
      {label} {required && <span className="text-rose-400">*</span>}
    </label>
    {children}
  </div>
);

const inputCls = "w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-300 bg-white placeholder-gray-300";

const CreatePickup = ({ onSuccess }) => {
  const { currentUser } = useAuth();
  const [form, setForm]         = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  // Auto-fill address from profile
  useEffect(() => {
    if (!currentUser) return;
    const load = async () => {
      try {
        const snap = await getDoc(doc(db, "users", currentUser.uid));
        if (snap.exists() && snap.data().address) {
          setForm((f) => ({ ...f, address: snap.data().address }));
        }
      } catch { /* silent */ }
    };
    load();
  }, [currentUser]);

  const set = (name, value) => {
    if (name.startsWith("extra.")) {
      const key = name.slice(6);
      setForm((f) => ({ ...f, extraDetails: { ...f.extraDetails, [key]: value } }));
    } else {
      setForm((f) => ({ ...f, [name]: value }));
    }
  };

  const handleChange = (e) => set(e.target.name, e.target.value);

  const selectedType = WASTE_TYPES.find((w) => w.value === form.type);
  const showExtras   = selectedType?.hasExtras;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!currentUser) return toast.error("Please log in first");

    setSubmitting(true);
    try {
      await createPickup({
        ...form,
        userId:      currentUser.uid,
        userName:    currentUser.displayName || "",
        userContact: currentUser.phoneNumber  || currentUser.email || "",
        userEmail:   currentUser.email || "",
      });
      toast.success("Pickup request submitted! 🎉");
      setForm(EMPTY_FORM);
      onSuccess?.();
    } catch {
      toast.error("Failed to submit. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const today = new Date().toISOString().split("T")[0];

  return (
    <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-emerald-600 to-green-600 px-6 py-5 text-white">
        <h2 className="text-xl font-bold">New Pickup Request</h2>
        <p className="text-emerald-100 text-sm mt-0.5">Fill in the details below and we'll handle the rest.</p>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {/* Waste Type */}
          <Field label="Waste Type" required>
            <select name="type" value={form.type} onChange={handleChange} required className={inputCls}>
              <option value="">Select type…</option>
              {WASTE_TYPES.map((w) => (
                <option key={w.value} value={w.value}>{w.label}</option>
              ))}
            </select>
          </Field>

          {/* Weight */}
          <Field label="Estimated Weight (kg)" required>
            <input
              type="number" name="estimatedWeight" value={form.estimatedWeight}
              onChange={handleChange} min="0.1" step="0.1" required
              placeholder="e.g. 2.5" className={inputCls}
            />
          </Field>

          {/* Date */}
          <Field label="Preferred Date" required>
            <input
              type="date" name="preferredDate" value={form.preferredDate}
              onChange={handleChange} min={today} required className={inputCls}
            />
          </Field>

          {/* Time Slot */}
          <Field label="Preferred Time Slot" required>
            <select name="preferredTime" value={form.preferredTime} onChange={handleChange} required className={inputCls}>
              <option value="">Select slot…</option>
              {TIME_SLOTS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </Field>

          {/* Address */}
          <Field label="Pickup Address" required>
            <input
              type="text" name="address" value={form.address}
              onChange={handleChange} required placeholder="Street, City, PIN"
              className={`${inputCls} sm:col-span-2`}
            />
          </Field>

          {/* Description */}
          <div className="sm:col-span-2">
            <Field label="Description" required>
              <textarea
                name="description" value={form.description} onChange={handleChange}
                rows={3} required placeholder="Brief description of items to be picked up…"
                className={inputCls}
              />
            </Field>
          </div>
        </div>

        {/* Electronics Extras */}
        {showExtras && (
          <div className="border border-emerald-100 rounded-xl p-4 bg-emerald-50/50">
            <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wider mb-3">
              📱 Electronics Details
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {["Brand", "Model", "Storage"].map((key) => (
                <Field key={key} label={key}>
                  <input
                    type="text" name={`extra.${key}`}
                    value={form.extraDetails[key]} onChange={handleChange}
                    placeholder={key} className={inputCls}
                  />
                </Field>
              ))}
              <Field label="Condition">
                <select name="extra.Condition" value={form.extraDetails.Condition} onChange={handleChange} className={inputCls}>
                  <option value="">Select…</option>
                  <option value="Working">Working</option>
                  <option value="Not Working">Not Working</option>
                  <option value="Damaged">Damaged</option>
                </select>
              </Field>
            </div>
          </div>
        )}

        {/* Submit */}
        <button
          type="submit" disabled={submitting}
          className="w-full bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 text-white font-semibold py-3 rounded-xl transition disabled:opacity-50 shadow-sm shadow-emerald-200"
        >
          {submitting ? (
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
  );
};

export default CreatePickup;