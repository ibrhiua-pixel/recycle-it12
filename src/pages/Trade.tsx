import React, { useState, useEffect } from "react";
import { ArrowLeftRight, Plus, X, MessageSquare, User, Package, RefreshCw, Loader2, Trash2 as TrashIcon } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { collection, query, orderBy, onSnapshot, addDoc, Timestamp, deleteDoc, doc } from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../firebase";
import { useAuth } from "../contexts/AuthContext";
import { Trade } from "../types";
import { toast } from "sonner";
import { cn } from "../lib/utils";

export default function TradePage() {
  const { profile } = useAuth();
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [newTrade, setNewTrade] = useState({
    itemOffered: "",
    itemWanted: "",
    quantity: 1,
    contactInfo: "",
  });
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    const q = query(collection(db, "trades"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Trade));
      setTrades(data);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "trades");
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleAddTrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) {
      toast.error("You must be logged in to post a trade.");
      return;
    }

    try {
      await addDoc(collection(db, "trades"), {
        ...newTrade,
        authorUid: profile.uid,
        authorName: profile.name,
        createdAt: Timestamp.now(),
      });
      setIsAdding(false);
      setNewTrade({ itemOffered: "", itemWanted: "", quantity: 1, contactInfo: "" });
      toast.success("Trade offer posted successfully!");
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, "trades");
      toast.error("Failed to post trade offer.");
    }
  };

  const handleDeleteTrade = async (tradeId: string) => {
    try {
      await deleteDoc(doc(db, "trades", tradeId));
      toast.success("Trade offer deleted successfully");
      setDeletingId(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `trades/${tradeId}`);
      toast.error("Failed to delete trade offer");
    }
  };

  return (
    <div className="p-6 space-y-8 pb-24">
      <header className="flex justify-between items-start">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-white">Trade Center</h1>
          <p className="text-neutral-500 text-sm">Peer-to-peer e-waste exchange. Trade items directly with others.</p>
        </div>
        <button
          onClick={() => setIsAdding(true)}
          className="w-12 h-12 bg-emerald-500 rounded-full flex items-center justify-center text-neutral-950 shadow-lg shadow-emerald-500/20 active:scale-95 transition-transform"
        >
          <Plus size={24} />
        </button>
      </header>

      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-4">
          <Loader2 className="text-emerald-500 animate-spin" size={40} />
          <p className="text-neutral-500 text-xs font-bold uppercase tracking-widest animate-pulse">Loading Trades...</p>
        </div>
      ) : (
        <div className="space-y-4">
          <h3 className="text-xs font-bold text-neutral-500 uppercase tracking-widest ml-2">Active Trade Offers</h3>
          {trades.length > 0 ? (
            <div className="grid grid-cols-1 gap-4">
              {trades.map((trade, idx) => (
                <motion.div
                  key={trade.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className="bg-neutral-900 p-6 rounded-[32px] border border-neutral-800 space-y-6 relative overflow-hidden group"
                >
                  <div className="flex justify-between items-start">
                    <div className="space-y-4 flex-1">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-emerald-500/10 rounded-2xl flex items-center justify-center text-emerald-500">
                          <Package size={20} />
                        </div>
                        <div>
                          <p className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest">Offering</p>
                          <p className="text-lg font-bold text-white">{trade.itemOffered}</p>
                          <p className="text-xs text-emerald-500">{trade.quantity} units</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-blue-500/10 rounded-2xl flex items-center justify-center text-blue-500">
                          <RefreshCw size={20} />
                        </div>
                        <div>
                          <p className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest">Looking For</p>
                          <p className="text-lg font-bold text-white">{trade.itemWanted}</p>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-2">
                      <div className="bg-neutral-800 px-3 py-1 rounded-full text-[10px] font-bold text-neutral-400 uppercase tracking-widest border border-white/5">
                        Active
                      </div>
                      {profile?.uid === trade.authorUid && (
                        <button
                          onClick={() => setDeletingId(trade.id)}
                          className="p-2 text-rose-500 hover:bg-rose-500/10 rounded-xl transition-colors"
                          title="Delete Trade"
                        >
                          <TrashIcon size={16} />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="pt-6 border-t border-white/5 flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 bg-neutral-800 rounded-full flex items-center justify-center text-neutral-500 border border-white/5">
                        <User size={16} />
                      </div>
                      <div className="text-left">
                        <p className="text-xs font-bold text-white">{trade.authorName}</p>
                        <p className="text-[10px] text-neutral-500">Posted {trade.createdAt.toDate().toLocaleDateString()}</p>
                      </div>
                    </div>
                    
                    <button 
                      onClick={() => {
                        toast.info(`Contact Info: ${trade.contactInfo}`, { duration: 5000 });
                      }}
                      className="bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-500 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-widest transition-colors flex items-center gap-2"
                    >
                      <MessageSquare size={14} />
                      Contact
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="py-20 flex flex-col items-center justify-center text-neutral-600 space-y-4">
              <ArrowLeftRight size={48} strokeWidth={1} />
              <p className="text-sm font-medium">No trade offers yet. Be the first!</p>
            </div>
          )}
        </div>
      )}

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
              className="bg-neutral-900 w-full max-w-sm rounded-[32px] p-8 border border-neutral-800 space-y-6 text-center"
            >
              <div className="w-16 h-16 bg-rose-500/10 rounded-full flex items-center justify-center text-rose-500 mx-auto">
                <TrashIcon size={32} />
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-bold text-white">Delete Trade Offer?</h3>
                <p className="text-sm text-neutral-500">This action cannot be undone. Are you sure you want to remove this trade offer?</p>
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setDeletingId(null)}
                  className="flex-1 py-4 bg-neutral-800 rounded-2xl font-bold text-xs uppercase tracking-widest border border-white/5 text-neutral-400"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleDeleteTrade(deletingId)}
                  className="flex-1 py-4 bg-rose-500 text-white rounded-2xl font-bold text-xs uppercase tracking-widest shadow-lg shadow-rose-500/20"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add Trade Modal */}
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
              className="w-full bg-neutral-900 rounded-t-[40px] p-8 space-y-8 border-t border-white/10 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold">Post Trade Offer</h2>
                <button onClick={() => setIsAdding(false)} className="p-2 text-neutral-500">
                  <X size={24} />
                </button>
              </div>

              <form onSubmit={handleAddTrade} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-neutral-500 uppercase tracking-widest">Item You Have</label>
                  <input
                    type="text"
                    required
                    value={newTrade.itemOffered}
                    onChange={(e) => setNewTrade({ ...newTrade, itemOffered: e.target.value })}
                    placeholder="e.g. Broken iPhone 12, Old Laptop"
                    className="w-full bg-neutral-800 border-none rounded-2xl py-4 px-6 text-sm focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-neutral-500 uppercase tracking-widest">Item You Want</label>
                  <input
                    type="text"
                    required
                    value={newTrade.itemWanted}
                    onChange={(e) => setNewTrade({ ...newTrade, itemWanted: e.target.value })}
                    placeholder="e.g. Credits, Working Tablet, Parts"
                    className="w-full bg-neutral-800 border-none rounded-2xl py-4 px-6 text-sm focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-neutral-500 uppercase tracking-widest">Quantity</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={newTrade.quantity}
                    onChange={(e) => setNewTrade({ ...newTrade, quantity: Number(e.target.value) })}
                    className="w-full bg-neutral-800 border-none rounded-2xl py-4 px-6 text-sm focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-neutral-500 uppercase tracking-widest">Contact Information</label>
                  <textarea
                    required
                    value={newTrade.contactInfo}
                    onChange={(e) => setNewTrade({ ...newTrade, contactInfo: e.target.value })}
                    placeholder="e.g. Phone number, Email, or Telegram handle"
                    rows={3}
                    className="w-full bg-neutral-800 border-none rounded-2xl py-4 px-6 text-sm focus:ring-2 focus:ring-emerald-500 resize-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-4 bg-emerald-500 text-neutral-950 rounded-2xl font-bold shadow-xl shadow-emerald-500/20 active:scale-95 transition-transform"
                >
                  Post Trade Offer
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
