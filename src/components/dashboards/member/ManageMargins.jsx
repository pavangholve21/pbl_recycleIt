import React, { useEffect, useState } from "react";
import { db } from "../../../firebase/config";
import { doc, getDoc, setDoc } from "firebase/firestore";
import toast from "react-hot-toast";

export default function ManageMargins() {
  const [memberMargin, setMemberMargin] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchMargin = async () => {
      try {
        const ref = doc(db, "settings", "margins");
        const snapshot = await getDoc(ref);
        if (snapshot.exists()) {
          setMemberMargin(snapshot.data()?.adminMargin ?? 0);
        }
      } catch (error) {
        toast.error("Failed to load margin");
        console.error("Error fetching margin:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchMargin();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await setDoc(doc(db, "settings", "margins"), {
        adminMargin: Number(memberMargin) || 0,
      });
      toast.success("Margin updated");
    } catch (error) {
      toast.error("Failed to update margin");
      console.error("Error saving margin:", error);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-6 text-center">Loading margins...</div>;
  }

  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold mb-6">Manage Margin</h1>
      <div className="bg-card p-6 rounded-2xl shadow-soft max-w-md">
        <div className="mb-4">
          <label className="block text-sm font-medium text-text-secondary">
            Recycler member margin (%)
          </label>
          <input
            type="number"
            value={memberMargin}
            onChange={(e) => setMemberMargin(Number(e.target.value))}
            className="w-full p-3 border rounded-xl"
            min={0}
            max={100}
          />
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="bg-primary text-white px-6 py-3 rounded-xl disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save Margin"}
        </button>
      </div>
    </div>
  );
}
