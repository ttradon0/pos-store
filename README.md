# ระบบขายหน้าร้าน (POS) ร้านของชำ

เว็บ POS สำหรับร้านขายของชำของครอบครัว ใช้บนคอม/โน้ตบุ๊กเครื่องเดียว

- **ขายสินค้า** — ค้นหา/เลือกสินค้าจากการ์ด ใส่ตะกร้า แล้วกดบันทึกการขาย
- **Dashboard** — ยอดขาย จำนวนบิล ยอดเฉลี่ย กำไร กราฟรายวัน/ตามหมวด สินค้าขายดี และยกเลิกบิล
- **จัดการสินค้า / หมวด** — เพิ่ม แก้ไข เปิด/ปิดการขาย อัปโหลดรูปสินค้า

เทคโนโลยี: Next.js 16 (App Router, Server Actions) · Supabase (Postgres + Storage) · Drizzle ORM · Zod · shadcn/ui · Tailwind 4 · Recharts

---

## สิ่งที่ต้องมี

- Node.js 20 ขึ้นไป
- โปรเจกต์ [Supabase](https://supabase.com) (แพ็กเกจฟรีก็พอ)

## 1. ติดตั้ง

```bash
git clone https://github.com/ttradon0/pos-store.git
cd pos-store
npm install
```

## 2. ตั้งค่า env

คัดลอก `.env.example` เป็น `.env.local` แล้วใส่ค่าตามตาราง (ไฟล์ `.env.local` ถูก gitignore ไว้แล้ว **ห้าม commit**)

```bash
cp .env.example .env.local
```

| ตัวแปร | เอามาจากไหน |
| --- | --- |
| `DATABASE_URL` | Supabase → ปุ่ม **Connect** → **Transaction pooler** (พอร์ต `6543`) แทน `[YOUR-PASSWORD]` ด้วยรหัสผ่าน DB (ถ้าลืม: Project Settings → Database → Reset database password) |
| `NEXT_PUBLIC_SUPABASE_URL` | Project Settings → API เช่น `https://xxxx.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | Project Settings → API Keys → **secret** key (หรือ `service_role` แบบ legacy) — ใช้ฝั่ง server เท่านั้น |
| `APP_PASSWORD_HASH` | สร้างด้วย `npm run hash-password` (ดูข้อ 3) |
| `SESSION_SECRET` | สตริงสุ่มยาว ≥ 32 ตัวอักษร (ดูคำสั่งด้านล่าง) |

สร้าง `SESSION_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

## 3. สร้างรหัสผ่านเข้าระบบ

ทั้งครอบครัวใช้รหัสผ่านเดียวกัน ระบบเก็บไว้เป็น hash (scrypt) ใน env ไม่เก็บรหัสจริง

```bash
npm run hash-password
```

พิมพ์รหัสผ่าน 2 ครั้ง (ตัวหนังสือจะไม่แสดงบนจอ อย่างน้อย 8 ตัวอักษร) แล้วคัดลอกบรรทัด `APP_PASSWORD_HASH=...` ไปใส่ใน `.env.local`

> **เปลี่ยนรหัสผ่าน:** รันคำสั่งเดิม ใส่ hash ใหม่ แล้วรีสตาร์ต/redeploy ทุกเครื่องที่ login อยู่จะถูก logout อัตโนมัติ

ความปลอดภัยของการ login:
- session cookie แบบ `httpOnly`, `sameSite=lax`, `secure` (บน production) อายุ 30 วัน
- ใส่รหัสผิดได้ 5 ครั้งต่อ 15 นาทีต่อ IP เกินแล้วต้องรอ

## 4. สร้างตารางในฐานข้อมูล (migrate)

```bash
npm run db:migrate
```

จะสร้างตาราง `categories`, `products`, `sales`, `sale_items`, `login_attempts` (เปิด RLS ทุกตาราง) และ bucket `product-images` สำหรับรูปสินค้า

ถ้าแก้ `lib/db/schema.ts` ภายหลัง ให้สร้างไฟล์ migration ใหม่ก่อน แล้วค่อย migrate:

```bash
npm run db:generate
npm run db:migrate
```

## 5. ใส่ข้อมูลตัวอย่าง (seed)

```bash
npm run db:seed
```

เพิ่ม 5 หมวด (เครื่องดื่ม, ขนม, ของใช้, เครื่องปรุง, อาหารแห้ง) และสินค้าตัวอย่าง 22 รายการ — ถ้ามีหมวดอยู่แล้วจะข้ามให้อัตโนมัติ

## 6. รันตอนพัฒนา

```bash
npm run dev
```

เปิด <http://localhost:3000> แล้ว login ด้วยรหัสผ่านจากข้อ 3

คำสั่งอื่น:

| คำสั่ง | ใช้ทำอะไร |
| --- | --- |
| `npm run lint` | ตรวจโค้ด |
| `npm run build` | build สำหรับ production |
| `npm start` | รัน production build บนเครื่อง |

## 7. Deploy ขึ้น Vercel

1. push โค้ดขึ้น GitHub แล้วไปที่ [vercel.com/new](https://vercel.com/new) → Import repo นี้ (Vercel ตรวจเจอ Next.js เอง ไม่ต้องตั้งค่า build)
2. ใน **Settings → Environment Variables** ใส่ทั้ง 5 ตัวแปรเหมือน `.env.local` (เลือก Production และ Preview)
3. แนะนำ: **Settings → Functions → Function Region** เลือก Singapore (`sin1`) ให้ใกล้ฐานข้อมูล Supabase (ap-southeast-1) จะเร็วขึ้น
4. กด **Deploy**

หมายเหตุ:
- migration และ seed **รันจากเครื่องตัวเอง** (ข้อ 4–5) ไม่ได้รันตอน deploy
- `DATABASE_URL` ต้องเป็น **Transaction pooler** (พอร์ต 6543) เพราะ Vercel เป็น serverless

---

## โครงสร้างโค้ด

```
app/
  login/                 หน้าเข้าสู่ระบบ
  (app)/layout.tsx       layout หลัก + sidebar
  (app)/sell/            หน้าขาย (การ์ดสินค้า + ตะกร้า)
  (app)/dashboard/       Dashboard
  (app)/products/        จัดการสินค้า
  (app)/categories/      จัดการหมวด
components/              component ที่ใช้ร่วมกัน (ui/ = shadcn)
lib/
  db/schema.ts           Drizzle schema
  db/index.ts            การเชื่อมต่อฐานข้อมูล
  actions/               Server Actions (auth, sales, products, categories)
  queries/               query ฝั่ง server (catalog, dashboard)
  auth.ts                session cookie
  money.ts               แปลงบาท ↔ สตางค์ และแสดงผล ฿1,234.00
  date-range.ts          ช่วงเวลาตามเวลาไทย (Asia/Bangkok)
  storage.ts             อัปโหลดรูปไป Supabase Storage
proxy.ts                 กันทุกหน้าที่ยังไม่ login (ยกเว้น /login)
drizzle/                 ไฟล์ migration
scripts/                 seed.ts, hash-password.ts
```

## หลักการสำคัญในโค้ด

- **เงินเก็บเป็นสตางค์ (integer) ทั้งหมด** ไม่ใช้ float — ผู้ใช้กรอกเป็นบาท ระบบแปลงเป็นสตางค์ตอนบันทึก
- **ราคาไม่เชื่อจาก client** — ตอนบันทึกการขาย server ดึงราคา/ราคาทุนจากฐานข้อมูลใหม่ แล้วบันทึกบิล + รายการใน transaction เดียว และเก็บชื่อ/ราคา/ราคาทุนณ ตอนขายไว้ในบิล
- **ทุก Server Action** ตรวจ session ก่อน และ validate ข้อมูลด้วย Zod
- **ยกเลิกบิล** ไม่ลบจริง แค่เปลี่ยนสถานะเป็น `voided` และทุกตัวเลขใน Dashboard ไม่นับบิลที่ยกเลิก
- **ฐานข้อมูลเข้าได้จากฝั่ง server เท่านั้น** — เปิด RLS ทุกตารางโดยไม่มี policy และ revoke สิทธิ์ `anon`/`authenticated`
- `DATABASE_URL` และ `SUPABASE_SERVICE_ROLE_KEY` ข้าม RLS ได้ จึง**ต้องเก็บเป็นความลับ** และห้ามตั้งชื่อขึ้นต้นด้วย `NEXT_PUBLIC_`
