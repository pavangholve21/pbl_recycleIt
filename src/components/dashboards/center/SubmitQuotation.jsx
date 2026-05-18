import React, { useState, useEffect } from "react";
import { db } from "../../../firebase/config";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { useAuth } from "../../../context/AuthContext";
import toast from "react-hot-toast";

const SubmitQuotation = ({ requestId }) => {
  const { currentUser } = useAuth();
  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    pricePerKg: "",
    estimatedPrice: "",
    notes: "",
  });

  useEffect(() => {
    const fetchRequest = async () => {
      if (!requestId) return;
      try {
        const docRef = doc(db, "requests", requestId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setRequest({ id: docSnap.id, ...docSnap.data() });
        } else {
          toast.error("Request not found");
        }
      } catch (error) {
        console.error("Error fetching request:", error);
        toast.error("Failed to load request");
      } finally {
        setLoading(false);
      }
    };

    fetchRequest();
  }, [requestId]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    // Auto-calculate estimatedPrice if pricePerKg and weight are available
    if (name === "pricePerKg" && request?.estimatedWeight) {
      const pricePerKg = parseFloat(value) || 0;
      const weight = parseFloat(request.estimatedWeight) || 0;
      const estimatedPrice = pricePerKg * weight;
      setFormData((prev) => ({ ...prev, estimatedPrice: estimatedPrice.toFixed(2) }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!request) return;

    setSubmitting(true);
    try {
      const quotation = {
        pricePerKg: parseFloat(formData.pricePerKg),
        estimatedPrice: parseFloat(formData.estimatedPrice),
        notes: formData.notes,
        submittedBy: currentUser.uid,
        submittedAt: new Date(),
      };

      await updateDoc(doc(db, "requests", requestId), {
        centerPrice: quotation,
        status: "QUOTED_BY_CENTER",
        quotedAt: new Date(),
      });

      toast.success("Quotation submitted successfully");
      // Optionally, redirect or close modal
    } catch (error) {
      console.error("Error submitting quotation:", error);
      toast.error("Failed to submit quotation");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="p-6">Loading request...</div>;
  }

  if (!request) {
    return <div className="p-6">Request not found.</div>;
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">Submit Quotation</h1>

      <div className="bg-card p-6 rounded-2xl shadow-soft mb-6">
        <h2 className="text-xl font-semibold mb-4">Request Details</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-text-secondary">User Name</p>
            <p>{request.userName || request.userId}</p>
          </div>
          <div>
            <p className="text-sm text-text-secondary">Type</p>
            <p>{request.type || request.category}</p>
          </div>
          <div>
            <p className="text-sm text-text-secondary">Estimated Weight</p>
            <p>{request.estimatedWeight ?? request.formData?.weight} kg</p>
          </div>
          <div>
            <p className="text-sm text-text-secondary">Address</p>
            <p>{request.address || request.formData?.address}</p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-card p-6 rounded-2xl shadow-soft">
        <h2 className="text-xl font-semibold mb-4">Quotation Details</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium mb-2">Price per Kg (₹)</label>
            <input
              type="number"
              name="pricePerKg"
              value={formData.pricePerKg}
              onChange={handleChange}
              step="0.01"
              min="0"
              required
              className="w-full p-2 border rounded-xl"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Estimated Total Price (₹)</label>
            <input
              type="number"
              name="estimatedPrice"
              value={formData.estimatedPrice}
              onChange={handleChange}
              step="0.01"
              min="0"
              required
              className="w-full p-2 border rounded-xl"
            />
          </div>
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium mb-2">Notes</label>
          <textarea
            name="notes"
            value={formData.notes}
            onChange={handleChange}
            rows="4"
            className="w-full p-2 border rounded-xl"
            placeholder="Additional notes or conditions..."
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="bg-blue-600 text-white px-6 py-2 rounded-xl disabled:opacity-50"
        >
          {submitting ? "Submitting..." : "Submit Quotation"}
        </button>
      </form>
    </div>
  );
};

export default SubmitQuotation;