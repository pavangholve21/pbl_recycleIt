import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { db } from "../firebase/config";
import toast from "react-hot-toast";

import Footer from "../components/common/Footer";
import Spinner from "../components/common/Spinner";

export default function ProfilePage() {
  const { currentUser, userRole } = useAuth();
  const [loading, setLoading] = useState(true);
  const [userData, setUserData] = useState({
    name: "",
    phone: "",
    role: "",
    address: "",
    centerName: "",
    verified: false,
  });

  useEffect(() => {
    const fetchUser = async () => {
      if (!currentUser) return;
      const docRef = doc(db, "users", currentUser.uid);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        setUserData(docSnap.data());
      }
      setLoading(false);
    };
    fetchUser();
  }, [currentUser]);

  const handleChange = (e) => {
    setUserData({ ...userData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await updateDoc(doc(db, "users", currentUser.uid), {
        name: userData.name,
        address: userData.address,
        centerName: userData.centerName,
      });
      toast.success("Profile updated");
    } catch (error) {
      toast.error(error.message);
    }
  };

  if (loading)
    return (
      <div className="flex justify-center items-center h-screen">
        <Spinner size="w-12 h-12" />
      </div>
    );

  return (
    <div className="min-h-screen flex flex-col">
     
      <main className="flex-grow py-12 px-4 max-w-3xl mx-auto w-full">
        <h1 className="text-3xl font-bold text-text-primary mb-6">My Profile</h1>
        <form onSubmit={handleSubmit} className="bg-card p-8 rounded-2xl shadow-soft space-y-4">
          <div>
            <label className="block text-text-primary font-medium mb-1">Full Name</label>
            <input
              type="text"
              name="name"
              value={userData.name || ""}
              onChange={handleChange}
              className="w-full p-3 border rounded-xl"
            />
          </div>
          <div>
            <label className="block text-text-primary font-medium mb-1">Phone Number</label>
            <input
              type="text"
              value={userData.phone || ""}
              disabled
              className="w-full p-3 border rounded-xl bg-gray-100"
            />
          </div>
          <div>
            <label className="block text-text-primary font-medium mb-1">Role</label>
            <input
              type="text"
              value={userData.role || ""}
              disabled
              className="w-full p-3 border rounded-xl bg-gray-100"
            />
          </div>
          {(userRole === "member" || userRole === "center") && (
            <div>
              <label className="block text-text-primary font-medium mb-1">Address</label>
              <textarea
                name="address"
                value={userData.address || ""}
                onChange={handleChange}
                rows="3"
                className="w-full p-3 border rounded-xl"
              />
            </div>
          )}
          {userRole === "center" && (
            <div>
              <label className="block text-text-primary font-medium mb-1">Center Name</label>
              <input
                type="text"
                name="centerName"
                value={userData.centerName || ""}
                onChange={handleChange}
                className="w-full p-3 border rounded-xl"
              />
            </div>
          )}
          <button
            type="submit"
            className="w-full bg-primary text-white py-3 rounded-xl text-lg font-semibold"
          >
            Update Profile
          </button>
        </form>
      </main>
      <Footer />
    </div>
  );
}