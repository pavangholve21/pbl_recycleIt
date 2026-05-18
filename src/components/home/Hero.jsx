import React from "react";
import { Link } from "react-router-dom";

export default function Hero() {
  const openWhatsApp = () => {
    const message = encodeURIComponent(
      "Hello RecycleIt, I want to sell my e-waste.\nName:\nLocation:\nWaste Type:\nPhotos attached."
    );
    window.open(`https://wa.me/1234567890?text=${message}`, "_blank");
  };

  return (
    <section className="bg-gradient-to-br from-light-bg to-white py-16 px-4">
      <div className="max-w-6xl mx-auto text-center">
        <h1 className="text-4xl md:text-5xl font-bold text-text-primary mb-6">
          Sell Your E‑Waste at the Best Market Price
        </h1>
        <p className="text-text-secondary text-lg mb-8 max-w-2xl mx-auto">
          Easy, transparent, and eco‑friendly. Get quotes from verified recyclers.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            to="/request"
            className="bg-primary text-white px-8 py-4 rounded-2xl text-lg font-semibold shadow-soft hover:bg-opacity-90 transition"
          >
            Sell Now
          </Link>
          <button
            onClick={openWhatsApp}
            className="bg-green-600 text-white px-8 py-4 rounded-2xl text-lg font-semibold shadow-soft hover:bg-green-700 transition flex items-center justify-center gap-2"
          >
            <span>📱</span>
            Request Pickup via WhatsApp
          </button>
        </div>
      </div>
    </section>
  );
}