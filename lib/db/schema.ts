import { relations, sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

// เงินทุกช่องเก็บเป็น "สตางค์" (integer) — ห้ามใช้ float

const createdAt = () =>
  timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const categories = pgTable(
  "categories",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    name: text("name").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [check("categories_name_not_blank", sql`length(trim(${t.name})) > 0`)],
).enableRLS();

export const products = pgTable(
  "products",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    name: text("name").notNull(),
    categoryId: integer("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    priceSatang: integer("price_satang").notNull(),
    costSatang: integer("cost_satang"),
    imageUrl: text("image_url"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    index("products_category_id_idx").on(t.categoryId),
    check("products_price_non_negative", sql`${t.priceSatang} >= 0`),
    check(
      "products_cost_non_negative",
      sql`${t.costSatang} is null or ${t.costSatang} >= 0`,
    ),
  ],
).enableRLS();

export const saleStatus = pgEnum("sale_status", ["completed", "voided"]);

export const sales = pgTable(
  "sales",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    totalSatang: integer("total_satang").notNull(),
    itemCount: integer("item_count").notNull(),
    status: saleStatus("status").notNull().default("completed"),
    voidedAt: timestamp("voided_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    index("sales_created_at_idx").on(t.createdAt),
    check("sales_total_non_negative", sql`${t.totalSatang} >= 0`),
    check("sales_item_count_positive", sql`${t.itemCount} > 0`),
  ],
).enableRLS();

export const saleItems = pgTable(
  "sale_items",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    saleId: integer("sale_id")
      .notNull()
      .references(() => sales.id, { onDelete: "cascade" }),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict" }),
    productName: text("product_name").notNull(),
    unitPriceSatang: integer("unit_price_satang").notNull(),
    unitCostSatang: integer("unit_cost_satang"),
    quantity: integer("quantity").notNull(),
    lineTotalSatang: integer("line_total_satang").notNull(),
  },
  (t) => [
    index("sale_items_sale_id_idx").on(t.saleId),
    index("sale_items_product_id_idx").on(t.productId),
    check("sale_items_quantity_positive", sql`${t.quantity} > 0`),
  ],
).enableRLS();

/** บันทึกการ login ผิด ใช้จำกัด 5 ครั้งต่อ 15 นาที (เก็บใน DB เพราะ serverless ไม่มี memory ร่วมกัน) */
export const loginAttempts = pgTable(
  "login_attempts",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    ip: text("ip").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("login_attempts_ip_created_at_idx").on(t.ip, t.createdAt)],
).enableRLS();

export const categoriesRelations = relations(categories, ({ many }) => ({
  products: many(products),
}));

export const productsRelations = relations(products, ({ one }) => ({
  category: one(categories, {
    fields: [products.categoryId],
    references: [categories.id],
  }),
}));

export const salesRelations = relations(sales, ({ many }) => ({
  items: many(saleItems),
}));

export const saleItemsRelations = relations(saleItems, ({ one }) => ({
  sale: one(sales, { fields: [saleItems.saleId], references: [sales.id] }),
  product: one(products, {
    fields: [saleItems.productId],
    references: [products.id],
  }),
}));

export type Category = typeof categories.$inferSelect;
export type Product = typeof products.$inferSelect;
export type Sale = typeof sales.$inferSelect;
export type SaleItem = typeof saleItems.$inferSelect;
