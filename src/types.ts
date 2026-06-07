/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = "user" | "seller" | "admin";
export type ProductStatus = "available" | "sold";

export interface User {
  user_id: string;
  name: string;
  email: string;
  password?: string;
  role: UserRole;
  phone?: string;
  avatar_url?: string;
  created_at: string;
}

export interface Product {
  product_id: string;
  name: string;
  description: string;
  price: number;
  image_url: string;
  category: string;
  status: ProductStatus;
  user_id: string; // Foreign Key to Users
  created_at: string;
  views_count?: number;
  is_flagged?: boolean;
  flag_reason?: string;
}

export interface Message {
  message_id: string;
  sender_id: string;
  receiver_id: string;
  product_id: string;
  message_text: string;
  timestamp: string;
  is_read?: boolean;
}

export interface Review {
  review_id: string;
  product_id: string;
  reviewer_name: string;
  rating: number; // 1 to 5
  comment: string;
  created_at: string;
}

export interface MarketStats {
  totalProducts: number;
  totalUsers: number;
  totalAvailable: number;
  totalSold: number;
}
