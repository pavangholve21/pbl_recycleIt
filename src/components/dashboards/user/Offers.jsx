import React, { useState, useEffect } from "react";
import { useAuth } from "../../../context/AuthContext";
import { db } from "../../../firebase/config";
import { collection, query, where, onSnapshot, updateDoc, doc } from "firebase/firestore";
import toast from "react-hot-toast";

const Offers = () => {
  const { currentUser } = useAuth();
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentUser) return;

    const q = query(
      collection(db, "pickups"),
      where("userId", "==", currentUser.uid),
      where("status", "==", "QUOTED_BY_CENTER")
    );

    const unsub = onSnapshot(
      q,
      (snapshot) => {
        setOffers(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
        setLoading(false);
      },
      (error) => {
        console.error("Error fetching offers:", error);
        setLoading(false);
      }
    );

    return () => unsub();
  }, [currentUser]);

  const acceptOffer = async (requestId) => {
    try {
      await updateDoc(doc(db, "requests", requestId), {
        status: "ACCEPTED_BY_USER",
        acceptedAt: new Date(),
      });
      toast.success("Offer accepted!");
    } catch (error) {
      console.error("Error accepting offer:", error);
      toast.error("Failed to accept offer");
    }
  };

  if (loading) {
    return <div className="p-6">Loading offers...</div>;
  }

  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold mb-6">Offers</h2>

      {offers.length === 0 ? (
        <p>No offers available.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {offers.map((offer) => (
            <div key={offer.id} className="bg-white p-6 rounded-lg shadow">
              <h3 className="text-lg font-semibold mb-2">{offer.recyclerCenterName}</h3>
              <p className="text-sm text-gray-600 mb-1">Waste Type: {offer.wasteTypeAccepted}</p>
              <p className="text-sm text-gray-600 mb-1">Price per KG: ₹{offer.pricePerKg}</p>
              <p className="text-sm text-gray-600 mb-4">Expires: {offer.expiryDate}</p>
              <button
                onClick={() => acceptOffer(offer.id)}
                className="w-full bg-green-600 text-white py-2 rounded hover:bg-green-700"
              >
                Accept Offer
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Offers;