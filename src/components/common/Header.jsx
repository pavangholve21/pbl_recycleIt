import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { Menu, Transition } from "@headlessui/react";
import { UserCircleIcon } from "@heroicons/react/24/outline";

export default function Header() {
  const { currentUser, userRole, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/"); // redirect after logout
  };

  return (
    <header className="bg-white shadow-soft py-3 px-6 flex items-center justify-between">
      <Link to="/" className="text-2xl font-bold text-primary">
        RecycleIt
      </Link>

      <nav className="hidden md:flex space-x-6">
        <Link to="/" className="text-text-primary hover:text-primary transition">
          Home
        </Link>
        <Link to="/awareness" className="text-text-primary hover:text-primary transition">
          Awareness
        </Link>
        <Link to="/how-it-works" className="text-text-primary hover:text-primary transition">
          How It Works
        </Link>
        <Link to="/contact" className="text-text-primary hover:text-primary transition">
          Contact
        </Link>
      </nav>

      <div className="flex items-center gap-3">
        {currentUser ? (
          <Menu as="div" className="relative">
            <Menu.Button className="flex items-center gap-2 bg-light-bg px-3 py-2 rounded-xl hover:bg-opacity-80">
              <UserCircleIcon className="w-6 h-6 text-primary" />
              <span className="hidden sm:inline text-sm font-medium">
                {currentUser.phoneNumber}
              </span>
            </Menu.Button>

            <Transition
              enter="transition duration-100 ease-out"
              enterFrom="transform scale-95 opacity-0"
              enterTo="transform scale-100 opacity-100"
              leave="transition duration-75 ease-out"
              leaveFrom="transform scale-100 opacity-100"
              leaveTo="transform scale-95 opacity-0"
            >
              <Menu.Items className="absolute right-0 mt-2 w-48 origin-top-right bg-white rounded-xl shadow-soft py-1 focus:outline-none">
                <Menu.Item>
                  {({ active }) => (
                    <Link
                      to="/profile"
                      className={`block px-4 py-2 text-sm ${
                        active ? "bg-light-bg text-primary" : "text-text-primary"
                      }`}
                    >
                      Profile
                    </Link>
                  )}
                </Menu.Item>

                <Menu.Item>
                  {({ active }) => (
                    <Link
                      to="/dashboard"
                      className={`block px-4 py-2 text-sm ${
                        active ? "bg-light-bg text-primary" : "text-text-primary"
                      }`}
                    >
                      Dashboard
                    </Link>
                  )}
                </Menu.Item>

                <Menu.Item>
                  {({ active }) => (
                    <button
                      onClick={handleLogout}
                      className={`block w-full text-left px-4 py-2 text-sm ${
                        active ? "bg-light-bg text-red-600" : "text-text-primary"
                      }`}
                    >
                      Logout
                    </button>
                  )}
                </Menu.Item>
              </Menu.Items>
            </Transition>
          </Menu>
        ) : (
          <Link
            to="/login"
            className="bg-primary text-white px-4 py-2 rounded-xl text-sm font-semibold"
          >
            Login
          </Link>
        )}
      </div>
    </header>
  );
}