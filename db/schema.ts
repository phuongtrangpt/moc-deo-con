import {sql} from 'drizzle-orm';
import {check,index,integer,primaryKey,sqliteTable,text,uniqueIndex} from 'drizzle-orm/sqlite-core';
export const store = sqliteTable('store', { id: text('id').primaryKey(), revision: integer('revision').notNull().default(0), data: text('data').notNull() });
export const sessions = sqliteTable('sessions', { token: text('token').primaryKey(), userId: text('user_id').notNull(), expires: integer('expires').notNull() });

// Inventory. Quantities are whole numbers of the product's base unit (g, ml, lon...).
/** A row exists for raw materials and for menu items that were given stock settings. Menu items keep their name in `store`. */
export const products = sqliteTable('products', {
  id: text('id').primaryKey(),
  kind: text('kind', { enum: ['RETAIL', 'RAW_MATERIAL', 'DISH'] }).notNull(),
  name: text('name'),
  baseUnit: text('base_unit').notNull(),
  barcode: text('barcode'),
  minStock: integer('min_stock').notNull().default(0),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
}, t => [
  uniqueIndex('products_barcode_uq').on(t.barcode),
  check('products_kind_ck', sql`${t.kind} in ('RETAIL','RAW_MATERIAL','DISH')`),
]);
export const productUnits = sqliteTable('product_units', {
  productId: text('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  factor: integer('factor').notNull(),
}, t => [primaryKey({ columns: [t.productId, t.name] }), check('product_units_factor_ck', sql`${t.factor} > 0`)]);
export const recipes = sqliteTable('recipes', {
  dishId: text('dish_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
  ingredientId: text('ingredient_id').notNull().references(() => products.id, { onDelete: 'restrict' }),
  qty: integer('qty').notNull(),
}, t => [primaryKey({ columns: [t.dishId, t.ingredientId] }), index('recipes_ingredient_idx').on(t.ingredientId), check('recipes_qty_ck', sql`${t.qty} > 0`)]);
export const stockBalances = sqliteTable('stock_balances', {
  productId: text('product_id').primaryKey().references(() => products.id, { onDelete: 'restrict' }),
  qty: integer('qty').notNull().default(0),
});
export const stockDocuments = sqliteTable('stock_documents', {
  id: text('id').primaryKey(),
  code: text('code').notNull().unique(),
  type: text('type', { enum: ['PURCHASE', 'WASTE', 'COUNT', 'REVERSAL'] }).notNull(),
  day: text('day').notNull(),
  note: text('note').notNull().default(''),
  total: integer('total').notNull().default(0),
  /** Entry in the cash book, kept in `store`. */
  expenseId: text('expense_id'),
  reversesId: text('reverses_id').unique(),
  at: text('at').notNull(),
  by: text('by').notNull(),
  byUserId: text('by_user_id').notNull(),
}, t => [index('stock_documents_day_idx').on(t.day)]);
/** Append-only ledger. A reversal repeats the original type with the opposite sign. */
export const inventoryTransactions = sqliteTable('inventory_transactions', {
  id: text('id').primaryKey(),
  productId: text('product_id').notNull().references(() => products.id, { onDelete: 'restrict' }),
  type: text('type', { enum: ['PURCHASE', 'SALE', 'WASTE', 'COUNT'] }).notNull(),
  qty: integer('qty').notNull(),
  amount: integer('amount'),
  entered: text('entered').notNull().default(''),
  documentId: text('document_id').references(() => stockDocuments.id, { onDelete: 'restrict' }),
  orderId: text('order_id'),
  day: text('day').notNull(),
  at: text('at').notNull(),
  byUserId: text('by_user_id').notNull(),
}, t => [
  index('inventory_tx_product_day_idx').on(t.productId, t.day, t.type, t.qty),
  index('inventory_tx_document_idx').on(t.documentId),
  uniqueIndex('inventory_tx_order_product_uq').on(t.orderId, t.productId),
]);
/** The code printed on each table. Kept apart from the table itself because versions up to 0.2.2 drop fields they do not know. */
export const tableQr = sqliteTable('table_qr', {
  tableId: text('table_id').primaryKey(),
  token: text('token').notNull().unique(),
  at: text('at').notNull(),
});
/** Extra menu settings, kept apart from the item because versions up to 0.2.2 drop fields they do not know. */
export const itemDetails = sqliteTable('item_details', {
  itemId: text('item_id').primaryKey(),
  /** File name in data/uploads/items, or 'icon:<key>' from lib/food-icons.ts. */
  image: text('image'),
  /** null: decided by the kind of item. */
  kitchen: integer('kitchen', { mode: 'boolean' }),
  /** Sizes with their own prices; null or empty: one size. */
  sizes: text('sizes', { mode: 'json' }).$type<import('../lib/sizes').Size[]>(),
  updated: text('updated').notNull(),
});
/** Kitchen tickets, saved together with the order so that none is lost while the printer is off. */
export const printJobs = sqliteTable('print_jobs', {
  id: text('id').primaryKey(),
  orderId: text('order_id').notNull().default(''),
  ticket: text('ticket', { mode: 'json' }).$type<import('../lib/kitchen').Ticket>().notNull(),
  status: text('status', { enum: ['PENDING', 'PRINTED', 'FAILED', 'DISMISSED'] }).notNull(),
  /** Sending broke off half-way, so the paper may already be out. */
  doubt: integer('doubt', { mode: 'boolean' }).notNull().default(false),
  error: text('error').notNull().default(''),
  at: text('at').notNull(),
  queued: text('queued').notNull(),
  updated: text('updated').notNull(),
}, t => [index('print_jobs_status_idx').on(t.status, t.at)]);
