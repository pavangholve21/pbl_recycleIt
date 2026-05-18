export const ROLES = {
  USER: "user",
  MEMBER: "member",
  CENTER: "center",
};

export const REQUEST_STATUS = {
  SUBMITTED: "submitted",
  SENT_TO_CENTERS: "sentToCenters",
  QUOTED: "quoted",
  MARGIN_ADDED: "marginAdded",
  OFFER_SENT: "offerSent",
  ACCEPTED: "accepted",
  SCHEDULED: "scheduled",
  COLLECTED: "collected",
  USER_CONFIRMED: "userConfirmed",
  CENTER_CONFIRMED: "centerConfirmed",
  COMPLETED: "completed",
};

export const MEMBER_REQUEST_STATUS = {
  PENDING: "pending",
  ASSIGNED: "assigned",
  PICKED: "picked",
  COMPLETED: "completed",
  CANCELLED: "cancelled",
};

export const CATEGORIES = [
  { id: "mobile", label: "Mobile Phones", icon: "📱" },
  { id: "laptop", label: "Laptops", icon: "💻" },
  { id: "tv", label: "TV", icon: "📺" },
  { id: "fridge", label: "Refrigerator", icon: "❄️" },
  { id: "batteries", label: "Batteries", icon: "🔋" },
  { id: "bulk", label: "Bulk Office Waste", icon: "🏢" },
];

export const CATEGORY_FIELDS = {
  mobile: [
    { name: "brand", type: "text", label: "Brand", required: true },
    { name: "model", type: "text", label: "Model", required: true },
    {
      name: "condition",
      type: "select",
      label: "Condition",
      options: ["Working", "Dead"],
      required: true,
    },
    { name: "screenCondition", type: "text", label: "Screen Condition" },
    { name: "chargerIncluded", type: "checkbox", label: "Charger Included" },
    { name: "quantity", type: "number", label: "Quantity", required: true },
    { name: "pickupAddress", type: "textarea", label: "Pickup Address", required: true },
    { name: "photos", type: "file", label: "Upload Photos", multiple: true },
    { name: "preferredDate", type: "date", label: "Preferred Pickup Date" },
  ],
  laptop: [
    { name: "brand", type: "text", label: "Brand", required: true },
    { name: "processor", type: "text", label: "Processor" },
    { name: "ram", type: "text", label: "RAM" },
    { name: "storage", type: "text", label: "Storage" },
    {
      name: "condition",
      type: "select",
      label: "Working Condition",
      options: ["Working", "Dead"],
      required: true,
    },
    { name: "quantity", type: "number", label: "Quantity", required: true },
    { name: "pickupAddress", type: "textarea", label: "Pickup Address", required: true },
    { name: "photos", type: "file", label: "Upload Photos", multiple: true },
    { name: "preferredDate", type: "date", label: "Preferred Pickup Date" },
  ],
  fridge: [
    { name: "brand", type: "text", label: "Brand", required: true },
    { name: "capacity", type: "text", label: "Capacity (Liters)" },
    {
      name: "condition",
      type: "select",
      label: "Working Condition",
      options: ["Working", "Dead"],
      required: true,
    },
    { name: "weight", type: "number", label: "Weight in KG", required: true },
    { name: "pickupAddress", type: "textarea", label: "Pickup Address", required: true },
    { name: "photos", type: "file", label: "Upload Photos", multiple: true },
    { name: "preferredDate", type: "date", label: "Preferred Pickup Date" },
  ],
  bulk: [
    { name: "companyName", type: "text", label: "Company Name", required: true },
    { name: "wasteDescription", type: "textarea", label: "Waste Description", required: true },
    { name: "estimatedWeight", type: "number", label: "Estimated Weight (KG)", required: true },
    { name: "gst", type: "text", label: "GST Number (Optional)" },
    { name: "pickupLocation", type: "text", label: "Pickup Location", required: true },
    { name: "photos", type: "file", label: "Upload Images", multiple: true },
    { name: "preferredDate", type: "date", label: "Preferred Pickup Date" },
  ],
};
