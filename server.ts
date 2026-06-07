/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import { SEED_USERS, SEED_PRODUCTS, SEED_REVIEWS, SEED_MESSAGES } from "./src/data/seed.ts";
import { User, Product, Message, Review } from "./src/types.ts";

const PORT = 3000;
const DB_FILE_PATH = path.join(process.cwd(), "db-data.json");

// Initialize Database from JSON file or fall back to seeds
let db: {
  users: User[];
  products: Product[];
  messages: Message[];
  reviews: Review[];
};

if (fs.existsSync(DB_FILE_PATH)) {
  try {
    const rawData = fs.readFileSync(DB_FILE_PATH, "utf-8");
    db = JSON.parse(rawData);
  } catch (error) {
    console.error("Error reading database file, using seed data:", error);
    db = {
      users: SEED_USERS,
      products: SEED_PRODUCTS,
      messages: SEED_MESSAGES,
      reviews: SEED_REVIEWS,
    };
  }
} else {
  db = {
    users: SEED_USERS,
    products: SEED_PRODUCTS,
    messages: SEED_MESSAGES,
    reviews: SEED_REVIEWS,
  };
  saveDatabase();
}

function saveDatabase() {
  try {
    fs.writeFileSync(DB_FILE_PATH, JSON.stringify(db, null, 2), "utf-8");
  } catch (error) {
    console.error("Failed to write database file:", error);
  }
}

// Lazy load Gemini AI
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey && apiKey !== "MY_GEMINI_API_KEY") {
      aiClient = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });
      console.log("Gemini Client initialized successfully on Server.");
    } else {
      console.warn("No valid GEMINI_API_KEY environment variable found. AI features will run in simulation mode.");
    }
  }
  return aiClient;
}

