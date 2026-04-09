import { Timestamp } from "firebase/firestore";

export type UserRole = "user" | "admin" | "school" | "factory";

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  photoURL?: string;
  phone?: string;
  role: UserRole;
  points?: number;
  rank?: string;
}

export type ListingType = "buy" | "sell" | "trade";

export interface Listing {
  id: string;
  type: ListingType;
  material: string;
  quantity: number;
  price?: number;
  location?: {
    lat: number;
    lng: number;
    address?: string;
  };
  authorUid: string;
  authorName: string;
  imageUrl?: string;
  createdAt: Timestamp;
}

export interface MarketData {
  id: string;
  material: string;
  price: number;
  trend: "up" | "down" | "stable";
  location: string;
  timestamp: Timestamp;
}

export interface Factory {
  id: string;
  name: string;
  location: {
    lat: number;
    lng: number;
  };
  phone?: string;
  website?: string;
  address?: string;
  hours?: string;
  materials: string[];
}

export type MatchingType = "school_offer" | "factory_demand";

export interface Matching {
  id: string;
  type: MatchingType;
  material: string;
  quantity: number;
  location: {
    lat: number;
    lng: number;
    address?: string;
  };
  authorUid: string;
  createdAt: Timestamp;
}

export interface Trade {
  id: string;
  itemOffered: string;
  itemWanted: string;
  quantity: number;
  contactInfo: string;
  authorUid: string;
  authorName: string;
  createdAt: Timestamp;
}
