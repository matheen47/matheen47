/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { Eye, ShieldAlert, Tag } from "lucide-react";
import { Product } from "../types";

interface ProductCardProps {
  key?: string;
  product: Product;
  onClick: () => void;
  isAdminView?: boolean;
}

export default function ProductCard({ product, onClick, isAdminView = false }: ProductCardProps) {
  const isSold = product.status === "sold";

  // Helper to format currency elegantly in Thai Baht style
  const formatBaht = (amount: number) => {
    return amount.toLocaleString("th-TH", {
      style: "currency",
      currency: "THB",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    });
  };

  const formattedDate = new Date(product.created_at).toLocaleDateString("th-TH", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  return (
    <div
      id={`product-card-${product.product_id}`}
      onClick={onClick}
      className={`group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md cursor-pointer ${
        isSold ? "opacity-75" : ""
      } ${product.is_flagged ? "ring-2 ring-rose-500/20" : ""}`}
    >
      {/* Product Image Section */}
      <div className="relative aspect-4/3 w-full overflow-hidden bg-slate-100">
        <img
          src={product.image_url}
          alt={product.name}
          className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-102"
          referrerPolicy="no-referrer"
          id={`product-pic-${product.product_id}`}
        />

        {/* Status Badge Overlays */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1">
          <span 
            id={`product-status-tag-${product.product_id}`}
            className={`cursor-default inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
              isSold
                ? "bg-slate-900/85 text-slate-100 backdrop-blur-xs"
                : "bg-red-600 text-white shadow-xs"
            }`}
          >
            {isSold ? "SOLD OUT" : "AVAILABLE"}
          </span>

          <span className="cursor-default inline-flex items-center rounded-full bg-white/90 text-[10px] font-bold text-slate-800 backdrop-blur-xs px-2.5 py-0.5 border border-slate-100 shadow-xs">
            {product.category}
          </span>
        </div>

        {/* Views Count Overlay */}
        <div className="absolute bottom-2.5 right-2.5 flex items-center space-x-1 rounded bg-black/40 px-1.5 py-0.5 text-[10px] text-white">
          <Eye className="h-3.5 w-3.5" />
          <span>{product.views_count || 0}</span>
        </div>

        {/* Flag warning overlay */}
        {product.is_flagged && (
          <div className="absolute top-2 right-2 flex items-center space-x-1 rounded bg-rose-600 px-2 py-0.5 text-[10px] font-semibold text-white uppercase shadow-xs">
            <ShieldAlert className="h-3.5 w-3.5" />
            <span>มีรายงาน</span>
          </div>
        )}
      </div>

      {/* Product Information Section */}
      <div className="flex flex-1 flex-col p-4.5 bg-white">
        {/* Date and Views */}
        <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1.5 font-mono">
          <span>{formattedDate}</span>
          <span className="flex items-center space-x-0.5">
            <Tag className="h-3 w-3 inline text-slate-300" />
            <span>ID: {product.product_id}</span>
          </span>
        </div>

        {/* Product Title */}
        <h3 
          id={`product-title-${product.product_id}`}
          className="line-clamp-1 font-display text-sm font-bold text-slate-900 group-hover:text-red-600 transition"
        >
          {product.name}
        </h3>

        {/* Product Description Snippet */}
        <p className="mt-1 line-clamp-2 text-xs text-slate-500 leading-relaxed font-sans flex-1">
          {product.description || "ไม่มีรายละเอียดสินค้าเพิ่มเติม..."}
        </p>

        {/* Product Price */}
        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5">
          <div>
            <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">ราคาเสนอขาย</p>
            <p 
              id={`product-price-${product.product_id}`}
              className="font-display text-base font-extrabold text-slate-900"
            >
              {formatBaht(product.price)}
            </p>
          </div>

          <span className="rounded-full bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-red-600 border border-slate-100 group-hover:bg-red-600 group-hover:text-white transition-all">
            ดูรายละเอียด →
          </span>
        </div>

        {/* Flag Reason for Admin View */}
        {isAdminView && product.is_flagged && (
          <div className="mt-2 rounded-lg bg-red-50 p-2 text-xs border border-red-100">
            <p className="font-bold text-red-800">สาเหตุที่โดนร้องเรียน:</p>
            <p className="text-red-700">{product.flag_reason || "ระบุว่าไม่เหมาะสม"}</p>
          </div>
        )}
      </div>
    </div>
  );
}
