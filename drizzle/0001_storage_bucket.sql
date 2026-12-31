-- ปิดการเข้าถึงตารางจาก Data API ของ Supabase (anon / authenticated)
-- ตารางเปิด RLS และไม่มี policy อยู่แล้ว ส่วนนี้ revoke สิทธิ์ซ้ำอีกชั้น
-- แอปเข้าถึงผ่าน DATABASE_URL ฝั่ง server เท่านั้น
REVOKE ALL ON TABLE "categories", "products", "sales", "sale_items", "login_attempts" FROM anon, authenticated;--> statement-breakpoint
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated;--> statement-breakpoint

-- bucket รูปสินค้า: อ่านได้สาธารณะผ่าน public URL, อัปโหลดได้เฉพาะ service role ฝั่ง server
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('product-images', 'product-images', true, 2097152, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO NOTHING;
