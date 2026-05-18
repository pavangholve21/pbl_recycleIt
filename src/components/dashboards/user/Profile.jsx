import React, { useState, useEffect } from "react";
import { useAuth } from "../../../context/AuthContext";
import { db } from "../../../firebase/config";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import toast from "react-hot-toast";

const inputCls = "w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-300 bg-white";
const readonlyCls = "w-full px-3 py-2.5 border border-gray-100 rounded-xl text-sm bg-gray-50 text-gray-400 cursor-not-allowed";

const Field = ({ label, children }) => (
  <div>
    <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">{label}</label>
    {children}
  </div>
);

const Profile = () => {
  const { currentUser } = useAuth();
  const [profile,  setProfile]  = useState(null);
  const [form,     setForm]     = useState({ name: "", phone: "", address: "" });
  const [loading,  setLoading]  = useState(true);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    if (!currentUser) return;
    const load = async () => {
      try {
        const snap = await getDoc(doc(db, "users", currentUser.uid));
        if (snap.exists()) {
          const d = snap.data();
          setProfile(d);
          setForm({ name: d.name || "", phone: d.phone || "", address: d.address || "" });
        }
      } catch {
        toast.error("Failed to load profile");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [currentUser]);

  const handleChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!currentUser) return;
    setUpdating(true);
    try {
      await updateDoc(doc(db, "users", currentUser.uid), { ...form });
      setProfile((p) => ({ ...p, ...form }));
      toast.success("Profile updated ✅");
    } catch {
      toast.error("Update failed");
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-3 py-12 text-gray-400">
        <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
        </svg>
        Loading profile…
      </div>
    );
  }

  const initials = (form.name || profile?.email || "U").charAt(0).toUpperCase();

  return (
    <div className="max-w-2xl">
      {/* Avatar Header */}
      <div className="bg-gradient-to-r from-emerald-600 to-teal-600 rounded-2xl p-6 text-white flex items-center gap-4 mb-6">
        <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur flex items-center justify-center text-3xl font-bold">
          {initials}
        </div>
        <div>
          <h2 className="text-xl font-bold">{profile?.name || "Your Profile"}</h2>
          <p className="text-emerald-100 text-sm">{profile?.email || ""}</p>
          <span className="mt-1 inline-block bg-white/20 px-3 py-0.5 rounded-full text-xs capitalize">
            {profile?.role || "user"}
          </span>
        </div>
      </div>

      {/* Form */}
      <div className="bg-white border border-gray-100 rounded-2xl shadow-sm p-6">
        <h3 className="font-bold text-gray-800 mb-5">Edit Profile</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field label="Full Name">
            <input type="text" name="name" value={form.name} onChange={handleChange}
              required placeholder="Your full name" className={inputCls} />
          </Field>

          <Field label="Email Address">
            <input type="email" value={profile?.email || ""} readOnly className={readonlyCls} />
            <p className="text-xs text-gray-400 mt-1">Email cannot be changed</p>
          </Field>

          <Field label="Phone Number">
            <input type="tel" name="phone" value={form.phone} onChange={handleChange}
              placeholder="+91 XXXXX XXXXX" className={inputCls} />
          </Field>

          <Field label="Address">
            <textarea name="address" value={form.address} onChange={handleChange}
              rows={3} placeholder="Your pickup address (used to auto-fill requests)" className={inputCls} />
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Eco Points">
              <input type="text" value={`${profile?.ecoPoints ?? 0} pts`} readOnly className={readonlyCls} />
            </Field>
            <Field label="Member Since">
              <input type="text" readOnly className={readonlyCls}
                value={profile?.createdAt?.toDate?.()?.toLocaleDateString() || profile?.createdAt || "—"} />
            </Field>
          </div>

          <button
            type="submit" disabled={updating}
            className="w-full bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 text-white font-semibold py-2.5 rounded-xl transition disabled:opacity-50 mt-2"
          >
            {updating ? "Saving…" : "Save Changes"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Profile;