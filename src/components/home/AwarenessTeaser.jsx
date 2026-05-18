import React from "react";
import { Link } from "react-router-dom";

export default function AwarenessTeaser() {
  return (
    <section className="py-12 bg-primary text-white">
      <div className="max-w-4xl mx-auto text-center px-4">
        <h2 className="text-3xl font-bold mb-4">Know Your E‑Waste</h2>
        <p className="text-lg mb-6">
          Learn about the environmental impact of e‑waste and how recycling helps.
        </p>
        <Link
          to="/awareness"
          className="inline-block bg-white text-primary px-6 py-3 rounded-xl font-semibold hover:bg-opacity-90 transition"
        >
          Explore Awareness Center
        </Link>
      </div>
    </section>
  );
}