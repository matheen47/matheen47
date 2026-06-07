/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { ShoppingBag, MessageSquare, PlusCircle, ShieldAlert, LogIn, LogOut, User as UserIcon } from "lucide-react";
import { User } from "../types";

interface NavbarProps {
  currentUser: User | null;
  onLoginClick: () => void;
  onLogout: () => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  unreadCount: number;
}

export default function Navbar({
  currentUser,
  onLoginClick,
  onLogout,
  activeTab,
  setActiveTab,
  unreadCount,
}: NavbarProps) {
  return (
    <header id="app-navbar" className="sticky top-0 z-40 w-full border-b border-slate-200 bg-white shadow-xs">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo / Brand name */}
        <div 
          onClick={() => setActiveTab("explore")} 
          className="flex cursor-pointer items-center space-x-2.5 transition hover:opacity-90"
          id="nav-logo"
        >
          <div className="w-8 h-8 bg-red-600 rounded-lg flex items-center justify-center shadow-xs">
            <span className="text-white font-bold text-sm tracking-tight">R</span>
          </div>
          <span className="font-sans text-xl font-bold tracking-tight text-slate-900">
            ReMarket <span className="text-xs font-normal text-slate-400 ml-1">ซื้อขายมือสอง</span>
          </span>
        </div>

        {/* Desktop Navigation Links */}
        <nav id="nav-menu" className="hidden md:ml-6 md:flex md:space-x-1">
          <button
            id="tab-btn-explore"
            onClick={() => setActiveTab("explore")}
            className={`flex items-center space-x-1.5 rounded-full px-4 py-2 text-sm font-medium transition ${
              activeTab === "explore"
                ? "bg-red-50 text-red-600"
                : "text-slate-500 hover:text-slate-900"
            }`}
          >
            <ShoppingBag className="h-4 w-4" />
            <span>เลือกซื้อสินค้า</span>
          </button>

          {/* Seller Tab (for Sellers or Admins) */}
          {currentUser && (currentUser.role === "seller" || currentUser.role === "admin") && (
            <button
              id="tab-btn-seller"
              onClick={() => setActiveTab("seller")}
              className={`flex items-center space-x-1.5 rounded-full px-4 py-2 text-sm font-medium transition ${
                activeTab === "seller"
                  ? "bg-red-50 text-red-600"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <PlusCircle className="h-4 w-4" />
              <span>จัดการสินค้าของฉัน</span>
            </button>
          )}

          {/* Chat/Messages Tab (for any Authenticated user) */}
          {currentUser && (
            <button
              id="tab-btn-chat"
              onClick={() => setActiveTab("chat")}
              className={`relative flex items-center space-x-1.5 rounded-full px-4 py-2 text-sm font-medium transition ${
                activeTab === "chat"
                  ? "bg-red-50 text-red-600"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <MessageSquare className="h-4 w-4" />
              <span>กล่องข้อความแชท</span>
              {unreadCount > 0 && (
                <span id="chat-unread-badge" className="absolute -top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold text-white shadow-xs">
                  {unreadCount}
                </span>
              )}
            </button>
          )}

          {/* Admin Tab (Admin Only) */}
          {currentUser && currentUser.role === "admin" && (
            <button
              id="tab-btn-admin"
              onClick={() => setActiveTab("admin")}
              className={`flex items-center space-x-1.5 rounded-full px-4 py-2 text-sm font-medium transition ${
                activeTab === "admin"
                  ? "bg-rose-50 text-rose-600"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <ShieldAlert className="h-4 w-4" />
              <span>แผงควบคุมแอดมิน</span>
            </button>
          )}
        </nav>

        {/* User Account Section */}
        <div id="nav-user-profile" className="flex items-center space-x-3">
          {currentUser ? (
            <div className="flex items-center space-x-3">
              <div className="hidden text-right sm:block">
                <p className="text-xs font-semibold text-slate-800 leading-tight">{currentUser.name}</p>
                <span className={`inline-flex items-center rounded px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wide mt-1 ${
                  currentUser.role === "admin"
                    ? "bg-rose-50 text-rose-600 font-bold"
                    : currentUser.role === "seller"
                    ? "bg-amber-50 text-amber-700 font-bold"
                    : "bg-red-50 text-red-700 font-bold"
                }`}>
                  {currentUser.role === "admin" ? "แอดมิน" : currentUser.role === "seller" ? "ผู้ขาย" : "ผู้ซื้อ"}
                </span>
              </div>
              <img
                src={currentUser.avatar_url}
                alt={currentUser.name}
                className="h-9 w-9 rounded-full object-cover ring-2 ring-red-500/20"
                id="user-avatar-img"
              />
              <button
                id="btn-logout"
                onClick={onLogout}
                className="flex items-center space-x-1 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-slate-55 hover:text-slate-700"
                title="ออกจากระบบ"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">ออก</span>
              </button>
            </div>
          ) : (
            <button
              id="btn-login-trigger"
              onClick={onLoginClick}
              className="flex items-center space-x-1.5 rounded-full bg-red-600 px-5 py-2 text-sm font-semibold text-white transition shadow-sm hover:bg-red-700 active:scale-95"
            >
              <LogIn className="h-4 w-4" />
              <span>เข้าสู่ระบบ / สมัครสมาชิก</span>
            </button>
          )}
        </div>
      </div>

      {/* For Mobile Screens: Secondary Navbar Bar */}
      {currentUser && (
        <div id="mobile-nav" className="flex border-t border-slate-100 md:hidden justify-around bg-slate-50/80 py-1 text-xs">
          <button
            onClick={() => setActiveTab("explore")}
            className={`flex flex-col items-center py-1.5 w-1/4 ${activeTab === "explore" ? "text-red-600 font-semibold" : "text-slate-500"}`}
          >
            <ShoppingBag className="h-5 w-5 mb-0.5" />
            ซื้อสินค้า
          </button>

          {(currentUser.role === "seller" || currentUser.role === "admin") && (
            <button
              onClick={() => setActiveTab("seller")}
              className={`flex flex-col items-center py-1.5 w-1/4 ${activeTab === "seller" ? "text-red-600 font-bold" : "text-slate-500"}`}
            >
              <PlusCircle className="h-5 w-5 mb-0.5" />
              จัดการสินค้า
            </button>
          )}

          <button
            onClick={() => setActiveTab("chat")}
            className={`relative flex flex-col items-center py-1.5 w-1/4 ${activeTab === "chat" ? "text-red-600 font-bold" : "text-slate-500"}`}
          >
            <MessageSquare className="h-5 w-5 mb-0.5" />
            แชท
            {unreadCount > 0 && (
              <span className="absolute top-1 right-5 h-2 w-2 rounded-full bg-red-600" />
            )}
          </button>

          {currentUser.role === "admin" && (
            <button
              onClick={() => setActiveTab("admin")}
              className={`flex flex-col items-center py-1.5 w-1/4 ${activeTab === "admin" ? "text-rose-600 font-semibold" : "text-slate-500"}`}
            >
              <ShieldAlert className="h-5 w-5 mb-0.5" />
              แอดมิน
            </button>
          )}
        </div>
      )}
    </header>
  );
}
