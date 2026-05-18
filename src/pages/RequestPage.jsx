import React, { useState } from "react";
import { createPickup } from "../services/pickupService";
import { useAuth } from "../context/AuthContext";
import toast from "react-hot-toast";

const RequestPage = () => {
  const { currentUser } = useAuth();

  const [formData, setFormData] = useState({
    type: "",
    estimatedWeight: "",
    address: "",
    description: "",
    preferredDate: "",
    preferredTime: "",
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const pickupData = {
        ...formData,
        userId: currentUser.uid,
        userName: currentUser.displayName || "Unknown",
        userContact: currentUser.phoneNumber || "",
        status: "PENDING",
      };
      await createPickup(pickupData);

      toast.success("🌿 Pickup Request Submitted Successfully!");
      setFormData({ type: "", estimatedWeight: "", address: "", description: "", preferredDate: "", preferredTime: "" });
    } catch (error) {
      toast.error("Something went wrong ❌");
    }
  };

  return (
    <div className="relative min-h-screen bg-gradient-to-br from-green-50 via-white to-green-100 overflow-hidden flex items-center justify-center px-4">

      {/* Background Glow */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-green-300 rounded-full mix-blend-multiply blur-3xl opacity-30 animate-pulse"></div>
      <div className="absolute bottom-0 right-0 w-[400px] h-[400px] bg-green-400 rounded-full mix-blend-multiply blur-3xl opacity-20 animate-pulse"></div>

      <div className="relative z-10 w-full max-w-3xl bg-white/80 backdrop-blur-lg p-12 rounded-3xl shadow-2xl border border-green-200">

        {/* Heading */}
        <div className="text-center mb-10">
          <h1 className="text-4xl font-extrabold text-green-700">
            Request E-Waste Pickup ♻
          </h1>
          <p className="text-gray-600 mt-3">
            Submit your e-waste pickup request and help build a greener future.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">

          {/* Type */}
          <div className="relative">
            <select
              name="type"
              value={formData.type}
              onChange={handleChange}
              required
              className="w-full px-4 py-4 rounded-xl border border-green-300 focus:ring-2 focus:ring-green-500 focus:outline-none bg-white"
            >
              <option value="">Select Type</option>
              <option value="Electronics - Mobile">Mobile</option>
              <option value="Electronics - Laptop">Laptop</option>
              <option value="Electronics - TV">TV</option>
              <option value="Appliances">Home Appliances</option>
              <option value="Other">Other</option>
            </select>
          </div>

          {/* Estimated Weight */}
          <div className="relative">
            <input
              type="number"
              name="estimatedWeight"
              value={formData.estimatedWeight}
              onChange={handleChange}
              placeholder="Estimated Weight (kg)"
              required
              className="w-full px-4 py-4 rounded-xl border border-green-300 focus:ring-2 focus:ring-green-500 focus:outline-none bg-white"
            />
          </div>

          {/* Address */}
          <div className="relative">
            <textarea
              name="address"
              rows="4"
              value={formData.address}
              onChange={handleChange}
              placeholder="Pickup Address"
              required
              className="w-full px-4 py-4 rounded-xl border border-green-300 focus:ring-2 focus:ring-green-500 focus:outline-none bg-white resize-none"
            />
          </div>

          {/* Description */}
          <div className="relative">
            <textarea
              name="description"
              rows="3"
              value={formData.description}
              onChange={handleChange}
              placeholder="Description"
              required
              className="w-full px-4 py-4 rounded-xl border border-green-300 focus:ring-2 focus:ring-green-500 focus:outline-none bg-white resize-none"
            />
          </div>

          {/* Preferred Date */}
          <div className="relative">
            <input
              type="date"
              name="preferredDate"
              value={formData.preferredDate}
              onChange={handleChange}
              required
              className="w-full px-4 py-4 rounded-xl border border-green-300 focus:ring-2 focus:ring-green-500 focus:outline-none bg-white"
            />
          </div>

          {/* Preferred Time */}
          <div className="relative">
            <select
              name="preferredTime"
              value={formData.preferredTime}
              onChange={handleChange}
              required
              className="w-full px-4 py-4 rounded-xl border border-green-300 focus:ring-2 focus:ring-green-500 focus:outline-none bg-white"
            >
              <option value="">Select Preferred Time</option>
              <option value="09:00-11:00">09:00-11:00</option>
              <option value="11:00-13:00">11:00-13:00</option>
              <option value="14:00-16:00">14:00-16:00</option>
              <option value="16:00-18:00">16:00-18:00</option>
            </select>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="w-full bg-gradient-to-r from-green-500 to-green-700 text-white py-4 rounded-xl text-lg font-semibold transition duration-500 hover:scale-105 hover:shadow-xl active:scale-95"
          >
            Submit Pickup Request 
          </button>

        </form>

        {/* Extra Info Section */}
        <div className="mt-10 text-center text-sm text-gray-500">
          Your request will be reviewed by our recycling center and you’ll
          receive a quotation soon.
        </div>
      </div>
    </div>
  );
};

export default RequestPage;