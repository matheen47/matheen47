/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { 
  ShoppingBag, Search, Tag, ArrowUpDown, ShieldAlert, CheckCircle, 
  Plus, MessageSquare, Bot, AlertCircle, Eye, Star, Sparkles, Filter, RefreshCw
} from "lucide-react";
import { User, Product, Message } from "./types";
import { CATEGORIES, SEED_USERS } from "./data/seed";
import Navbar from "./components/Navbar";
import ProductCard from "./components/ProductCard";
import ProductDetails from "./components/ProductDetails";
import ChatWindow from "./components/ChatWindow";
import SellerPanel from "./components/SellerPanel";
import AdminPanel from "./components/AdminPanel";

export default function App() {
  // Authentication & Users State
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem("marketplace_user");
    return saved ? JSON.parse(saved) : null;
  });

  // Global Products State
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [messages, setMessages] = useState<Message[]>([]);

  // Navigation Panel Views
  const [activeTab, setActiveTab] = useState<string>("explore");
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);

  // Search & Filtering Settings
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ทั้งหมด");
  const [priceSort, setPriceSort] = useState<"newest" | "price-asc" | "price-desc">("newest");
  const [maxPriceFilter, setMaxPriceFilter] = useState<number>(100000);

  // Authentication Dialog Modals
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authName, setAuthName] = useState("");
  const [authRole, setAuthRole] = useState<"user" | "seller" | "admin">("user");
  const [authPhone, setAuthPhone] = useState("");
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    fetchProducts();
    fetchUnreadMessages();

    // Set polling interval for messages syncing
    const interval = setInterval(() => {
      fetchUnreadMessages();
    }, 8000);
    return () => clearInterval(interval);
  }, [currentUser]);

  const fetchProducts = async () => {
    setLoadingProducts(true);
    try {
      const res = await fetch("/api/products");
      if (res.ok) {
        const data = await res.json();
        setProducts(data.products || []);
      }
    } catch (err) {
      console.error("Error fetching products:", err);
    } finally {
      setLoadingProducts(false);
    }
  };

  const fetchUnreadMessages = async () => {
    if (!currentUser) return;
    try {
      const res = await fetch(`/api/messages?userId=${currentUser.user_id}`);
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages || []);
      }
    } catch (err) {
      console.error("Error loading unread counts:", err);
    }
  };

  // Authentication Logic Creators
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: authEmail, password: authPassword }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "อีเมลหรือบริการขัดข้อง");
      }

      const { user } = await res.json();
      setCurrentUser(user);
      localStorage.setItem("marketplace_user", JSON.stringify(user));
      setShowAuthModal(false);
      setAuthEmail("");
      setAuthPassword("");
    } catch (err: any) {
      setAuthError(err.message || "เกิดข้อผิดพลาดในการเข้าสู่ระบบ");
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: authName,
          email: authEmail,
          password: authPassword,
          role: authRole,
          phone: authPhone,
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "ไม่สามารถสมัครสมาชิกสำเร็จ");
      }

      const { user } = await res.json();
      setCurrentUser(user);
      localStorage.setItem("marketplace_user", JSON.stringify(user));
      setShowAuthModal(false);
      setAuthName("");
      setAuthEmail("");
      setAuthPassword("");
      setAuthPhone("");
    } catch (err: any) {
      setAuthError(err.message || "การสมัครสมาชิกล้มเหลว");
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem("marketplace_user");
    setActiveTab("explore");
    setSelectedProductId(null);
  };

  // Switch Account Helpers (DEMO ACCOUNT HOTSWAP)
  const handleQuickLogin = (role: "user" | "seller" | "admin") => {
    let mockUser = SEED_USERS.find((u) => u.role === role);
    if (role === "seller") {
      mockUser = SEED_USERS.find((u) => u.email === "mana@marketplace.com");
    }
    if (mockUser) {
      setCurrentUser(mockUser);
      localStorage.setItem("marketplace_user", JSON.stringify(mockUser));
      setShowAuthModal(false);
      setSelectedProductId(null);
      setActiveTab("explore");
    }
  };

  // Product mutations orchestrator
  const handleCreateProduct = async (productPayload: any) => {
    try {
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(productPayload),
      });

      if (res.ok) {
        fetchProducts();
        alert("ลงประกาศขายสินค้ามือสองเรียบร้อยแล้ว!");
      } else {
        const err = await res.json();
        throw new Error(err.error);
      }
    } catch (err: any) {
      alert(err.message || "ล้มเหลวในการสร้างประกาศสินค้า");
    }
  };

  const handleUpdateProduct = async (productId: string, updatePayload: any) => {
    try {
      const res = await fetch(`/api/products/${productId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatePayload),
      });

      if (res.ok) {
        fetchProducts();
      } else {
        const err = await res.json();
        throw new Error(err.error);
      }
    } catch (err: any) {
      alert(err.message || "ล้มเหลวในการอัปเดตข้อมูล");
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    try {
      const res = await fetch(`/api/products/${productId}`, {
        method: "DELETE",
      });

      if (res.ok) {
        fetchProducts();
      } else {
        const err = await res.json();
        throw new Error(err.error);
      }
    } catch (err: any) {
      alert(err.message || "ไม่สามารถดำเนินการลบรายการได้");
    }
  };

  // Message flow handlers
  const handleSendMessage = async (receiverId: string, productId: string, text: string) => {
    if (!currentUser) return;
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sender_id: currentUser.user_id,
          receiver_id: receiverId,
          product_id: productId,
          message_text: text,
        }),
      });

      if (res.ok) {
        const { message } = await res.json();
        fetchUnreadMessages();
        return message;
      }
    } catch (err) {
      console.error("Failed to transmit chat:", err);
    }
  };

  const handleInitialContactSeller = async (sellerId: string, initialText: string) => {
    if (!selectedProductId || !currentUser) return;
    try {
      await handleSendMessage(sellerId, selectedProductId, initialText);
      setSelectedProductId(null);
      setActiveTab("chat");
    } catch (err) {
      console.error(err);
    }
  };

  // Filter products matching search filters
  const filteredProducts = products.filter((p) => {
    // Exclude flagged products from normal users' view
    if (p.is_flagged && (!currentUser || currentUser.role !== "admin")) {
      return false;
    }

    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      (p.description && p.description.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesCategory = selectedCategory === "ทั้งหมด" || p.category === selectedCategory;
    const matchesPrice = p.price <= maxPriceFilter;

    return matchesSearch && matchesCategory && matchesPrice;
  }).sort((a, b) => {
    if (priceSort === "price-asc") {
      return a.price - b.price;
    } else if (priceSort === "price-desc") {
      return b.price - a.price;
    } else {
      // Default: newest
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    }
  });

  const unreadMessagesCount = messages.filter((m) => m.receiver_id === currentUser?.user_id && !m.is_read).length;

  return (
    <div id="app-root-container" className="min-h-screen bg-gray-50/70 text-gray-800 font-sans leading-normal antialiased">
      {/* Visual Header Navigation */}
      <Navbar
        currentUser={currentUser}
        onLoginClick={() => {
          setAuthMode("login");
          setShowAuthModal(true);
        }}
        onLogout={handleLogout}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        unreadCount={unreadMessagesCount}
      />

      {/* Main Container Content */}
      <main id="app-main-body" className="py-4">
        {activeTab === "explore" && (
          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
            
            {/* Awesome Interactive Hero Slider Hero / Banner */}
            <div id="hero-banner" className="relative mb-10 overflow-hidden rounded-3xl bg-slate-900 px-6 py-12 text-center text-white sm:px-12 md:py-16 shadow-lg">
              <div className="absolute inset-0 opacity-40 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-red-400 via-red-850 to-slate-950"></div>
              
              <div className="relative mx-auto max-w-2xl">
                <span className="inline-flex items-center rounded-full bg-red-500/10 px-3 py-1 text-xs font-semibold text-red-400 border border-red-500/20 backdrop-blur-xs">
                  <Sparkles className="h-4 w-4 mr-1 inline" /> คิวเรทสินค้าโปรโมชั่น สภาพมือสองเกรดดีเยี่ยม
                </span>
                
                <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl text-white">
                  ซื้อขายสินค้ามือสองคุณภาพดี ครบวงจร
                </h1>
                <p className="mt-3 text-sm sm:text-base text-gray-300">
                  ค้นหากีตาร์ไฟฟ้า สมาร์ทโฟน รถมอเตอร์ไซค์ และแต่งบ้านอย่างง่ายดาย ติดต่อกับผู้ค้าโดยตรงด้วยความมั่นใจ
                </p>

                {/* Quick Swapper Demo warning banner */}
                {!currentUser && (
                  <div className="mt-6 inline-flex flex-wrap items-center justify-center gap-2 rounded-xl bg-slate-800/80 p-2 text-xs border border-slate-700 backdrop-blur-xs">
                    <span className="text-gray-400">💡 ทดสอบสิทธิ์การใช้งานทันที:</span>
                    <button
                      onClick={() => handleQuickLogin("user")}
                      className="rounded bg-blue-600 px-2.5 py-1 font-bold text-white transition hover:bg-blue-700"
                    >
                      ผู้ซื้อ (Buyer)
                    </button>
                    <button
                      onClick={() => handleQuickLogin("seller")}
                      className="rounded bg-amber-600 px-2.5 py-1 font-bold text-white transition hover:bg-amber-700"
                    >
                      ผู้ขาย (Seller)
                    </button>
                    <button
                      onClick={() => handleQuickLogin("admin")}
                      className="rounded bg-red-650 px-2.5 py-1 font-bold text-white transition hover:bg-red-750"
                    >
                      แอดมิน (Admin)
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Filtering Control Bar */}
            <div id="filter-section" className="mb-8 rounded-2xl border border-gray-150 bg-white p-5 shadow-2xs space-y-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                {/* Search Term input */}
                <div className="md:col-span-2 relative">
                  <Search className="absolute left-3 top-3 h-4.5 w-4.5 text-gray-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="พิมพ์ชื่อสินค้า คีย์เวิร์ด ตราสินค้า รุ่น เพื่อค้นหา..."
                    className="w-full rounded-xl border border-gray-200 bg-gray-50 pl-10 pr-4 py-2.5 text-xs text-gray-800 focus:outline-hidden focus:ring-2 focus:ring-red-650 focus:bg-white transition"
                    id="search-input-box"
                  />
                </div>

                {/* Sort Option Selection */}
                <div className="relative">
                  <ArrowUpDown className="absolute left-3 top-3.5 h-4 w-4 text-gray-400" />
                  <select
                    value={priceSort}
                    onChange={(e: any) => setPriceSort(e.target.value)}
                    className="w-full appearance-none rounded-xl border border-gray-200 bg-gray-50 pl-9 pr-8 py-2.5 text-xs text-gray-600 focus:outline-hidden focus:ring-2 focus:ring-red-600 font-medium cursor-pointer"
                  >
                    <option value="newest">อัพเดตใหม่ล่าสุด</option>
                    <option value="price-asc">ราคา: ต่ำไปสูง</option>
                    <option value="price-desc">ราคา: สูงไปต่ำ</option>
                  </select>
                </div>

                {/* Price Ceiling selection */}
                <div className="flex items-center space-x-2">
                  <div className="flex-1">
                    <span className="text-[10px] text-gray-400 font-bold tracking-wider block mb-1">งบประมาณสูงสุด: {maxPriceFilter.toLocaleString("th-TH")} บาท</span>
                    <input
                      type="range"
                      min="200"
                      max="100000"
                      step="500"
                      value={maxPriceFilter}
                      onChange={(e) => setMaxPriceFilter(Number(e.target.value))}
                      className="w-full accent-red-600"
                    />
                  </div>
                </div>
              </div>

              {/* Tag Categories strip */}
              <div className="flex items-center space-x-2 overflow-x-auto pb-1 mt-1 scrollbar-thin">
                <span className="text-[10px] text-gray-400 font-bold uppercase shrink-0">หมวดหมู่:</span>
                <button
                  onClick={() => setSelectedCategory("ทั้งหมด")}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold shrink-0 transition ${
                    selectedCategory === "ทั้งหมด"
                      ? "bg-red-600 text-white"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  ทั้งหมด
                </button>
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold shrink-0 transition ${
                      selectedCategory === cat
                        ? "bg-red-600 text-white"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Display products lists */}
            {loadingProducts ? (
              <div className="flex h-60 flex-col items-center justify-center text-center">
                <RefreshCw className="h-8 w-8 text-red-600 animate-spin" />
                <p className="mt-3 text-sm text-gray-500 font-medium">กำลังค้นหาประมวลผลสินค้าในระบบ...</p>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-gray-200 p-16 text-center bg-white" id="no-products-alert">
                <ShoppingBag className="mx-auto h-12 w-12 text-gray-300 stroke-1 mb-2.5" />
                <p className="font-sans text-base font-semibold text-gray-700">ไม่พบคลังสินค้าทีสอดคล้อง</p>
                <p className="text-xs text-gray-400 mt-1">กรุณาลองปรับลดช่วงราคา หรือพิมพ์คำเรียกอธิบายสินค้าในลักษณะอื่นดูอีกครั้งครับ</p>
                <button 
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedCategory("ทั้งหมด");
                    setMaxPriceFilter(100000);
                  }}
                  className="mt-5 text-xs font-bold text-red-700 bg-red-50 rounded-lg px-4 py-2 hover:bg-red-100 transition"
                >
                  ล้างตัวกรองทั้งหมด
                </button>
              </div>
            ) : (
              <div 
                id="products-display-grid"
                className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
              >
                {filteredProducts.map((p) => (
                  <ProductCard
                    key={p.product_id}
                    product={p}
                    onClick={() => setSelectedProductId(p.product_id)}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Seller Panel (Sellers Only) */}
        {activeTab === "seller" && (
          <SellerPanel
            currentUser={currentUser}
            products={products}
            onCreateProduct={handleCreateProduct}
            onUpdateProduct={handleUpdateProduct}
            onDeleteProduct={handleDeleteProduct}
          />
        )}

        {/* Tab 3: Chat Inbox Window */}
        {activeTab === "chat" && (
          <ChatWindow
            currentUser={currentUser}
            onSendMessage={handleSendMessage}
          />
        )}

        {/* Tab 4: Admin Board management (Admin Only) */}
        {activeTab === "admin" && (
          <AdminPanel
            products={products}
            onDeleteProduct={handleDeleteProduct}
            onUpdateProduct={handleUpdateProduct}
          />
        )}
      </main>

      {/* FOOTER */}
      <footer className="bg-white border-t border-gray-150 py-8 text-center text-xs text-gray-400 font-sans mt-12 pb-12 sm:pb-8">
        <p>© 2026 ระบบซื้อขายสินค้ามือสอง (Second-Hand Marketplace) • AI Co-Pilot Project</p>
        <p className="mt-1">พัฒนาด้วยความร่วมมือระหว่าง Google AI Studio @google/genai SDK • ใช้งานเป็นมิตร สะดวก ปลอดภัย</p>
      </footer>

      {/* PORTAL VIEW MODAL: Selected Product Details view drawer */}
      {selectedProductId && (
        <ProductDetails
          productId={selectedProductId}
          currentUser={currentUser}
          onClose={() => setSelectedProductId(null)}
          onSendMessage={handleInitialContactSeller}
          onUpdateStatus={handleUpdateProduct}
        />
      )}

      {/* AUTH MODAL: Login & Sign Up Flow */}
      {showAuthModal && (
        <div id="auth-portal-backdrop" className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl overflow-hidden border border-gray-100">
            {/* Header info */}
            <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4 bg-gray-50/50">
              <span className="font-sans text-sm font-bold text-gray-800">
                {authMode === "login" ? "🔑 เข้าสู่บัญชีสมาชิก" : "📝 ลงทะเบียนสมัครสมาชิกใหม่"}
              </span>
              <button onClick={() => setShowAuthModal(false)} className="text-gray-405 hover:text-gray-700 font-bold text-sm">✖</button>
            </div>

            {/* Auth card body */}
            <div className="p-6">
              
              {/* Quick swap buttons */}
              {authMode === "login" ? (
                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">อีเมลผู้ใช้งาน</label>
                    <input
                      type="email"
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      placeholder="เช่น user@marketplace.com"
                      className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs focus:ring-red-650"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">รหัสผ่านบัญชีทั่วไป</label>
                    <input
                      type="password"
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      placeholder="ป้อนรหัสรักษาความปลอดภัย"
                      className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs focus:ring-red-650"
                      required
                    />
                  </div>

                  {authError && (
                    <p className="text-xs text-red-500 bg-red-50 rounded-md p-2 flex items-center space-x-1 font-sans">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{authError}</span>
                    </p>
                  )}

                  <button
                    type="submit"
                    className="w-full rounded-lg bg-red-600 py-2.5 text-xs font-bold text-white transition hover:bg-red-700 active:scale-95"
                  >
                    เข้าสู่ระบบ
                  </button>
                </form>
              ) : (
                <form onSubmit={handleRegister} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">ชื่อ-นามสกุลของคุณ *</label>
                    <input
                      type="text"
                      value={authName}
                      onChange={(e) => setAuthName(e.target.value)}
                      placeholder="เช่น มานะ ขยันดี"
                      className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs focus:ring-red-650"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">ที่อยู่อีเมลเข้าใช้งาน *</label>
                    <input
                      type="email"
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      placeholder="เช่น email@example.com"
                      className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs focus:ring-red-650"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">เบอร์โทรศัพท์ (สำหรับผู้ขาย) *</label>
                    <input
                      type="tel"
                      value={authPhone}
                      onChange={(e) => setAuthPhone(e.target.value)}
                      placeholder="เช่น 081-234-5678"
                      className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs focus:ring-red-650"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">รหัสผ่านเข้าเว็บบอร์ด *</label>
                    <input
                      type="password"
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      placeholder="รหัสผ่านอย่างน้อย 6 หลัก"
                      className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs focus:ring-red-650"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-2">สิทธิ์การเริ่มใช้งานและเข้าบอร์ด</label>
                    <div className="grid grid-cols-2 gap-2">
                       <button
                        type="button"
                        onClick={() => setAuthRole("user")}
                        className={`rounded-lg py-2 border text-xs font-semibold transition ${
                          authRole === "user"
                            ? "bg-red-50 text-red-700 border-red-500"
                            : "bg-white text-gray-500 border-gray-200"
                        }`}
                      >
                        เป็นผู้ซื้อ (Buyer)
                      </button>
                      <button
                        type="button"
                        onClick={() => setAuthRole("seller")}
                        className={`rounded-lg py-2 border text-xs font-semibold transition ${
                          authRole === "seller"
                            ? "bg-red-50 text-red-700 border-red-500"
                            : "bg-white text-gray-500 border-gray-200"
                        }`}
                      >
                        เป็นผู้ลงประกาศขาย (Seller)
                      </button>
                    </div>
                  </div>

                  {authError && (
                    <p className="text-xs text-red-500 bg-red-50 rounded-md p-2 flex items-center space-x-1 font-sans">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{authError}</span>
                    </p>
                  )}

                  <button
                    type="submit"
                    className="w-full rounded-lg bg-red-600 py-2.5 text-xs font-bold text-white transition hover:bg-red-700 active:scale-95"
                  >
                    ยืนยันการตั้งบัญชี
                  </button>
                </form>
              )}

              {/* Toggle Login <-> Register text links */}
              <div className="mt-5 text-center text-xs">
                {authMode === "login" ? (
                  <p className="text-gray-500">
                    ยังไม่มีบัญชีสมาชิกตลาด?{" "}
                    <button onClick={() => setAuthMode("register")} className="text-red-600 font-bold hover:underline">
                      สมัครสมาชิกผู้ขาย/ผู้ซื้อด่วน
                    </button>
                  </p>
                ) : (
                  <p className="text-gray-500">
                    ฉันเป็นสมาชิกในตลาดแล้ว?{" "}
                    <button onClick={() => setAuthMode("login")} className="text-red-600 font-bold hover:underline">
                      เข้าใช้งานบัญชีเดิม
                    </button>
                  </p>
                )}
              </div>

              {/* DEMO HOTSWAP BUTTONS PANEL INSIDE LOGIN MODE AS WELL */}
              <div className="mt-6 border-t border-gray-100 pt-4 text-center">
                <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest block mb-2">บัญชีทดสอบด่วน (Demo Hotswap)</span>
                <div className="flex flex-wrap justify-center gap-1.5 font-sans">
                  <button
                    onClick={() => handleQuickLogin("user")}
                    className="rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 px-3 py-1.5 text-xs font-bold transition"
                  >
                    สมเกียรติ (Buyer)
                  </button>
                  <button
                    onClick={() => handleQuickLogin("seller")}
                    className="rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 px-3 py-1.5 text-xs font-bold transition"
                  >
                    มานะ (Seller)
                  </button>
                  <button
                    onClick={() => handleQuickLogin("admin")}
                    className="rounded-lg bg-red-50 text-red-700 hover:bg-red-100 px-3 py-1.5 text-xs font-bold transition"
                  >
                    สมศักดิ์ (Admin)
                  </button>
                </div>
              </div>

            </div>
          </div>
        </div>
      )}
    </div>
  );
}
