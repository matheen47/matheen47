/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Plus, Edit, Trash2, Eye, Bot, Sparkles, RefreshCw, Layers, Check, X } from "lucide-react";
import { Product, User } from "../types";
import { CATEGORIES } from "../data/seed";

interface SellerPanelProps {
  currentUser: User | null;
  products: Product[];
  onCreateProduct: (productData: any) => Promise<any>;
  onUpdateProduct: (productId: string, productData: any) => Promise<any>;
  onDeleteProduct: (productId: string) => Promise<any>;
}

export default function SellerPanel({
  currentUser,
  products,
  onCreateProduct,
  onUpdateProduct,
  onDeleteProduct,
}: SellerPanelProps) {
  // Filter products owned by this seller
  const sellerProducts = products.filter((p) => p.user_id === currentUser?.user_id);

  // Form & view states
  const [isEditing, setIsEditing] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  // Form fields state
  const [name, setName] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [price, setPrice] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [description, setDescription] = useState("");

  // AI assistant states
  const [aiDetailsPrompt, setAiDetailsPrompt] = useState("");
  const [aiGenerating, setAiGenerating] = useState(false);

  // Common quick unsplash tags for popular seller image mocks
  const RECENT_MOCK_IMAGES = [
    { label: "มือถือ/แท็บเล็ต", url: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&q=80&w=600" },
    { label: "โน้ตบุ๊ก", url: "https://images.unsplash.com/photo-1496181130204-755241544e35?auto=format&fit=crop&q=80&w=600" },
    { label: "จักรยานยนต์", url: "https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&q=80&w=600" },
    { label: "กีตาร์", url: "https://images.unsplash.com/photo-1510915361894-db8b60106cb1?auto=format&fit=crop&q=80&w=600" },
    { label: "เก้าอี้ทำงาน", url: "https://images.unsplash.com/photo-1580481072645-022f9a6dbf27?auto=format&fit=crop&q=80&w=600" },
    { label: "เสื้อแจ็คเก็ต", url: "https://images.unsplash.com/photo-1576995853123-5a10305d93c0?auto=format&fit=crop&q=80&w=600" },
    { label: "ของตกแต่ง", url: "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&q=80&w=600" }
  ];

  const handleOpenAddForm = () => {
    setIsEditing(false);
    setEditingProductId(null);
    setName("");
    setCategory(CATEGORIES[0]);
    setPrice("");
    setImageUrl(RECENT_MOCK_IMAGES[0].url);
    setDescription("");
    setShowAddForm(true);
  };

  const handleOpenEditForm = (product: Product) => {
    setIsEditing(true);
    setEditingProductId(product.product_id);
    setName(product.name);
    setCategory(product.category);
    setPrice(product.price.toString());
    setImageUrl(product.image_url);
    setDescription(product.description);
    setShowAddForm(true);
  };

  const handleCloseForm = () => {
    setShowAddForm(false);
    setIsEditing(false);
    setEditingProductId(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !price || !imageUrl) {
      alert("กรุณากรอกข้อมูลที่จำเป็นให้ครบถ้วน");
      return;
    }

    const payload = {
      name,
      category,
      price: Number(price),
      image_url: imageUrl,
      description,
      user_id: currentUser?.user_id,
    };

    try {
      if (isEditing && editingProductId) {
        await onUpdateProduct(editingProductId, payload);
      } else {
        await onCreateProduct(payload);
      }
      handleCloseForm();
    } catch (err: any) {
      alert("เกิดข้อผิดพลาดในการประมวลผลสินค้า");
    }
  };

  const handleToggleStatus = async (product: Product) => {
    const nextStatus = product.status === "available" ? "sold" : "available";
    try {
      await onUpdateProduct(product.product_id, { status: nextStatus });
    } catch (err) {
      alert("ไม่สามารถสลับสถานะของสินค้าได้");
    }
  };

  // AI copywriting generator feature
  const handleAIGeneratePitch = async () => {
    if (!name) {
      alert("กรุณากรอกชื่อหัวข้อสินค้าก่อน เพื่อให้ AI ช่วยร่างประโยคได้อย่างแม่นยำ");
      return;
    }

    setAiGenerating(true);
    try {
      const res = await fetch("/api/ai/suggest-description", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: name,
          category: category,
          details: aiDetailsPrompt,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setDescription(data.text);
      } else {
        throw new Error();
      }
    } catch (err) {
      alert("เกิดข้อผิดพลาดจากระบบเขียนเนื้อหา โดย AI สื่อกลางล้มเหลว");
    } finally {
      setAiGenerating(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Top action header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-5 mb-8">
        <div>
          <h1 className="font-sans text-2xl font-bold text-slate-900 tracking-tight">จัดการประกาศสินค้าพอร์ตของฉัน</h1>
          <p className="text-sm text-slate-500 mt-1">
            ลงประกาศ แก้ไข อัปเดตสถานะการขาย และบริหารจัดเก็บสินค้าของคุณอย่างสะดวกสบายในที่เดียว
          </p>
        </div>
        {!showAddForm && (
          <button
            onClick={handleOpenAddForm}
            className="mt-4 sm:mt-0 inline-flex items-center space-x-1.5 rounded-full bg-red-600 px-5.5 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-red-700 active:scale-95"
            id="seller-add-product-btn"
          >
            <Plus className="h-4.5 w-4.5" />
            <span>ลงประกาศสินค้าใหม่</span>
          </button>
        )}
      </div>

      {/* Grid: Editor form overlay / My products items row */}
      {showAddForm ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 md:p-8 shadow-xs max-w-3xl mx-auto" id="seller-product-form">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4.5 mb-6">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 font-display">
              {isEditing ? "⚙️ แก้ไขข้อมูลการประกาศเสนอขาย" : "✨ ลงโปรโมทสินค้าใหม่"}
            </h2>
            <button onClick={handleCloseForm} className="text-slate-400 hover:text-slate-700 font-bold text-xs bg-slate-50 hover:bg-slate-100 rounded-full px-3 py-1.5 transition">ยกเลิก</button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-2">ชื่อสินค้าหลัก *</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="เช่น iPhone 12 Pro 128GB สภาพสวย"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-xs focus:ring-2 focus:ring-red-600"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-2">หมวดหมู่สินค้า *</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-3 text-xs focus:ring-2 focus:ring-red-600 bg-white"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-2">ราคาจำหน่าย (บาท) *</label>
                <input
                  type="number"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="ราคาเช่น 4500"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-xs focus:ring-2 focus:ring-red-600"
                  required
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-2">ลิ้งก์ URL รูปภาพสินค้า *</label>
                <input
                  type="url"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="ใส่ลิ้งก์ URL ของรูปภาพสภาพสินค้าที่ชัดเจน"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-xs focus:ring-2 focus:ring-red-600"
                  required
                />
                
                {/* Image presets helper */}
                <div className="mt-3">
                  <span className="text-[10px] text-slate-400 font-sans block mb-1.5">หรือคลิกเพื่อเลือกภาพตัวอย่างประกอบ:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {RECENT_MOCK_IMAGES.map((img) => (
                      <button
                        key={img.label}
                        type="button"
                        onClick={() => setImageUrl(img.url)}
                        className={`rounded-full px-3.5 py-1 text-[10px] font-bold border transition-all ${
                          imageUrl === img.url
                            ? "bg-red-650 text-white border-red-650 shadow-2xs"
                            : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        {img.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* AI Assistant for detailed copywriting */}
            <div className="rounded-2xl border border-dashed border-red-200 bg-red-50/15 p-4.5">
              <div className="flex items-center space-x-2 text-red-900 font-sans">
                <Bot className="h-4.5 w-4.5 text-red-600" />
                <span className="text-xs font-bold">เครื่องมือ AI ช่วยเขียนข้อความขายของดึงดูดใจ</span>
              </div>
              <p className="text-[10px] text-slate-400 mt-1 leading-relaxed font-sans">
                ระบุข้อมูลสภาพเครื่องคร่าวๆ ถอดสาย หรือรอยขีดข่วน แล้วให้ AI ครีเอทข้อความเป็นทางการทันที!
              </p>
              
              <div className="mt-3 flex gap-2">
                <input
                  type="text"
                  value={aiDetailsPrompt}
                  onChange={(e) => setAiDetailsPrompt(e.target.value)}
                  placeholder="เช่น ซื้อมาใช้งาน 1 ปี สภาพ 98% กล่องอยู่ครบ มีฝุ่นเกาะนิดหน่อย"
                  className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs focus:ring-red-500 h-10"
                />
                <button
                  type="button"
                  onClick={handleAIGeneratePitch}
                  disabled={aiGenerating || !name.trim()}
                  className="flex items-center space-x-1 rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700 transition disabled:opacity-40 shrink-0 h-10"
                >
                  {aiGenerating ? (
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  <span>แปลงข้อความ</span>
                </button>
              </div>
            </div>

            {/* Description Textarea */}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-2">รายละเอียดข้อความอธิบายสินค้า</label>
              <textarea
                rows={5}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="ระบุสิ่งที่ต้องการให้ผู้ซื้อทราบเพิ่มเติม เช่น อุปกรณ์ ตำหนิ ประวัติการซ่อม นัดพบ..."
                className="w-full rounded-2xl border border-slate-200 p-4 text-xs focus:ring-2 focus:ring-red-600 font-sans"
              />
            </div>

            <div className="flex items-center justify-end space-x-3 border-t border-slate-100 pt-5">
              <button
                type="button"
                onClick={handleCloseForm}
                className="rounded-full border border-slate-200 px-5 py-2.5 text-xs font-semibold text-slate-550 hover:bg-slate-50 transition"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="rounded-full bg-red-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-red-700 transition"
              >
                {isEditing ? "อัปเดตแก้ไขสินค้า" : "ลงโฆษณาขายสินค้า"}
              </button>
            </div>
          </form>
        </div>
      ) : (
        /* List user's products */
        <div className="space-y-4">
          {sellerProducts.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-200 p-12 text-center bg-white">
              <Layers className="mx-auto h-12 w-12 text-slate-300 stroke-1 mb-3" />
              <p className="font-sans text-base font-bold text-slate-800">คุณยังไม่ได้ลงจำหน่ายสินค้าใดๆ</p>
              <p className="text-xs text-slate-400 mt-1">มาร่วมลงขายสินค้าที่ไม่ใช้งานแล้ว และส่งต่อต่อเจ้าของคนใหม่กันเถอะ!</p>
              <button
                onClick={handleOpenAddForm}
                className="mt-5 inline-flex items-center space-x-1 rounded-full bg-red-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-red-700 transition"
              >
                <Plus className="h-4 w-4" />
                <span>ลงสินค้าชิ้นแรกของคุณ</span>
              </button>
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-slate-150 bg-white shadow-2xs">
              <table className="min-w-full divide-y divide-slate-100 text-left text-xs" id="seller-products-table">
                <thead className="bg-slate-50 font-bold uppercase tracking-wider text-slate-500 text-[10px]">
                  <tr>
                    <th className="px-6 py-4">รูปภาพและชื่อสินค้า</th>
                    <th className="px-6 py-4">หมวดหมู่</th>
                    <th className="px-6 py-4">ราคา เสนอ</th>
                    <th className="px-6 py-4 text-center">สถานะ</th>
                    <th className="px-6 py-4 text-center">ยอดเข้าชม</th>
                    <th className="px-6 py-4 text-right">ดำเนินการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 divide-solid">
                  {sellerProducts.map((p) => {
                    const isSold = p.status === "sold";
                    return (
                      <tr key={p.product_id} className={`hover:bg-slate-50/50 transition-all duration-150 ${isSold ? "opacity-70 bg-slate-50/10" : ""}`}>
                        <td className="px-6 py-4">
                          <div className="flex items-center space-x-3">
                            <img
                              src={p.image_url}
                              alt={p.name}
                              className="h-12 w-12 rounded-lg object-cover border border-slate-100 shadow-3xs"
                              referrerPolicy="no-referrer"
                            />
                            <div className="max-w-xs sm:max-w-md">
                              <p className="font-bold text-slate-800 line-clamp-1">{p.name}</p>
                              <p className="text-[10px] text-slate-400 mt-0.5">ID: {p.product_id} • ลงเมื่อ {new Date(p.created_at).toLocaleDateString("th-TH")}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-slate-500 font-sans">{p.category}</td>
                        <td className="px-6 py-4 font-bold text-slate-900">{p.price.toLocaleString("th-TH")} บาท</td>
                        <td className="px-6 py-4 text-center">
                          <button
                            onClick={() => handleToggleStatus(p)}
                            className={`inline-flex items-center space-x-1 rounded-full px-3 py-1 text-[10px] font-bold border transition ${
                              isSold
                                ? "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100"
                                : "bg-red-50 text-red-700 border-red-200 hover:bg-red-100"
                            }`}
                            title="คลิกเพื่อสลับสถานะ"
                          >
                            {isSold ? (
                              <>
                                <X className="h-3 w-3 inline text-amber-500" />
                                <span>ขายแล้ว</span>
                              </>
                            ) : (
                              <>
                                <Check className="h-3 w-3 inline text-red-600" />
                                <span>ว่าง (กำลังขาย)</span>
                              </>
                            )}
                          </button>
                        </td>
                        <td className="px-6 py-4 text-center font-mono font-semibold text-slate-555">
                          <span className="inline-flex items-center space-x-1">
                            <Eye className="h-3.5 w-3.5 text-slate-400" />
                            <span>{p.views_count || 0}</span>
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end space-x-1.5">
                            <button
                              onClick={() => handleOpenEditForm(p)}
                              className="rounded-full bg-slate-50 p-2 text-slate-500 hover:bg-red-50 hover:text-red-600 transition"
                              title="แก้ไขประกาศขาย"
                            >
                              <Edit className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => {
                                if (confirm(`คุณแน่ใจหรือไม่ที่จะลบประกาศสินค้า "${p.name}" ชิ้นนี้?`)) {
                                  onDeleteProduct(p.product_id);
                                }
                              }}
                              className="rounded-full bg-slate-50 p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition"
                              title="ลบประกาศขาย"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
