export const formatDate = (timestamp) => {
  if (!timestamp) return "";
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

export const getStatusColor = (status) => {
  const colors = {
    submitted: "bg-blue-100 text-blue-800",
    sentToCenters: "bg-purple-100 text-purple-800",
    quoted: "bg-yellow-100 text-yellow-800",
    marginAdded: "bg-orange-100 text-orange-800",
    offerSent: "bg-indigo-100 text-indigo-800",
    accepted: "bg-green-100 text-green-800",
    scheduled: "bg-teal-100 text-teal-800",
    collected: "bg-cyan-100 text-cyan-800",
    completed: "bg-success text-white",
  };
  return colors[status] || "bg-gray-100 text-gray-800";
};