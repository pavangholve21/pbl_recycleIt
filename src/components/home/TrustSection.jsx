import React from "react";

const trustPoints = [
  { icon: "✅", title: "Verified Centers" },
  { icon: "🌱", title: "Safe Disposal" },
  { icon: "📋", title: "Govt Guidelines" },
  { icon: "💰", title: "Transparent Pricing" },
];

export default function TrustSection() {
  return (
    <section className="py-12 bg-light-bg">
      <div className="max-w-4xl mx-auto px-4">
        <h2 className="text-2xl font-bold text-text-primary text-center mb-8">
          Why Choose RecycleIt?
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {trustPoints.map((point, idx) => (
            <div key={idx} className="text-center">
              <div className="text-4xl mb-2">{point.icon}</div>
              <p className="font-semibold">{point.title}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}