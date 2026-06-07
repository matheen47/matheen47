/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { 
  Users, Layers, ShieldCheck, ShieldAlert, CheckCircle, 
  Trash2, RefreshCw, AlertOctagon 
} from "lucide-react";
import { Product, User } from "../types";

interface AdminPanelProps {
  products: Product[];
  onDeleteProduct: (productId: string) => Promise<any>;
  onUpdateProduct: (productId: string, data: any) => Promise<any>;
}

export default function AdminPanel({
  products,
  onDeleteProduct,
  onUpdateProduct,
}: AdminPanelProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [adminTab, setAdminTab] = useState<"flagged" | "users">("flagged");

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/users");
      if (res.ok) {
        const data = await res.json();
        setUsers(data.users || []);
      }
    } catch (err) {
      console.error("Error fetching users:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleDismissFlag = async (product: Product) => {
    try {
      await onUpdateProduct(product.product_id, { is_flagged: false, flag_reason: "" });
      alert("ปลดล็อกรายงาน และยกเว้นข้อกล่าวหาสำหรับสินค้าชิ้นนี้เรียบร้อยแล้ว");
    } catch (err) {
      alert("เกิดข้อผิดพลาดในการปลดบล็อค");
    }
  };

  const handleDeleteSpamProduct = async (productId: string) => {
    if (confirm("ยืนยันการลบประกาศสินค้าของผู้อื่นชิ้นนี้ออกจากระบบอย่างถาวร?")) {
      try {
        await onDeleteProduct(productId);
        alert("ลบสินค้าไม่เหมาะสมออกจากฐานข้อมูลเสร็จสมบูรณ์");
      } catch (err) {
        alert("การลบสินค้าล้มเหลว");
      }
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (confirm("คุณแน่ใจหรือไม่ที่จะทำการระงับสิทธิ์การใช้งาน และลบข้อมูลผู้ใช้นี้รวมถึงสินค้าของเขาออกจากระบบ?")) {
      try {
        const res = await fetch(`/api/users/${userId}`, { method: "DELETE" });
        if (res.ok) {
          alert("ระงับบัญชีผู้ใช้เรียนร้อยแล้ว");
          fetchUsers();
        }
      } catch (err) {
        alert("การระงับบัญชีผู้ใช้ล้มเหลว");
      }
    }
  };

  const flaggedProducts = products.filter((p) => p.is_flagged);
  const totalUsers = users.length;
  const totalProducts = products.length;
  const totalAvailable = products.filter((p) => p.status === "available").length;
  const totalFlaggedCount = flaggedProducts.length;

  if (loading) {
    return (
      <div className="flex h-[70vh] flex-col items-center justify-center text-center">
        <RefreshCw className="h-8 w-8 text-red-600 animate-spin" />
        <p className="mt-4 font-sans font-bold text-slate-700 text-xs">กำลังเปิดหน้าต่างควบคุมในสิทธิ์แอดมิน...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Admin stats widgets */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <div className="rounded-3xl border border-slate-100 bg-white p-5 shadow-2xs">
          <span className="text-[10px] uppercase text-slate-400 font-bold tracking-wider">สมาชิกทั้งหมด</span>
          <div className="mt-2.5 flex items-center justify-between">
            <p className="text-2xl font-bold text-slate-800 font-display">{totalUsers}</p>
            <div className="rounded-full bg-red-50/70 p-2.5 text-red-600">
              <Users className="h-4.5 w-4.5" />
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-slate-100 bg-white p-5 shadow-2xs">
          <span className="text-[10px] uppercase text-slate-400 font-bold tracking-wider">สินค้าทั้งหมด</span>
          <div className="mt-2.5 flex items-center justify-between">
            <p className="text-2xl font-bold text-slate-800 font-display">{totalProducts}</p>
            <div className="rounded-full bg-slate-50 p-2.5 text-slate-600">
              <Layers className="h-4.5 w-4.5" />
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-slate-100 bg-white p-5 shadow-2xs">
          <span className="text-[10px] uppercase text-slate-400 font-bold tracking-wider">กำลังเสนอขาย</span>
          <div className="mt-2.5 flex items-center justify-between">
            <p className="text-2xl font-bold text-slate-800 font-display">{totalAvailable}</p>
            <div className="rounded-full bg-red-50/50 p-2.5 text-red-600">
              <CheckCircle className="h-4.5 w-4.5" />
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-slate-100 bg-white p-5 shadow-2xs">
          <span className="text-[10px] uppercase text-rose-400 font-bold tracking-wider">รายการที่ถูกรายงาน</span>
          <div className="mt-2.5 flex items-center justify-between">
            <p className="text-2xl font-bold text-rose-600 font-display">{totalFlaggedCount}</p>
            <div className={`rounded-full p-2.5 ${totalFlaggedCount > 0 ? "bg-rose-100 text-rose-600 animate-pulse" : "bg-rose-50 text-rose-400"}`}>
              <ShieldAlert className="h-4.5 w-4.5" />
            </div>
          </div>
        </div>
      </div>

      {/* Main Admin Panels Structure */}
      <div className="overflow-hidden rounded-3xl border border-slate-150 bg-white shadow-2xs">
        {/* Toggle Admin Tabs */}
        <div className="flex border-b border-slate-100 bg-slate-50/50">
          <button
            onClick={() => setAdminTab("flagged")}
            className={`flex items-center space-x-1.5 px-6 py-4.5 text-xs font-bold transition-all border-b-2 ${
              adminTab === "flagged"
                ? "border-red-600 text-red-700 bg-white"
                : "border-transparent text-slate-500 hover:text-slate-900"
            }`}
            id="admin-tab-reports"
          >
            <AlertOctagon className="h-4 w-4 text-red-550" />
            <span>ตรวจสอบสินค้าไม่เหมาะสม ({flaggedProducts.length})</span>
          </button>

          <button
            onClick={() => setAdminTab("users")}
            className={`flex items-center space-x-1.5 px-6 py-4.5 text-xs font-bold transition-all border-b-2 ${
              adminTab === "users"
                ? "border-red-650 text-red-750 bg-white"
                : "border-transparent text-slate-500 hover:text-slate-900"
            }`}
            id="admin-tab-users"
          >
            <Users className="h-4 w-4 text-red-600" />
            <span>จัดการข้อมูลผู้ใช้งานทั้งหมด ({users.length})</span>
          </button>
        </div>

        {/* Tab contents */}
        <div className="p-6">
          {adminTab === "flagged" ? (
            /* Tab 1: Reported Products */
            <div>
              <div className="mb-5">
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider font-display">รายการแจ้งปัญหาจากผู้ใช้</h3>
                <p className="text-xs text-slate-450 mt-1">นี่คือสินค้าที่ได้รับการร้องเรียนจากระบบ สามารถตรวจสอบเนื้อหา และลบหรือเก็บเป็นปกติได้</p>
              </div>

              {flaggedProducts.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 p-12 text-center text-slate-400">
                  <ShieldCheck className="mx-auto h-12 w-12 text-red-500 stroke-1 mb-2.5 animate-pulse" />
                  <p className="font-bold text-slate-800 font-sans">ตลาดนัดเรียบร้อยดี!</p>
                  <p className="text-xs text-slate-400 mt-1">ไม่มีข้อมูลร้องเรียนหรือรายงานสินค้าไม่เหมาะสมในขณะนี้</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6" id="admin-flagged-list">
                  {flaggedProducts.map((p) => (
                    <div
                      key={p.product_id}
                      className="rounded-3xl border border-rose-100 p-5 bg-rose-50/5 flex flex-col justify-between shadow-3xs"
                      id={`flagged-product-${p.product_id}`}
                    >
                      <div className="flex space-x-3.5">
                        <img
                          src={p.image_url}
                          alt={p.name}
                          className="h-20 w-20 rounded-xl object-cover border border-rose-100 shadow-3xs"
                          referrerPolicy="no-referrer"
                        />
                        <div className="flex-1">
                          <span className="rounded-full bg-rose-50 text-rose-700 font-bold text-[8px] px-2.5 py-1 uppercase tracking-wider border border-rose-100">
                            {p.category}
                          </span>
                          <h4 className="font-bold text-slate-900 text-sm line-clamp-1 mt-2.5">{p.name}</h4>
                          <p className="text-xs text-slate-500 mt-1 font-mono">ราคา: {p.price.toLocaleString("th-TH")} บาท</p>
                          <div className="mt-3.5 rounded-2xl bg-rose-50/50 p-3 border border-rose-100/60">
                            <p className="text-[10px] font-bold text-rose-800 uppercase tracking-wide block mb-0.5">⚠️ เหตุผลแจ้งร้องเรียน:</p>
                            <p className="text-xs text-rose-900 font-sans">{p.flag_reason || "แจ้งข้อมูลไม่เหมาะสม"}</p>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-end space-x-2 border-t border-slate-100 pt-3.5 mt-4">
                        <button
                          onClick={() => handleDismissFlag(p)}
                          className="rounded-full border border-slate-200 px-4 py-2 text-xs font-bold text-slate-650 hover:bg-slate-50 bg-white flex items-center space-x-1.5 transition shadow-3xs"
                        >
                          <ShieldCheck className="h-4 w-4 text-red-650" />
                          <span>ยกเว้นคำกล่าวหา</span>
                        </button>
                        <button
                          onClick={() => handleDeleteSpamProduct(p.product_id)}
                          className="rounded-full bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 flex items-center space-x-1.5 transition shadow-2xs"
                        >
                          <Trash2 className="h-4 w-4" />
                          <span>ลบเนื้อหานี้</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            /* Tab 2: Manage Users catalog */
            <div>
              <div className="mb-5">
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider font-display">บัญชีผู้ใช้ในระบบทั้งหมด</h3>
                <p className="text-xs text-slate-450 mt-1">รายชื่อสมาชิกที่ขึ้นทะเบียนร่วมใช้งาน สามารถระงับบัญชีสแปมหรือบัญชีที่กระทำผิดข้อจำกัดได้</p>
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-150 bg-white shadow-3xs">
                <table className="min-w-full divide-y divide-slate-150" id="admin-users-table">
                  <thead className="bg-slate-50 font-bold uppercase tracking-wider text-slate-500 text-[10px] text-left">
                    <tr>
                      <th className="px-6 py-4">ผู้ใช้งาน</th>
                      <th className="px-6 py-4">อีเมลติดต่อ</th>
                      <th className="px-6 py-4">เบอร์โทรศัพท์</th>
                      <th className="px-6 py-4 text-center">ระดับสิทธิ์ (Role)</th>
                      <th className="px-6 py-4 text-center">ลงทะเบียนเมื่อ</th>
                      <th className="px-6 py-4 text-right">สิทธิ์ระงับ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-sans">
                    {users.map((u) => {
                      const isAdmin = u.role === "admin";
                      const isSeller = u.role === "seller";
                      return (
                        <tr key={u.user_id} className="hover:bg-slate-50/50 transition duration-150">
                          <td className="px-6 py-4">
                            <div className="flex items-center space-x-3">
                              <img
                                src={u.avatar_url || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=60"}
                                alt={u.name}
                                className="h-9 w-9 rounded-full object-cover border border-slate-100 shadow-3xs"
                              />
                              <div>
                                <p className="font-bold text-slate-800">{u.name}</p>
                                <p className="text-[10px] text-slate-400">ID: {u.user_id}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-slate-600 font-sans">{u.email}</td>
                          <td className="px-6 py-4 text-slate-600 font-mono">{u.phone || "—"}</td>
                          <td className="px-6 py-4 text-center">
                            <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider border ${
                              isAdmin
                                ? "bg-rose-50 text-rose-700 border-rose-100"
                                : isSeller
                                ? "bg-amber-50 text-amber-700 border-amber-100"
                                : "bg-red-50 text-red-700 border-red-100"
                            }`}>
                              {isAdmin ? "แอดมิน" : isSeller ? "ผู้ขาย" : "ผู้ซื้อ"}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-center text-slate-450 text-[10px] font-mono">
                            {new Date(u.created_at).toLocaleDateString("th-TH")}
                          </td>
                          <td className="px-6 py-4 text-right">
                            {isAdmin ? (
                              <span className="text-[10px] text-slate-400 font-bold italic">ผู้ครองสิทธิ์แอดมิน</span>
                            ) : (
                              <button
                                onClick={() => handleDeleteUser(u.user_id)}
                                className="rounded-full bg-slate-50 p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition"
                                title="ระงับการใช้งานบัญชี"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
