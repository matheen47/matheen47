/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { MessageSquare, Send, User as UserIcon, RefreshCw, ShoppingCart } from "lucide-react";
import { Message, User } from "../types";

interface ChatWindowProps {
  currentUser: User | null;
  onSendMessage: (receiverId: string, productId: string, text: string) => Promise<any>;
}

interface Conversation {
  partnerId: string;
  partnerName: string;
  partnerAvatar: string;
  productId: string;
  productName: string;
  productPrice: number;
  productImage: string;
  lastMessageText: string;
  lastTimestamp: string;
  messages: any[];
}

export default function ChatWindow({ currentUser, onSendMessage }: ChatWindowProps) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConvIndex, setActiveConvIndex] = useState<number>(-1);
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sendingMsg, setSendingMsg] = useState(false);

  const listEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchMessages();
  }, [currentUser]);

  useEffect(() => {
    scrollToBottom();
  }, [activeConvIndex, conversations]);

  const scrollToBottom = () => {
    listEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const fetchMessages = async () => {
    if (!currentUser) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/messages?userId=${currentUser.user_id}`);
      if (res.ok) {
        const data = await res.json();
        const rawMsgs = data.messages || [];
        processConversations(rawMsgs);
      }
    } catch (err) {
      console.error("Error fetching messages:", err);
    } finally {
      setLoading(false);
    }
  };

  const processConversations = (rawMsgs: any[]) => {
    // Process unique conversations grouped by unique combo (partnerId + productId)
    const convoMap: { [key: string]: Conversation } = {};

    rawMsgs.forEach((msg) => {
      const isSenderSelf = msg.sender_id === currentUser?.user_id;
      const partnerId = isSenderSelf ? msg.receiver_id : msg.sender_id;
      const partnerName = isSenderSelf ? msg.receiver_name : msg.sender_name;
      const partnerAvatar = isSenderSelf ? msg.receiver_avatar : msg.sender_avatar;

      const groupKey = `${partnerId}-${msg.product_id}`;

      if (!convoMap[groupKey]) {
        convoMap[groupKey] = {
          partnerId,
          partnerName: partnerName || "ผู้ใช้นิรนาม",
          partnerAvatar: partnerAvatar || "",
          productId: msg.product_id,
          productName: msg.product_name || "สินค้าไม่มีชื่อ",
          productPrice: msg.product_price || 0,
          productImage: msg.product_image || "",
          lastMessageText: msg.message_text,
          lastTimestamp: msg.timestamp,
          messages: [],
        };
      }

      convoMap[groupKey].messages.push(msg);

      // Verify and capture newest msg
      if (new Date(msg.timestamp) > new Date(convoMap[groupKey].lastTimestamp)) {
        convoMap[groupKey].lastMessageText = msg.message_text;
        convoMap[groupKey].lastTimestamp = msg.timestamp;
      }
    });

    // Sort messages in each convo chronologically
    Object.keys(convoMap).forEach((key) => {
      convoMap[key].messages.sort(
        (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
      );
    });

    // Convert keys to list and sort by newest message first
    const convoList = Object.values(convoMap).sort(
      (a, b) => new Date(b.lastTimestamp).getTime() - new Date(a.lastTimestamp).getTime()
    );

    setConversations(convoList);
    if (convoList.length > 0 && activeConvIndex === -1) {
      setActiveConvIndex(0);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || activeConvIndex === -1 || !currentUser) return;

    const currentConvo = conversations[activeConvIndex];
    setSendingMsg(true);

    try {
      const enrichedMsg = await onSendMessage(
        currentConvo.partnerId,
        currentConvo.productId,
        inputText.trim()
      );

      // Append locally to list to avoid full page API refresh delay
      const updatedConvos = [...conversations];
      updatedConvos[activeConvIndex].messages.push(enrichedMsg);
      updatedConvos[activeConvIndex].lastMessageText = enrichedMsg.message_text;
      updatedConvos[activeConvIndex].lastTimestamp = enrichedMsg.timestamp;

      // Bring active conversation to top if not already
      const selected = updatedConvos.splice(activeConvIndex, 1)[0];
      updatedConvos.unshift(selected);

      setConversations(updatedConvos);
      setActiveConvIndex(0);
      setInputText("");
    } catch (error) {
      alert("ไม่สามารถตกลงส่งข้อความได้ กรุณาลองอีกครั้ง");
    } finally {
      setSendingMsg(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[70vh] flex-col items-center justify-center text-center">
        <RefreshCw className="h-8 w-8 text-red-600 animate-spin" />
        <p className="mt-3 font-semibold text-gray-600 text-sm">กำลังเปิดกล่องข้อความสนทนาของคุณ...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Container Frame */}
      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white grid grid-cols-1 md:grid-cols-3 h-[75vh] shadow-sm">
        
        {/* Left pane: conversations lists */}
        <div className="border-r border-gray-100 flex flex-col bg-gray-50/50">
          <div className="p-4 border-b border-gray-100 bg-white">
            <h2 className="font-sans text-base font-bold text-gray-800 flex items-center space-x-2">
              <MessageSquare className="h-5 w-5 text-red-650" />
              <span>การสนทนาทั้งหมด ({conversations.length})</span>
            </h2>
          </div>

          <div className="flex-1 overflow-y-auto space-y-0.5 p-2" id="chats-sidebar">
            {conversations.length === 0 ? (
              <div className="p-8 text-center text-xs text-gray-400">
                <MessageSquare className="mx-auto h-8 w-8 text-gray-300 stroke-1 mb-2" />
                <p>ยังไม่มีข้อความแชทในปัจจุบัน</p>
                <p className="text-[10px] mt-1 text-gray-400 font-sans">เมื่อคุณกด "ติดต่อผู้ขาย" จะปรากฏห้องแชทที่นี่</p>
              </div>
            ) : (
              conversations.map((convo, idx) => {
                const isActive = idx === activeConvIndex;
                return (
                  <div
                    key={`${convo.partnerId}-${convo.productId}`}
                    onClick={() => setActiveConvIndex(idx)}
                    className={`flex items-start space-x-3 rounded-xl p-3 cursor-pointer transition ${
                      isActive 
                        ? "bg-red-50 border-l-4 border-red-500 shadow-xs" 
                        : "hover:bg-white border-l-4 border-transparent hover:shadow-xs"
                    }`}
                    id={`chat-convo-item-${idx}`}
                  >
                    {/* User profile pic */}
                    {convo.partnerAvatar ? (
                      <img
                        src={convo.partnerAvatar}
                        alt={convo.partnerName}
                        className="h-10 w-10 min-w-10 rounded-full object-cover ring-2 ring-red-50/10"
                      />
                    ) : (
                      <div className="flex h-10 w-10 min-w-10 items-center justify-center rounded-full bg-red-50 text-red-700">
                        <UserIcon className="h-5 w-5" />
                      </div>
                    )}

                    {/* Chat Text Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold text-gray-800 line-clamp-1">{convo.partnerName}</p>
                        <span className="text-[9px] text-gray-400 font-mono">
                          {new Date(convo.lastTimestamp).toLocaleTimeString("th-TH", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>

                      {/* Product Reference name */}
                      <p className="text-[10px] font-semibold text-red-650 line-clamp-1 mt-0.5">
                        📦 {convo.productName}
                      </p>

                      <p className="text-xs text-gray-500 line-clamp-1 mt-1 font-sans">
                        {convo.lastMessageText}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right pane: Conversations feed thread */}
        <div className="col-span-2 flex flex-col bg-white">
          {activeConvIndex !== -1 && conversations[activeConvIndex] ? (
            <>
              {/* Product Info Banner Header */}
              <div id="chat-header-banner" className="flex items-center justify-between border-b border-gray-100 bg-gray-50 px-5 py-3">
                <div className="flex items-center space-x-3">
                  <img
                    src={conversations[activeConvIndex].productImage || "https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?auto=format&fit=crop&q=80&w=60"}
                    alt={conversations[activeConvIndex].productName}
                    className="h-10 w-10 rounded-lg object-cover border border-gray-200"
                  />
                  <div>
                    <h3 className="text-sm font-semibold text-gray-800 line-clamp-1">
                      {conversations[activeConvIndex].productName}
                    </h3>
                    <p className="text-xs font-bold text-red-650 mt-0.5">
                      {conversations[activeConvIndex].productPrice.toLocaleString("th-TH")} บาท
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-2 text-xs text-gray-500 px-3 py-1 bg-white border border-gray-200 rounded-full shadow-2xs">
                  <UserIcon className="h-3.5 w-3.5 text-gray-450" />
                  <span>คุยกับ: {conversations[activeConvIndex].partnerName}</span>
                </div>
              </div>

              {/* Chat Messages Log list */}
              <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-gray-50/20" id="chat-messages-container">
                {conversations[activeConvIndex].messages.map((msg) => {
                  const isMe = msg.sender_id === currentUser?.user_id;
                  const formattedTime = new Date(msg.timestamp).toLocaleTimeString("th-TH", {
                    hour: "2-digit",
                    minute: "2-digit",
                  });

                  return (
                    <div
                      key={msg.message_id}
                      className={`flex ${isMe ? "justify-end" : "justify-start"}`}
                    >
                      <div className={`max-w-[70%] rounded-2xl px-4 py-2.5 text-xs font-sans shadow-2xs ${
                        isMe
                          ? "bg-slate-900 text-white rounded-br-none"
                          : "bg-white text-gray-800 border border-gray-100 rounded-bl-none"
                      }`}>
                        <p className="leading-relaxed whitespace-pre-line">{msg.message_text}</p>
                        <p className={`text-[8px] mt-1 text-right ${isMe ? "text-slate-300" : "text-gray-400"} font-mono`}>
                          {formattedTime}
                        </p>
                      </div>
                    </div>
                  );
                })}
                <div ref={listEndRef} />
              </div>

              {/* Chat Input form box */}
              <div className="p-4 border-t border-gray-100 bg-white">
                <form onSubmit={handleSend} className="relative flex items-center space-x-2">
                  <input
                    type="text"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    placeholder={`พิมพ์ข้อความตอบกลับ ${conversations[activeConvIndex].partnerName}...`}
                    className="flex-1 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-xs font-sans focus:outline-hidden focus:ring-2 focus:ring-red-500 focus:bg-white transition"
                    id="chat-input-text-field"
                  />
                  <button
                    type="submit"
                    disabled={sendingMsg || !inputText.trim()}
                    className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-600 text-white transition hover:bg-red-700 disabled:opacity-40"
                    id="chat-btn-send"
                  >
                    <Send className="h-4.5 w-4.5" />
                  </button>
                </form>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-gray-400">
              <MessageSquare className="h-12 w-12 text-gray-200 stroke-1 mb-3 animate-bounce" />
              <p className="font-sans text-sm font-semibold">ยินดีต้อนรับสู่กล่องข้อความ!</p>
              <p className="text-xs mt-1 text-gray-400">เลือกบทสนทนาจากรายการด้านซ้ายเพื่อเปิดรายละเอียดการแชท</p>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
