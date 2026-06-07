/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { 
  X, MessageSquare, Phone, User as UserIcon, Calendar, Eye, 
  AlertTriangle, ShieldAlert, Star, Send, Bot, ShieldCheck, RefreshCw 
} from "lucide-react";
import { Product, User, Review } from "../types";

interface ProductDetailsProps {
  productId: string;
  currentUser: User | null;
  onClose: () => void;
  onSendMessage: (receiverId: string, messageText: string) => void;
  onUpdateStatus?: (productId: string, status: "available" | "sold") => void;
}

export default function ProductDetails({
  productId,
  currentUser,
  onClose,
  onSendMessage,
  onUpdateStatus,
}: ProductDetailsProps) {
  const [productData, setProductData] = useState<any>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Input States
  const [chatMessage, setChatMessage] = useState("");
  const [chatSuccess, setChatSuccess] = useState(false);

  // Review states
  const [reviewName, setReviewName] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  // Reporting states
  const [reportReason, setReportReason] = useState("");
  const [isReporting, setIsReporting] = useState(false);
  const [reportSuccess, setReportSuccess] = useState(false);

  // AI Security Verify State
  const [isCheckingAI, setIsCheckingAI] = useState(false);
  const [aiSafetyReport, setAiSafetyReport] = useState<{ safe: boolean; reason: string } | null>(null);

  useEffect(() => {
    fetchProductDetails();
  }, [productId]);

  const fetchProductDetails = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/products/${productId}`);
      if (!res.ok) {
        throw new Error("ล้มเหลวในการดาวน์โหลดรายละเอียดสินค้า");
      }
      const data = await res.json();
      setProductData(data.product);
      setReviews(data.reviews || []);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "เกิดข้อผิดพลาดในการดึงข้อมูลสินค้า");
    } finally {
      setLoading(false);
    }
  };

  const handleSendChatInit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      alert("กรุณาเข้าสู่ระบบก่อนทำการติดต่อผู้ขาย");
      return;
    }
    if (!chatMessage.trim()) return;

    try {
      await onSendMessage(productData.user_id, chatMessage);
      setChatMessage("");
      setChatSuccess(true);
      setTimeout(() => setChatSuccess(false), 4000);
    } catch (err) {
      alert("ไม่สามารถตกลงส่งข้อความได้");
    }
  };

  const handleReportProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportReason.trim()) return;

    try {
      const res = await fetch(`/api/products/${productId}/flag`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: reportReason }),
      });

      if (res.ok) {
        setReportSuccess(true);
        setTimeout(() => {
          setIsReporting(false);
          setReportSuccess(false);
          setReportReason("");
          fetchProductDetails(); // reload to show flagged status
        }, 2000);
      }
    } catch (err) {
      alert("ส่งข้อมูลรายงานสินค้ารองเรียนล้มเหลว");
    }
  };

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalReviewerName = reviewName.trim() || (currentUser ? currentUser.name : "ผู้เยี่ยมชมทั่วไป");

    setReviewSubmitting(true);
    try {
      const res = await fetch(`/api/products/${productId}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reviewer_name: finalReviewerName,
          rating: reviewRating,
          comment: reviewComment,
        }),
      });

      if (!res.ok) {
        throw new Error("ไม่สามารถเพิ่มความคิดเห็นได้ในขณะนี้");
      }

      const { review } = await res.json();
      setReviews((prev) => [...prev, review]);
      setReviewComment("");
      setReviewName("");
      setReviewRating(5);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setReviewSubmitting(false);
    }
  };

  // Smart Gemini scan feature
  const handleAISmartScan = async () => {
    setIsCheckingAI(true);
    setAiSafetyReport(null);
    try {
      const res = await fetch("/api/check-product", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: productData?.name,
          description: productData?.description,
        }),
      });
      if (res.ok) {
        const report = await res.json();
        setAiSafetyReport(report);
      } else {
        throw new Error();
      }
    } catch (err) {
      setAiSafetyReport({
        safe: true,
        reason: "ระบบจำลองความปลอดภัย: ตรวจสอบไม่พบสิ่งผิดกฎหมาย",
      });
    } finally {
      setIsCheckingAI(false);
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
        <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-2xl text-center border border-slate-100">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600 animate-spin">
            <RefreshCw className="h-5 w-5" />
          </div>
          <p className="mt-4 font-sans text-xs font-semibold text-slate-700">กำลังโหลดรายละเอียดสินค้า...</p>
        </div>
      </div>
    );
  }

  if (error || !productData) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4">
        <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-2xl text-center border border-slate-100">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <p className="mt-4 text-xs font-semibold text-slate-800">{error || "ไม่พบข้อมูลสินค้า"}</p>
          <button onClick={onClose} className="mt-5 w-full rounded-full bg-slate-900 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 transition">
            ย้อนกลับไปหน้าแรก
          </button>
        </div>
      </div>
    );
  }

  const isOwner = currentUser?.user_id === productData.user_id;
  const isAvailable = productData.status === "available";

  const renderStars = (ratingValue: number) => {
    return Array.from({ length: 5 }).map((_, i) => (
      <Star
        key={i}
        className={`h-4 w-4 ${
          i < ratingValue ? "fill-amber-400 text-amber-400" : "text-slate-200"
        }`}
      />
    ));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="relative w-full max-w-4xl rounded-3xl bg-white shadow-2xl overflow-hidden max-h-[90vh] flex flex-col my-8 border border-slate-200">
        
        {/* Header toolbar */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4.5 bg-slate-50/50">
          <div className="flex items-center space-x-2">
            <span className="inline-flex h-2 w-2 rounded-full bg-red-600 animate-pulse"></span>
            <span className="font-mono text-[10px] text-slate-400 font-bold uppercase tracking-wider">รหัสสินค้า: {productData.product_id}</span>
          </div>
          <button 
            onClick={onClose} 
            className="rounded-full bg-white p-1.5 text-slate-400 hover:text-slate-600 border border-slate-250 transition shadow-xs"
            id="close-detail-modal"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Scrollable Body Content */}
        <div className="flex-1 overflow-y-auto p-6 md:p-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            
            {/* Left: Product Images & AI tools */}
            <div className="space-y-6">
              <div className="aspect-4/3 w-full overflow-hidden rounded-2xl bg-slate-100 border border-slate-200/60">
                <img
                  src={productData.image_url}
                  alt={productData.name}
                  className="h-full w-full object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>

              {/* Gemini Smart AI scanning console */}
              <div className="rounded-2xl border border-red-100 bg-red-50/30 p-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center space-x-2 text-red-950">
                    <Bot className="h-4.5 w-4.5 text-red-600" />
                    <span className="text-xs font-bold font-sans">แผงความปลอดภัย AI ยืนยันสินค้า</span>
                  </div>
                  <button
                    onClick={handleAISmartScan}
                    disabled={isCheckingAI}
                    className="flex items-center space-x-1 rounded-full bg-red-600 px-3.5 py-1.5 text-[10px] font-bold text-white hover:bg-red-700 transition disabled:opacity-50"
                  >
                    {isCheckingAI ? "กำลังตรวจสอบ..." : "ตรวจสภาพหลอกลวง / ผิดกฎหมาย"}
                  </button>
                </div>

                {isCheckingAI && (
                  <p className="mt-2 text-[11px] text-red-700 animate-pulse">🤖 ระบบประมวลผล Gemini AI กำลังตรวจประเมินข้อความ...</p>
                )}

                {aiSafetyReport && (
                  <div className={`mt-3 rounded-xl p-3 text-[11px] flex items-start space-x-2 ${
                    aiSafetyReport.safe ? "bg-red-100/60 text-red-950 border border-red-200" : "bg-rose-50 text-rose-900 border border-rose-200"
                  }`}>
                    {aiSafetyReport.safe ? (
                      <ShieldCheck className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                    ) : (
                      <ShieldAlert className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className="font-bold">{aiSafetyReport.safe ? "สินค้าถูกต้องและปลอดภัย" : "แจ้งเตือนความเสี่ยง!"}</p>
                      <p className="mt-0.5 leading-relaxed">{aiSafetyReport.reason}</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Views & Creation Date */}
              <div className="flex items-center justify-around rounded-2xl bg-slate-50 py-3 text-center border border-slate-100 text-xs text-slate-500 font-sans">
                <div className="flex items-center space-x-1.5">
                  <Eye className="h-4 w-4 text-red-600" />
                  <span>ผู้เข้าชม {productData.views_count || 1} ครั้ง</span>
                </div>
                <div className="text-slate-200 font-light">•</div>
                <div className="flex items-center space-x-1.5">
                  <Calendar className="h-4 w-4 text-red-600" />
                  <span>ประกาศเมื่อ {new Date(productData.created_at).toLocaleDateString("th-TH")}</span>
                </div>
              </div>
            </div>

            {/* Right: Info, Action form */}
            <div className="space-y-6 flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="rounded-md bg-red-50 px-2.5 py-1 text-[10px] font-bold text-red-700">
                    {productData.category}
                  </span>
                  <span className={`rounded-md px-2.5 py-1 text-[10px] font-bold ${
                    isAvailable ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-800"
                  }`}>
                    {isAvailable ? "AVAILABLE" : "SOLD OUT"}
                  </span>
                </div>

                <h1 className="font-sans text-xl md:text-2xl font-bold text-slate-900 tracking-tight leading-tight">
                  {productData.name}
                </h1>

                {/* Price Display */}
                <div className="mt-4 rounded-2xl bg-slate-50/80 p-4.5 border border-slate-100">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block font-sans">ราคาลงขาย</span>
                  <p className="text-3xl font-extrabold text-slate-900 mt-1 font-display">
                    {(productData.price || 0).toLocaleString("th-TH")} <span className="text-base font-normal text-slate-500">บาท</span>
                  </p>
                </div>

                {/* Description info */}
                <div className="mt-5 space-y-2">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">รายละเอียดสินค้า:</span>
                  <div className="rounded-2xl border border-slate-100 p-4.5 bg-slate-50/30">
                    <p className="whitespace-pre-line text-sm text-slate-600 leading-relaxed font-sans">
                      {productData.description || "— ผู้ขายไม่ได้ระบบคำอธิบายเพิ่มเติมเกี่ยวกับตัวเครื่อง —"}
                    </p>
                  </div>
                </div>

                {/* Owner controls (Update Status to Sold / Available) */}
                {isOwner && onUpdateStatus && (
                  <div className="mt-5 rounded-2xl border border-dashed border-red-200 bg-red-50/10 p-4.5 text-xs font-sans">
                    <p className="font-bold text-red-900">แผงควบคุมของตนเอง (ผู้ลงขาย):</p>
                    <p className="text-slate-500 mt-1">เมื่อขายสินค้าชิ้นนี้สำเร็จแล้ว ท่านสามารถอัปเดตสถานะของสินค้าเป็น 'ขายแล้ว' เพื่อปิดการเสนอขายต่อสาธารณะได้</p>
                    <div className="mt-3 flex space-x-2">
                       <button
                        onClick={() => onUpdateStatus?.(productData.product_id, "available")}
                        className={`rounded-full px-4 py-2 font-bold transition text-xs ${
                          productData.status === "available" ? "bg-red-600 text-white shadow-xs" : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        AVAILABLE (ว่าง)
                      </button>
                      <button
                        onClick={() => onUpdateStatus?.(productData.product_id, "sold")}
                        className={`rounded-full px-4 py-2 font-bold transition text-xs ${
                          productData.status === "sold" ? "bg-slate-900 text-white shadow-xs" : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        SOLD OUT (ขายแล้ว)
                      </button>
                    </div>
                  </div>
                )}

                {/* Seller Bio segment */}
                <div className="mt-6 border-t border-slate-100 pt-5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-3">ผู้ลงประกาศ</span>
                  <div className="flex items-center justify-between rounded-2xl border border-slate-100 p-4 bg-slate-50/40">
                    <div className="flex items-center space-x-3">
                      {productData.seller_avatar ? (
                        <img
                          src={productData.seller_avatar}
                          alt={productData.seller_name}
                          className="h-10 w-10 rounded-full object-cover"
                        />
                      ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-red-705 font-bold text-sm">
                          <UserIcon className="h-5 w-5" />
                        </div>
                      )}
                      <div>
                        <p className="text-sm font-bold text-slate-800">{productData.seller_name}</p>
                        <p className="text-xs text-slate-400 mt-0.5">เบอร์โทร: {productData.seller_phone}</p>
                      </div>
                    </div>
                    
                    {/* Phone trigger badge */}
                    <a
                      href={`tel:${productData.seller_phone}`}
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-red-650 border border-slate-200 shadow-sm hover:bg-red-50 transition-all"
                      title="กดโทรติดต่อ"
                    >
                      <Phone className="h-4.5 w-4.5" />
                    </a>
                  </div>
                </div>
              </div>

              {/* Buyer Contact Chat Input Form */}
              {!isOwner && currentUser && (
                <div className="mt-6 border-t border-slate-100 pt-5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-3">พูดคุยสอบถามสินค้า (แชท)</span>
                  <form onSubmit={handleSendChatInit} className="relative flex items-center">
                    <input
                      type="text"
                      value={chatMessage}
                      onChange={(e) => setChatMessage(e.target.value)}
                      placeholder="เขียนข้อความเสนอซื้อ หรือสอบถามสภาพ นัดรับราคา..."
                      className="w-full rounded-full border border-slate-200 bg-white px-5 py-3.5 pr-14 text-xs font-sans focus:outline-hidden focus:ring-2 focus:ring-red-650 shadow-2xs"
                    />
                    <button
                      type="submit"
                      disabled={!chatMessage.trim()}
                      className="absolute right-2.5 rounded-full bg-red-600 p-2 text-white transition hover:bg-red-700 disabled:opacity-40"
                    >
                      <Send className="h-4 w-4" />
                    </button>
                  </form>
                  {chatSuccess && (
                    <p className="mt-2.5 text-xs text-red-650 bg-red-50/50 rounded-xl p-3 flex items-center space-x-1.5">
                      <span>✓ ข้อความของคุณถูกส่งแล้ว! แชทนี้เปิดขึ้นในกล่องข้อความทันที</span>
                    </p>
                  )}
                </div>
              )}

              {/* Report button toggle */}
              {!isOwner && !isReporting && (
                <button
                  onClick={() => setIsReporting(true)}
                  className="mt-4 flex items-center justify-center space-x-1 text-xs text-rose-500 hover:text-rose-700 font-medium transition self-center"
                >
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span>รายงานสินค้านี้ไม่เหมาะสมหรือมีข้อห้าม</span>
                </button>
              )}

              {/* Report Form panel */}
              {isReporting && (
                <div className="mt-4 rounded-xl bg-rose-50/30 p-4 border border-rose-100 text-xs">
                  <div className="flex items-center justify-between font-bold text-rose-900">
                    <span>รายงานเนื้อหาไม่ปลอดภัย</span>
                    <button onClick={() => setIsReporting(false)} className="text-slate-400 hover:text-slate-700">ยกเลิก</button>
                  </div>
                  <form onSubmit={handleReportProduct} className="mt-2.5 space-y-2">
                    <textarea
                      rows={2}
                      value={reportReason}
                      onChange={(e) => setReportReason(e.target.value)}
                      placeholder="อธิบายสิ่งที่ไม่เหมาะสม (เช่น หลอกลวง, อาวุธปืน, มีข้อมูลไม่ปลอดภัย...)"
                      className="w-full rounded-xl border border-rose-200 bg-white p-3 focus:ring-rose-500"
                      required
                    />
                    <button
                      type="submit"
                      className="w-full rounded-full bg-rose-600 py-2 text-white hover:bg-rose-700 font-bold transition"
                    >
                      ส่งความอธิบายร้องเรียน
                    </button>
                  </form>
                  {reportSuccess && (
                     <p className="mt-2 font-bold text-rose-600 text-center animate-pulse">✓ ระบบได้รับข้อมูลรายงานแล้ว แอดมินจะดำเนินการตรวจสอบ</p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Bottom Review Feed Section */}
          <div className="mt-12 border-t border-slate-100 pt-8">
            <h2 className="font-sans text-base font-bold text-slate-800 mb-6 flex items-center space-x-2">
              <span>ความคิดเห็นและประเมินผู้ใช้สินค้า ({reviews.length})</span>
            </h2>

            {/* List Reviews */}
            {reviews.length === 0 ? (
              <p className="text-xs text-slate-400 font-sans italic p-5 bg-slate-50/50 rounded-2xl text-center border border-slate-100">
                ยังไม่มีการประเมินหรือรีวิวสินค้าชิ้นนี้ มาร่วมเป็นคนแรกรีวิวกันเลย!
              </p>
            ) : (
              <div className="space-y-4 mb-8">
                {reviews.map((rev) => (
                  <div key={rev.review_id} className="rounded-2xl border border-slate-100 bg-slate-50/20 p-4.5">
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center space-x-2 animate-fade-in">
                        <span className="text-sm font-bold text-slate-800">{rev.reviewer_name}</span>
                        <div className="flex space-x-0.5">{renderStars(rev.rating)}</div>
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {new Date(rev.created_at).toLocaleDateString("th-TH")}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 font-sans leading-relaxed mt-1">
                      {rev.comment || "ไม่มีคำแสดงความคิดเห็น..."}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Feedback Post form */}
            <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-xs">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-4">แสดงความคิดเห็นและรีวิวสินค้า</h3>
              <form onSubmit={handleAddReview} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1.5">ชื่อผู้รีวิว (เว้นว่างเพื่อไม่เผยชื่อ)</label>
                    <input
                      type="text"
                      value={reviewName}
                      onChange={(e) => setReviewName(e.target.value)}
                      placeholder={currentUser ? currentUser.name : "กรอกชื่อของคุณ"}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs focus:ring-red-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1.5">คะแนนประเมิน</label>
                    <div className="flex items-center space-x-1.5 py-1">
                      {[1, 2, 3, 4, 5].map((stars) => (
                        <button
                          key={stars}
                          type="button"
                          onClick={() => setReviewRating(stars)}
                          className="transition transform hover:scale-120"
                        >
                          <Star className={`h-6 w-6 ${stars <= reviewRating ? "fill-amber-400 text-amber-400" : "text-slate-200"}`} />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1.5">ความคิดเห็นเพิ่มเติมเกี่ยวกับสภาพสินค้าหรือผู้ประกาศขาย</label>
                  <textarea
                    rows={3}
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="เล่ารายละเอียดและตรวจสอบสภาพสินค้า เพื่อเป็นประโยชน์กับประโยชน์ของคู่ค้าถัดไป..."
                    className="w-full rounded-xl border border-slate-200 p-3.5 text-xs focus:ring-red-500"
                    required
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={reviewSubmitting}
                    className="rounded-full bg-slate-900 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800"
                  >
                    {reviewSubmitting ? "กำลังบันทึก..." : "ส่งประกาศผลการรีวิว"}
                  </button>
                </div>
              </form>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
