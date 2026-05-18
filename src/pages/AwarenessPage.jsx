import React from "react";

import Footer from "../components/common/Footer";

const articles = [
  {
    title: "What is E‑Waste?",
    content:
      "Electronic waste includes discarded computers, TVs, phones, and appliances. It contains valuable materials but also toxic substances.",
    image: "♻️",
  },
  {
    title: "Why Recycle?",
    content:
      "Recycling e‑waste recovers gold, silver, copper, and reduces pollution. One ton of circuit boards contains more gold than 100 tons of ore.",
    image: "🌍",
  },
  {
    title: "Environmental Impact",
    content:
      "Toxic chemicals like lead and mercury can seep into soil and water. Proper recycling prevents this and conserves resources.",
    image: "🌱",
  },
  {
    title: "How We Help",
    content:
      "We connect you with certified recyclers, ensure safe disposal, and give you the best price for your old electronics.",
    image: "🤝",
  },
];

export default function AwarenessPage() {
  return (
    <div className="min-h-screen flex flex-col">
      
      <main className="flex-grow py-12 px-4 max-w-6xl mx-auto">
        <h1 className="text-4xl font-bold text-text-primary text-center mb-4">
          E‑Waste Awareness
        </h1>
        <p className="text-text-secondary text-center mb-12 max-w-2xl mx-auto">
          Understanding the importance of recycling electronic waste for a sustainable future.
        </p>

        <div className="grid md:grid-cols-2 gap-8">
          {articles.map((article, idx) => (
            <div key={idx} className="bg-card p-6 rounded-2xl shadow-soft">
              <div className="text-5xl mb-4">{article.image}</div>
              <h2 className="text-2xl font-bold mb-2">{article.title}</h2>
              <p className="text-text-secondary">{article.content}</p>
            </div>
          ))}
        </div>

        <div className="mt-12 bg-primary text-white p-8 rounded-2xl text-center">
          <h2 className="text-2xl font-bold mb-2">Join the Movement</h2>
          <p className="mb-4">
            Every recycled device makes a difference. Start today.
          </p>
          <button className="bg-white text-primary px-6 py-3 rounded-xl font-semibold">
            Sell Your E‑Waste
          </button>
        </div>
      </main>
      <Footer />
    </div>
  );
}