import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  HomeIcon,
  ClipboardDocumentListIcon,
  CurrencyRupeeIcon,
  TruckIcon,
  UserIcon,
} from "@heroicons/react/24/outline";

export default function Sidebar() {
  const { userRole, currentUser, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  const userLinks = [
    { to: "/dashboard", icon: HomeIcon, label: "Dashboard" },
    { to: "/dashboard/requests", icon: ClipboardDocumentListIcon, label: "My Pickups" },
    { to: "/dashboard/offers", icon: CurrencyRupeeIcon, label: "Offers" },
    { to: "/dashboard/tracking", icon: TruckIcon, label: "Pickup Status" },
     { to: "/profile", icon: UserIcon, label: "Profile" },
  ];

  const memberLinks = [
    { to: "/dashboard", icon: HomeIcon, label: "Dashboard" },
    { to: "/dashboard/requests", icon: ClipboardDocumentListIcon, label: "All Pickups" },
    { to: "/dashboard/users", icon: UserIcon, label: "Users" },
    { to: "/dashboard/margins", icon: CurrencyRupeeIcon, label: "Manage Margins" },
    { to: "/dashboard/whatsapp", icon: TruckIcon, label: "WhatsApp Requests" },
    { to: "/dashboard/profile", icon: UserIcon, label: "Profile" },
  ];

  const centerLinks = [
    { to: "/dashboard", icon: HomeIcon, label: "Dashboard" },
    { to: "/dashboard/new-requests", icon: ClipboardDocumentListIcon, label: "New Pickups" },
    { to: "/dashboard/quotations", icon: CurrencyRupeeIcon, label: "Submit Quotation" },
    { to: "/dashboard/orders", icon: TruckIcon, label: "Active Orders" },
    { to: "/dashboard/profile", icon: UserIcon, label: "Profile" },
  ];

  let links = [];
  if (userRole === "user") links = userLinks;
  else if (userRole === "member") links = memberLinks;
  else if (userRole === "center") links = centerLinks;

  return (
    <header className="bg-white shadow-soft px-6 py-3 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="text-xl font-bold text-primary">RecycleIt</div>
        <nav className="flex flex-wrap items-center gap-2">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `flex items-center gap-2 px-3 py-2 rounded-xl text-sm transition ${
                  isActive
                    ? "bg-primary text-white"
                    : "text-text-primary hover:bg-light-bg"
                }`
              }
            >
              <link.icon className="w-4 h-4" />
              <span>{link.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="flex items-center gap-3">
        {currentUser && (
          <span className="text-sm text-text-secondary">
            {currentUser.phoneNumber || currentUser.email}
          </span>
        )}
        <button
          onClick={handleLogout}
          className="bg-red-600 text-white px-4 py-2 rounded-xl text-sm"
        >
          Logout
        </button>
      </div>
    </header>
  );
}
