import React, { useState, useEffect } from "react";
import { Search, Plus, Filter, ShoppingBag, Tag, RefreshCcw, MapPin, ChevronRight, X, Image as ImageIcon, Upload } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { collection, query, orderBy, onSnapshot, addDoc, Timestamp, deleteDoc, doc } from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../firebase";
import { useAuth } from "../contexts/AuthContext";
import { useLanguage } from "../contexts/LanguageContext";
import { useTheme } from "../contexts/ThemeContext";
import { Listing, ListingType } from "../types";
import { toast } from "sonner";
import { cn } from "../lib/utils";
import { Trash2 as TrashIcon } from "lucide-react";

export default function Marketplace() {
  const { profile } = useAuth();
  const { t, language } = useLanguage();
  const { isDarkMode } = useTheme();
  const [activeTab, setActiveTab] = useState<ListingType>("buy");
  const [listings, setListings] = useState<Listing[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [newListing, setNewListing] = useState({
    material: "",
    quantity: 0,
    price: 0,
    imageUrl: "",
  });
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 800000) { // ~800KB limit for Firestore
        toast.error("Image is too large. Please select an image smaller than 800KB.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewListing({ ...newListing, imageUrl: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  useEffect(() => {
    const q = query(collection(db, "listings"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Listing));
      setListings(data.filter((l) => l.type === activeTab));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "listings");
    });
    return () => unsubscribe();
  }, [activeTab]);

  const handleAddListing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;

    try {
      await addDoc(collection(db, "listings"), {
        ...newListing,
        type: activeTab,
        authorUid: profile.uid,
        authorName: profile.name,
        createdAt: Timestamp.now(),
      });
      setIsAdding(false);
      setNewListing({ material: "", quantity: 0, price: 0, imageUrl: "" });
      toast.success("Listing created successfully!");
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, "listings");
      toast.error("Failed to create listing");
    }
  };

  const handleDeleteListing = async (listingId: string) => {
    try {
      await deleteDoc(doc(db, "listings", listingId));
      toast.success("Listing deleted successfully");
      setDeletingId(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `listings/${listingId}`);
      toast.error("Failed to delete listing");
    }
  };

  return (
    <div className="p-6 space-y-6 bg-app min-h-screen text-app">
      {/* Header */}
      <header className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">{t("marketplaceTitle")}</h1>
        <button
          onClick={() => setIsAdding(true)}
          className="w-10 h-10 bg-emerald-500 rounded-full flex items-center justify-center text-neutral-950 shadow-lg shadow-emerald-500/20"
        >
          <Plus size={24} />
        </button>
      </header>

      {/* Search & Filter */}
      <div className="flex gap-3">
        <div className="flex-1 bg-card rounded-2xl border border-app px-4 flex items-center gap-3">
          <Search size={18} className="text-neutral-500" />
          <input
            type="text"
            placeholder={t("searchItems")}
            className="bg-transparent border-none focus:ring-0 text-sm py-3 w-full text-app"
          />
        </div>
        <button className="p-3 bg-card rounded-2xl border border-app text-neutral-500">
          <Filter size={18} />
        </button>
      </div>

      {/* Listings */}
      <div className="space-y-4">
        {listings.length > 0 ? (
          listings.map((listing, idx) => (
            <motion.div
              key={listing.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className="bg-card p-5 rounded-3xl border border-app space-y-4"
            >
              <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                <div className="flex gap-4 w-full">
                  {listing.imageUrl && (
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden bg-card-hover flex-shrink-0">
                      <img
                        src={listing.imageUrl}
                        alt={listing.material}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <h3 className="text-base sm:text-lg font-bold text-app truncate">{listing.material}</h3>
                    <div className="flex items-center gap-1 text-emerald-500 text-[9px] sm:text-[10px] font-bold uppercase tracking-widest mt-1">
                      <MapPin size={10} />
                      <span>2.4 km away</span>
                    </div>
                  </div>
                </div>
                <div className="flex sm:flex-col justify-between sm:justify-start items-center sm:items-end w-full sm:w-auto pt-2 sm:pt-0">
                  <div className="flex items-center gap-3">
                    {profile?.uid === listing.authorUid && (
                      <button
                        onClick={() => setDeletingId(listing.id)}
                        className="p-2 text-rose-500 hover:bg-rose-500/10 rounded-xl transition-colors"
                        title="Delete Listing"
                      >
                        <TrashIcon size={16} />
                      </button>
                    )}
                    <p className="text-lg sm:text-xl font-light text-emerald-500">${listing.price || 0}</p>
                  </div>
                  <p className="text-[9px] sm:text-[10px] text-neutral-500 font-bold uppercase tracking-widest">{listing.quantity} kg</p>
                </div>
              </div>

              <div className="flex justify-between items-center pt-4 border-t border-app">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 bg-emerald-500/20 rounded-full flex items-center justify-center text-emerald-500 text-[10px] font-bold">
                    {listing.authorName?.charAt(0)}
                  </div>
                  <span className="text-xs text-neutral-400">{listing.authorName}</span>
                </div>
                <button className="text-xs text-emerald-500 font-bold uppercase tracking-widest flex items-center gap-1">
                  {t("details")} <ChevronRight size={12} className={cn(language === "ar" ? "rotate-180" : "")} />
                </button>
              </div>
            </motion.div>
          ))
        ) : (
          <div className="py-20 flex flex-col items-center justify-center text-neutral-600 space-y-4">
            <ShoppingBag size={48} strokeWidth={1} />
            <p className="text-sm font-medium">{t("noListings")}</p>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deletingId && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-md z-[110] flex items-center justify-center p-6"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-card w-full max-w-sm rounded-[32px] p-8 border border-app space-y-6 text-center"
            >
              <div className="w-16 h-16 bg-rose-500/10 rounded-full flex items-center justify-center text-rose-500 mx-auto">
                <TrashIcon size={32} />
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-bold">Delete Listing?</h3>
                <p className="text-sm text-neutral-500">This action cannot be undone. Are you sure you want to remove this listing?</p>
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setDeletingId(null)}
                  className="flex-1 py-4 bg-card-hover rounded-2xl font-bold text-xs uppercase tracking-widest border border-app"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleDeleteListing(deletingId)}
                  className="flex-1 py-4 bg-rose-500 text-white rounded-2xl font-bold text-xs uppercase tracking-widest shadow-lg shadow-rose-500/20"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add Listing Modal */}
      <AnimatePresence>
        {isAdding && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100] flex items-end"
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              className="w-full bg-card rounded-t-[40px] p-8 space-y-8 border-t border-app"
            >
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold">{t("newListing")}</h2>
                <button onClick={() => setIsAdding(false)} className="p-2 text-neutral-500">
                  <X size={24} />
                </button>
              </div>

              <form onSubmit={handleAddListing} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-neutral-500 uppercase tracking-widest">{t("itemPhoto")}</label>
                  <div className="flex gap-4 items-center">
                    <div className="w-24 h-24 bg-card-hover rounded-2xl border-2 border-dashed border-app flex items-center justify-center overflow-hidden relative group">
                      {newListing.imageUrl ? (
                        <>
                          <img
                            src={newListing.imageUrl}
                            alt="Preview"
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                          <button
                            type="button"
                            onClick={() => setNewListing({ ...newListing, imageUrl: "" })}
                            className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"
                          >
                            <X size={20} className="text-white" />
                          </button>
                        </>
                      ) : (
                        <ImageIcon size={24} className="text-neutral-600" />
                      )}
                    </div>
                    <label className="flex-1 cursor-pointer">
                      <div className="bg-card-hover hover:bg-neutral-700 transition-colors rounded-2xl p-4 flex flex-col items-center justify-center gap-2 border border-app">
                        <Upload size={20} className="text-emerald-500" />
                        <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-400">{t("choosePhoto")}</span>
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleImageChange}
                      />
                    </label>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-neutral-500 uppercase tracking-widest">{t("itemName")}</label>
                  <input
                    type="text"
                    required
                    value={newListing.material}
                    onChange={(e) => setNewListing({ ...newListing, material: e.target.value })}
                    placeholder="e.g. PET Bottles, Aluminum Cans, Cardboard"
                    className="w-full bg-card-hover border-none rounded-2xl py-4 px-6 text-sm focus:ring-2 focus:ring-emerald-500 text-app"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-neutral-500 uppercase tracking-widest">{t("quantityKg")}</label>
                    <input
                      type="number"
                      required
                      value={newListing.quantity}
                      onChange={(e) => setNewListing({ ...newListing, quantity: Number(e.target.value) })}
                      className="w-full bg-card-hover border-none rounded-2xl py-4 px-6 text-sm focus:ring-2 focus:ring-emerald-500 text-app"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-neutral-500 uppercase tracking-widest">{t("priceUsd")}</label>
                    <input
                      type="number"
                      required
                      value={newListing.price}
                      onChange={(e) => setNewListing({ ...newListing, price: Number(e.target.value) })}
                      className="w-full bg-card-hover border-none rounded-2xl py-4 px-6 text-sm focus:ring-2 focus:ring-emerald-500 text-app"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-4 bg-emerald-500 text-neutral-950 rounded-2xl font-bold shadow-xl shadow-emerald-500/20 active:scale-95 transition-transform"
                >
                  {t("postListing")}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
