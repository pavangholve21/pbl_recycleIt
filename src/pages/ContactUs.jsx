import React, { useState } from "react";
import { db } from "../firebase/config";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import toast from "react-hot-toast";

const ContactUs = () => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    message: "",
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      await addDoc(collection(db, "contactMessages"), {
        ...formData,
        createdAt: serverTimestamp(),
      });

      toast.success("🌿 Message Sent Successfully!");
      setFormData({ name: "", email: "", message: "" });
    } catch (error) {
      toast.error("Something went wrong ❌");
    }
  };

  return (
    <div className="relative min-h-screen bg-gradient-to-br from-green-50 via-white to-green-100 overflow-hidden">

      {/* Background Glow Effects */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-green-300 rounded-full mix-blend-multiply blur-3xl opacity-30 animate-pulse"></div>
      <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-green-400 rounded-full mix-blend-multiply blur-3xl opacity-20 animate-pulse"></div>

      <div className="relative z-10 max-w-6xl mx-auto px-6 py-20">

        {/* Heading */}
        <div className="text-center mb-16">
          <h1 className="text-5xl font-extrabold text-green-700">
            Contact RecycleIT ♻
          </h1>
          <p className="mt-4 text-gray-600 text-lg">
            Have questions or partnership ideas? Let’s build a greener future together.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-14 items-center">

          {/* Left Info Cards */}
          <div className="space-y-8">
            {[
              { title: "Email Us", value: "support@recycleit.com", icon: "📧" },
              { title: "Call Us", value: "+91 98765 43210", icon: "📞" },
              { title: "Visit Us", value: "Kolhapur, Maharashtra, India", icon: "📍" },
            ].map((item, index) => (
              <div
                key={index}
                className="bg-white p-8 rounded-3xl shadow-xl border border-green-100 hover:-translate-y-2 hover:shadow-green-200 transition duration-500"
              >
                <h3 className="text-2xl font-semibold text-green-600 mb-2">
                  {item.icon} {item.title}
                </h3>
                <p className="text-gray-600">{item.value}</p>
              </div>
            ))}
          </div>

          {/* Contact Form */}
          <div className="bg-white/80 backdrop-blur-lg p-10 rounded-3xl shadow-2xl border border-green-200">

            <h2 className="text-3xl font-bold text-green-700 mb-10 text-center">
              Send a Message
            </h2>

            <form onSubmit={handleSubmit} className="space-y-8">

              {/* Name */}
              <div className="relative">
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder=" "
                  required
                  className="peer w-full px-4 pt-6 pb-2 rounded-xl border border-green-300 focus:ring-2 focus:ring-green-500 focus:outline-none bg-white"
                />
                <label className="absolute left-4 top-2 text-sm text-gray-500 transition-all
                  peer-placeholder-shown:top-4
                  peer-placeholder-shown:text-base
                  peer-placeholder-shown:text-gray-400
                  peer-focus:top-2
                  peer-focus:text-sm
                  peer-focus:text-green-600
                  bg-white px-1">
                  Your Name
                </label>
              </div>

              {/* Email */}
              <div className="relative">
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder=" "
                  required
                  className="peer w-full px-4 pt-6 pb-2 rounded-xl border border-green-300 focus:ring-2 focus:ring-green-500 focus:outline-none bg-white"
                />
                <label className="absolute left-4 top-2 text-sm text-gray-500 transition-all
                  peer-placeholder-shown:top-4
                  peer-placeholder-shown:text-base
                  peer-placeholder-shown:text-gray-400
                  peer-focus:top-2
                  peer-focus:text-sm
                  peer-focus:text-green-600
                  bg-white px-1">
                  Your Email
                </label>
              </div>

              {/* Message */}
              <div className="relative">
                <textarea
                  name="message"
                  rows="5"
                  value={formData.message}
                  onChange={handleChange}
                  placeholder=" "
                  required
                  className="peer w-full px-4 pt-6 pb-2 rounded-xl border border-green-300 focus:ring-2 focus:ring-green-500 focus:outline-none bg-white resize-none"
                />
                <label className="absolute left-4 top-2 text-sm text-gray-500 transition-all
                  peer-placeholder-shown:top-4
                  peer-placeholder-shown:text-base
                  peer-placeholder-shown:text-gray-400
                  peer-focus:top-2
                  peer-focus:text-sm
                  peer-focus:text-green-600
                  bg-white px-1">
                  Your Message
                </label>
              </div>

              {/* Button */}
              <button
                type="submit"
                className="w-full bg-gradient-to-r from-green-500 to-green-700 text-white py-4 rounded-xl text-lg font-semibold transition duration-500 hover:scale-105 hover:shadow-xl active:scale-95"
              >
                Send Message 
              </button>

            </form>
          </div>

        </div>
      </div>

      {/* Bottom CTA */}
      <div className="bg-green-700 py-16 text-center text-white">
        <h3 className="text-3xl font-bold">
          Recycle Today. Protect Tomorrow. ♻
        </h3>
        <p className="mt-3 text-green-200">
          Join the movement towards a sustainable future.
        </p>
      </div>
    </div>
  );
};

export default ContactUs;