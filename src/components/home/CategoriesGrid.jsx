import React from "react";
import { Link } from "react-router-dom";
import { CATEGORIES } from "../../utils/constants";

export default function CategoriesGrid() {
  return (
    <section className="py-12 px-4 max-w-6xl mx-auto">
      <h2 className="text-3xl font-bold text-text-primary text-center mb-8">
        Waste Categories
      </h2>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {CATEGORIES.map((cat) => (
          <Link
            key={cat.id}
            to={`/request?category=${cat.id}`}
            className="bg-card p-6 rounded-2xl shadow-soft text-center hover:shadow-lg transition transform hover:-translate-y-1"
          >
            <div className="text-4xl mb-2">{cat.icon}</div>
            <h3 className="font-semibold text-sm">{cat.label}</h3>
          </Link>
        ))}
      </div>
    </section>
  );
}