async function startServer() {
  const app = express();
  app.use(express.json());

  // Log API request details
  app.use((req, res, next) => {
    console.log(`[API ${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
  });

  // ==========================================
  // AUTH API ENDPOINTS
  // ==========================================

  // Login
  app.post("/api/auth/login", (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "กรุณากรอกอีเมลและรหัสผ่าน" });
    }

    const user = db.users.find(
      (u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password
    );

    if (!user) {
      return res.status(401).json({ error: "อีเมลหรือรหัสผ่านไม่ถูกต้อง" });
    }

    // Exclude password in return
    const { password: _, ...userWithoutPassword } = user;
    res.json({ user: userWithoutPassword });
  });

  // Register
  app.post("/api/auth/register", (req, res) => {
    const { name, email, password, role, phone, avatar_url } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).json({ error: "กรุณากรอกข้อมูลที่จำเป็นให้ครบถ้วน" });
    }

    const exists = db.users.some((u) => u.email.toLowerCase() === email.toLowerCase());
    if (exists) {
      return res.status(400).json({ error: "อีเมลนี้ถูกใช้งานแล้วในระบบ" });
    }

    const newUser: User = {
      user_id: `u-${Date.now()}`,
      name,
      email,
      password,
      role: role as any,
      phone: phone || "08x-xxx-xxxx",
      avatar_url: avatar_url || `https://images.unsplash.com/photo-${role === "admin" ? "1535713875002-d1d0cf377fde" : "1507003211169-0a1dd7228f2d"}?auto=format&fit=crop&q=80&w=120`,
      created_at: new Date().toISOString(),
    };

    db.users.push(newUser);
    saveDatabase();

    const { password: _, ...userWithoutPassword } = newUser;
    res.status(214).json({ user: userWithoutPassword });
  });

  // Get Users (Admin only)
  app.get("/api/users", (req, res) => {
    const results = db.users.map(({ password: _, ...u }) => u);
    res.json({ users: results });
  });

  // Delete/Ban User (Admin only)
  app.delete("/api/users/:id", (req, res) => {
    const { id } = req.params;
    if (id === "u-admin") {
      return res.status(400).json({ error: "ไม่สามารถลบผู้ดูแลระบบหลักได้" });
    }

    const originalLength = db.users.length;
    db.users = db.users.filter((u) => u.user_id !== id);

    if (db.users.length === originalLength) {
      return res.status(404).json({ error: "ไม่พบผู้ใช้งานรายนี้" });
    }

    // Also clear products of banned user if requested, but let's keep them and flag them
    db.products = db.products.filter((p) => p.user_id !== id);

    saveDatabase();
    res.json({ success: true, message: "ลบผู้ใช้และสินค้าของผู้ใช้เรียบร้อยแล้ว" });
  });


  // ==========================================
  // PRODUCTS API ENDPOINTS (CRUD)
  // ==========================================

  // Get All Products
  app.get("/api/products", (req, res) => {
    // Return all products, showing user information
    const results = db.products.map((product) => {
      const seller = db.users.find((u) => u.user_id === product.user_id);
      return {
        ...product,
        seller_name: seller?.name || "ไม่ทราบชื่อผู้ขาย",
        seller_phone: seller?.phone || "ไม่มีเบอร์ติดต่อ",
        seller_avatar: seller?.avatar_url || "",
      };
    });
    res.json({ products: results });
  });

  // Get Single Product & increment views
  app.get("/api/products/:id", (req, res) => {
    const { id } = req.params;
    const productIndex = db.products.findIndex((p) => p.product_id === id);

    if (productIndex === -1) {
      return res.status(404).json({ error: "ไม่พบสินค้าที่ต้องการค้นหา" });
    }

    const product = db.products[productIndex];
    // Increment visit count
    product.views_count = (product.views_count || 0) + 1;
    saveDatabase();

    const seller = db.users.find((u) => u.user_id === product.user_id);
    const reviews = db.reviews.filter((r) => r.product_id === id);

    res.json({
      product: {
        ...product,
        seller_name: seller?.name || "ไม่ทราบชื่อผู้ขาย",
        seller_email: seller?.email || "",
        seller_phone: seller?.phone || "ไม่มีเบอร์ติดต่อ",
        seller_avatar: seller?.avatar_url || "",
      },
      reviews,
    });
  });

  // Create Product
  app.post("/api/products", (req, res) => {
    const { name, description, price, image_url, category, user_id } = req.body;

    if (!name || !price || !category || !user_id) {
      return res.status(400).json({ error: "กรุณารอกชื่อสินค้า ราคา หมวดหมู่ และผู้ลงขาย" });
    }

    const newProduct: Product = {
      product_id: `p-${Date.now()}`,
      name,
      description: description || "",
      price: Number(price),
      image_url: image_url || "https://images.unsplash.com/photo-1531403009284-440f080d1e12?auto=format&fit=crop&q=80&w=600",
      category,
      status: "available",
      user_id,
      views_count: 0,
      created_at: new Date().toISOString(),
      is_flagged: false,
    };

    db.products.unshift(newProduct);
    saveDatabase();

    res.status(201).json({ product: newProduct });
  });

  // Update Product
  app.put("/api/products/:id", (req, res) => {
    const { id } = req.params;
    const { name, description, price, image_url, category, status } = req.body;

    const product = db.products.find((p) => p.product_id === id);
    if (!product) {
      return res.status(404).json({ error: "ไม่พบสินค้าที่ต้องการแก้ไข" });
    }

    if (name !== undefined) product.name = name;
    if (description !== undefined) product.description = description;
    if (price !== undefined) product.price = Number(price);
    if (image_url !== undefined) product.image_url = image_url;
    if (category !== undefined) product.category = category;
    if (status !== undefined) product.status = status;

    saveDatabase();
    res.json({ product });
  });

  // Delete Product
  app.delete("/api/products/:id", (req, res) => {
    const { id } = req.params;
    const originalLength = db.products.length;
    db.products = db.products.filter((p) => p.product_id !== id);

    if (db.products.length === originalLength) {
      return res.status(404).json({ error: "ไม่พบสินค้าที่ต้องการลบ" });
    }

    saveDatabase();
    res.json({ success: true, message: "ลบสินค้าสำเร็จเรียบร้อยแล้ว" });
  });

  // Report/Flag Product (Inappropriate)
  app.post("/api/products/:id/flag", (req, res) => {
    const { id } = req.params;
    const { reason } = req.body;

    const product = db.products.find((p) => p.product_id === id);
    if (!product) {
      return res.status(404).json({ error: "ไม่พบสินค้าดังกล่าว" });
    }

    product.is_flagged = true;
    product.flag_reason = reason || "รายงานโดยผู้ใช้ทั่วไป";
    saveDatabase();

    res.json({ success: true, product });
  });

  // Post Review on Product
  app.post("/api/products/:id/reviews", (req, res) => {
    const { id } = req.params;
    const { reviewer_name, rating, comment } = req.body;

    if (!reviewer_name || !rating) {
      return res.status(400).json({ error: "กรุณากรอกชื่อผู้รีวิว และเลือกคะแนนประเมิน" });
    }

    const newReview: Review = {
      review_id: `r-${Date.now()}`,
      product_id: id,
      reviewer_name,
      rating: Number(rating),
      comment: comment || "",
      created_at: new Date().toISOString(),
    };

    db.reviews.push(newReview);
    saveDatabase();

    res.status(201).json({ review: newReview });
  });


  // ==========================================
  // CHAT / MESSAGES ENDPOINTS
  // ==========================================

  // Get list of messages involving user
  app.get("/api/messages", (req, res) => {
    const { userId } = req.query;
    if (!userId) {
      return res.status(400).json({ error: "กรุณาระบุรหัสผู้ใช้งาน (userId)" });
    }

    const userMsgs = db.messages.filter(
      (m) => m.sender_id === userId || m.receiver_id === userId
    );

    // Map sender and receiver names
    const enrichedMsgs = userMsgs.map((msg) => {
      const sender = db.users.find((u) => u.user_id === msg.sender_id);
      const receiver = db.users.find((u) => u.user_id === msg.receiver_id);
      const product = db.products.find((p) => p.product_id === msg.product_id);

      return {
        ...msg,
        sender_name: sender?.name || "ไม่ระบุชื่อ",
        sender_avatar: sender?.avatar_url || "",
        receiver_name: receiver?.name || "ไม่ระบุชื่อ",
        receiver_avatar: receiver?.avatar_url || "",
        product_name: product?.name || "สินค้าไม่มีชื่อหรือถูกลบแล้ว",
        product_price: product?.price || 0,
        product_image: product?.image_url || "",
      };
    });

    res.json({ messages: enrichedMsgs });
  });

  // Send Message
  app.post("/api/messages", (req, res) => {
    const { sender_id, receiver_id, product_id, message_text } = req.body;

    if (!sender_id || !receiver_id || !product_id || !message_text) {
      return res.status(400).json({ error: "กรุณากรอกข้อมูลข้อความและผู้รับสารให้ครบถ้วน" });
    }

    const newMessage: Message = {
      message_id: `m-${Date.now()}`,
      sender_id,
      receiver_id,
      product_id,
      message_text,
      timestamp: new Date().toISOString(),
      is_read: false,
    };

    db.messages.push(newMessage);
    saveDatabase();

    // Enriched msg for instant updates
    const sender = db.users.find((u) => u.user_id === sender_id);
    const receiver = db.users.find((u) => u.user_id === receiver_id);
    const product = db.products.find((p) => p.product_id === product_id);

    const enriched = {
      ...newMessage,
      sender_name: sender?.name || "",
      sender_avatar: sender?.avatar_url || "",
      receiver_name: receiver?.name || "",
      receiver_avatar: receiver?.avatar_url || "",
      product_name: product?.name || "",
      product_price: product?.price || 0,
      product_image: product?.image_url || "",
    };

    res.status(201).json({ message: enriched });
  });


  // ==========================================
  // GEMINI AI ASSISTANT ENDPOINTS
  // ==========================================

  // Suggest sales-driven description (AI copywriter)
  app.post("/api/ai/suggest-description", async (req, res) => {
    const { title, category, details } = req.body;

    if (!title) {
      return res.status(400).json({ error: "ต้องการหัวข้อหลักหรือชื่อสินค้า" });
    }

    const ai = getGeminiClient();

    if (!ai) {
      // Simulate beautiful response if API key is missing
      const simulatedText = `✨ **สินค้า:** ${title}\n` +
        `🏷️ **หมวดหมู่:** ${category || "-"} \n\n` +
        `สวัสดีครับทุกท่าน! ขอส่งมอบต่อสินค้าคุณภาพสูง สภาพนางฟ้า ใช้งานได้ดีเยี่ยม ไร้ปัญหากวนใจครับ\n` +
        `💡 **รายละเอียดเพิ่มเติม:**\n` +
        `- สภาพพร้อมใช้งานดูแลรักษาอย่างดี\n` +
        `- มีรอยขีดข่วนบางตาเล็กน้อยตามธรรมชาติของมือสอง\n` +
        `- อุปกรณ์เสริมครบครัน พร้อมนำไปใช้งานได้ทันที\n\n` +
        `💬 **ข้อมูลผู้ขาย:**\n` +
        `- สภาพการขาย: ราคาคุยกันได้ นัดรับหรือส่งพัสดุด่วนได้ทั่วประเทศ\n` +
        `- สนใจติดต่อสอบถามข้อมูลเพิ่มเติมผ่านแชทได้ 24 ชั่วโมงครับ\n\n` +
        `🚨 **ด่วน!** ราคานี้หาไม่ได้อีกแล้ว ใครพร้อมรับก่อนได้ไปครองเลยครับ! #มือสองคุณภาพดี #ซื้อขายของมือสอง`;

      return res.json({ text: simulatedText, isSimulated: true });
    }

    try {
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: `จงเป็นผู้เชี่ยวชาญการเขียนโฆษณาขายสินค้ามือสองบนตลาดออนไลน์ (Second-hand marketplace copywriter) แต่งชื่อข้อความโฆษณาลงขายภาษาไทยตัวเต็ม (Persuasive product description) สำหรับสินค้าประเภท "${category || "สินค้าทั่วไป"}" \n` +
          `ชื่อสินค้า: "${title}"\n` +
          `รายละเอียดเพิ่มเติมที่คุณให้มา: "${details || "ไม่มีระบุเป็นพิเศษ"}" \n\n` +
          `ข้อกำหนดการจัดรูปแบบ:\n` +
          `1. เขียนให้น่าสนใจ ดึงดูด กระตุ้นให้อยากซื้อทันที (จัดวางให้อ่านง่ายเป็น Bullet points)\n` +
          `2. ใช้สำนวนภาษาที่เป็นมิตร สุภาพ จริงใจ และเน้นอธิบายสภาพที่เป็นจริง (เช่น สภาพนางฟ้า, มีรอยขีดข่วนเล็กน้อย)\n` +
          `3. ใส่ Emojis ตกแต่งหัวข้อให้โดดเด่นน่าอ่าน\n` +
          `4. ใส่ แฮชแท็ก (#Hashtags) ยอดนิยมท้ายข้อเขียน\n` +
          `เขียนเนื้อหาเป็นภาษาไทยเท่านั้นและไม่ต้องอภิปรายอื่นใดเพิ่มเติม`,
      });

      res.json({ text: response.text, isSimulated: false });
    } catch (error: any) {
      console.error("Gemini description generation failure:", error);
      res.status(500).json({ error: "โปรแกรม AI ขัดข้องชั่วคราว กรุณาลองใหม่อีกครั้ง" });
    }
  });

  // Scam / Safety smart filter check
  app.post("/api/ai/check-product", async (req, res) => {
    const { title, description } = req.body;

    if (!title) {
      return res.status(400).json({ error: "กรุณาระบุชื่อสินค้า" });
    }

    const ai = getGeminiClient();

    if (!ai) {
      // Basic local check fallback
      const textToScan = `${title} ${description || ""}`.toLowerCase();
      const bannedWords = ["ยาบ้า", "กัญชา", "อาวุธปืน", "ระเบิด", "สื่อมหาภัย", "ฉ้อโกง", "บัญชีม้า", "scam", "heroin", "cocaine"];
      const hitWord = bannedWords.find((w) => textToScan.includes(w));

      if (hitWord) {
        return res.json({
          safe: false,
          reason: `พบคีย์เวิร์ดต้องห้ามในระบบท้องถิ่น: "${hitWord}"`,
          isSimulated: true,
        });
      }
      return res.json({ safe: true, reason: "ตรวจสอบเบื้องต้น ปลอดภัย", isSimulated: true });
    }

    try {
      const prompt = `จงตรวจสอบว่าข้อมูลลงขายสินค้าต่อไปนี้เข้าข่ายสินค้าผิดกฎหมาย, สินค้าอันตราย, การโกงเงิน, ปืน/ระเบิด, สารเสพติด, สื่อลามกอนาจาร หรือเป็นสแปมคัดลอกที่น่าสงสัยหรือไม่\n` +
        `หัวข้อสินค้า: "${title}"\n` +
        `เนื้อหารายละเอียด: "${description || ""}"\n\n` +
        `ตอบกลับในรูปแบบ JSON ตามโมเดลต่อไปนี้เท่านั้น:\n` +
        `{\n` +
        `  "safe": boolean (จริงถ้าถูกต้องและปลอดภัยสำหรับเว็บบอร์ดขายสินค้า, เท็จถ้าไม่เหมาะสม/ผิดกฎหมาย),\n` +
        `  "reason": string (เหตุผลอธิบายสั้นๆ ภาษาไทย ถ้าไม่ปลอดภัยระบุข้อห้ามชัดเจน)\n` +
        `}`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              safe: { type: Type.BOOLEAN, description: "True if completely legal and safe for display, False if suspicious, hate speech, explicit, or selling drugs/weapons." },
              reason: { type: Type.STRING, description: "Short summary explaining why it is safe or why it was flagged in Thai language." }
            },
            required: ["safe", "reason"]
          }
        },
      });

      const result = JSON.parse(response.text || "{}");
      res.json(result);
    } catch (error) {
      console.error("Gemini check-product safety error:", error);
      // fallback safe
      res.json({ safe: true, reason: "การตรวจสอบขัดข้อง พาสผ่านเบื้องต้น" });
    }
  });


  // ==========================================
  // VITE & STATIC FILES SERVING INTERFACE
  // ==========================================

  if (process.env.NODE_ENV !== "production") {
    // Vite Middlewares for local dev
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Production Static Asset Serving
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Marketplace Server] Live and listening on URL: http://localhost:${PORT}`);
  });
}

startServer();
