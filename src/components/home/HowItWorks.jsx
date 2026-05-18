import React from "react";

const steps = [
  { number: 1, title: "Submit Request", desc: "Tell us about your e‑waste." },
  { number: 2, title: "Centers Quote", desc: "Recyclers give their best price." },
  { number: 3, title: "We Add Margin", desc: "Our small service fee." },
  { number: 4, title: "You Accept", desc: "Choose the best offer." },
  { number: 5, title: "Free Pickup", desc: "We collect and pay you." },
];

export default function HowItWorks() {
  return (
    <section className="py-12 bg-white">
      <div className="max-w-6xl mx-auto px-4">
        <h2 className="text-3xl font-bold text-text-primary text-center mb-8">
          How It Works
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-6">
          {steps.map((step) => (
            <div key={step.number} className="text-center">
              <div className="w-12 h-12 bg-primary text-white rounded-full flex items-center justify-center mx-auto mb-3 text-xl font-bold">
                {step.number}
              </div>
              <h3 className="font-semibold text-lg">{step.title}</h3>
              <p className="text-text-secondary text-sm mt-1">{step.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}