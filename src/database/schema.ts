// cotebek/src/database/schema.ts
import { sql } from 'drizzle-orm';
import {
  pgTable,
  uuid,
  varchar,
  timestamp,
  jsonb,
  decimal,
  boolean,
  pgEnum,
  integer,
  primaryKey,
  text,
  uniqueIndex,
  index,
} from 'drizzle-orm/pg-core';

export const transactionTypeEnum = pgEnum('transaction_type', ['IN', 'OUT']);
export const txCategoryEnum = pgEnum('transaction_category', [
  'SALES',
  'EXPENSE',
  'FUND_IN',
  'FUND_OUT',
  'OTHER',
  'ADJUSTMENT',
  'CAPEX',
  'INVENTORY_PURCHASE',
  'LOAN_OUT',
  'LOAN_IN',
]);
export const itemTypeEnum = pgEnum('item_type', ['SERVICE', 'GOOD']);
export const appRoleEnum = pgEnum('user_role', [
  'DEV',
  'OWNER',
  'ADMIN',
  'STAFF',
  'USER',
]);
export const joinStatusEnum = pgEnum('join_status', [
  'PENDING',
  'ACTIVE',
  'REJECTED',
]);
export const auditActionEnum = pgEnum('audit_action', [
  // Orders
  'CREATE_ORDER',
  'UPDATE_ORDER_STATUS',
  'MARK_ORDER_PAID',
  // Items
  'CREATE_ITEM',
  'UPDATE_ITEM',
  'DELETE_ITEM',
  // Apps & Members
  'CREATE_APP',
  'REQUEST_JOIN',
  'APPROVE_MEMBER',
  'REMOVE_MEMBER',
  'INVITE_MEMBER',
  'CREATE_TEAM_MEMBER',
  'CREATE_APP_SUBMISSION',
  'APPROVE_APP_SUBMISSION',
  'REJECT_APP_SUBMISSION',
  'UPDATE_APP_SUBMISSION',
  // Transactions
  'CREATE_TRANSACTION',
  'MARK_TRANSACTION_PAID',
  'DELETE_TRANSACTION',
  // Customers
  'CREATE_CUSTOMER',
  'UPDATE_CUSTOMER',
  'DELETE_CUSTOMER',
  // Promos
  'CREATE_PROMO',
  'UPDATE_PROMO',
  'DELETE_PROMO',
  // App Settings
  'UPDATE_APP_SETTINGS',
  // Auth
  'USER_LOGIN',
  // Raw Materials
  'CREATE_RAW_MATERIAL',
  'UPDATE_RAW_MATERIAL',
  // Attachments
  'UPLOAD_ATTACHMENT',
  'DELETE_ATTACHMENT',
  // API Keys
  'CREATE_API_KEY',
  'REVOKE_API_KEY',
  // Assets
  'CREATE_ASSET',
  'DELETE_ASSET',
  // Product Feedback
  'CREATE_PRODUCT_FEEDBACK',
  'UPDATE_PRODUCT_FEEDBACK_STATUS',
  'REVEAL_PRODUCT_FEEDBACK_IDENTITY',
  // Notification channels
  'CREATE_CHANNEL_LINK_CODE',
  'LINK_NOTIFICATION_CHANNEL',
  'CONNECT_WHATSAPP',
  'UPDATE_NOTIFICATION_SETTING',
  'SEND_ORDER_WHATSAPP',
  'UNLINK_NOTIFICATION_CHANNEL',
  'DISCONNECT_WHATSAPP',
]);
export const genderEnum = pgEnum('gender', ['MALE', 'FEMALE', 'OTHER']);
export const orderStatusEnum = pgEnum('order_status', [
  'PENDING', // ← baru: belum dikonfirmasi / belum dibayar
  'RECEIVED',
  'IN_PROCESS',
  'READY',
  'DONE',
  'CANCELLED',
]);
export const paymentStatusEnum = pgEnum('payment_status', ['PAID', 'UNPAID']);
export const promoTypeEnum = pgEnum('promo_type', ['PERCENTAGE', 'NOMINAL']);
export const promoScopeEnum = pgEnum('promo_scope', [
  'ALL',
  'SPECIFIC_ITEMS',
  'SPECIFIC_CUSTOMERS',
]);
export const businessTypeEnum = pgEnum('business_type', [
  'JASA',
  'FNB',
  'RETAIL',
  'PERSONAL',
  'OTHER',
]);
export const subscriptionPlanEnum = pgEnum('subscription_plan', [
  'FREE',
  'PAID',
  'RIZIYAN',
]);
export const submissionStatusEnum = pgEnum('submission_status', [
  'PENDING',
  'APPROVED',
  'REJECTED',
]);
export const feedbackTargetEnum = pgEnum('feedback_target', [
  'COTE',
  'BUSINESS',
]);
export const feedbackStatusEnum = pgEnum('feedback_status', [
  'OPEN',
  'IN_PROGRESS',
  'DONE',
]);
export const feedbackSourceEnum = pgEnum('feedback_source', [
  'APP',
  'GOOGLE_FORM',
]);

export const users = pgTable(
  'user',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name'),
    email: text('email').notNull(),
    emailVerified: timestamp('emailVerified', { mode: 'date' }),
    password: text('password'),
    image: text('image'),
    createdAt: timestamp('created_at', {
      withTimezone: true,
      mode: 'date',
    }).defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => ({
    emailLowerUnique: uniqueIndex('user_email_lower_unique').on(
      sql`lower(${table.email})`,
    ),
  }),
);

export const accounts = pgTable(
  'account',
  {
    userId: uuid('userId')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    type: text('type').notNull(),
    provider: text('provider').notNull(),
    providerAccountId: text('providerAccountId').notNull(),
    refresh_token: text('refresh_token'),
    access_token: text('access_token'),
    expires_at: integer('expires_at'),
    token_type: text('token_type'),
    scope: text('scope'),
    id_token: text('id_token'),
    session_state: text('session_state'),
  },
  (account) => ({
    compoundKey: primaryKey({
      columns: [account.provider, account.providerAccountId],
    }),
  }),
);

export const sessions = pgTable('session', {
  sessionToken: text('sessionToken').primaryKey(),
  userId: uuid('userId')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  expires: timestamp('expires', { mode: 'date' }).notNull(),
});

/* export const verificationTokens = pgTable(
  'verificationToken',
  {
    identifier: text('identifier').notNull(),
    token: text('token').notNull(),
    expires: timestamp('expires', { mode: 'date' }).notNull(),
  },
  (vt) => ({
    compoundKey: primaryKey({ columns: [vt.identifier, vt.token] }),
  }),
); */

export const refreshTokens = pgTable('refresh_token', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  token: text('token').notNull().unique(),
  expiresAt: timestamp('expires_at', {
    withTimezone: true,
    mode: 'date',
  }).notNull(),
  createdAt: timestamp('created_at', {
    withTimezone: true,
    mode: 'date',
  }).defaultNow(),
});

export const trackingWords = pgTable('tracking_words', {
  id: uuid('id').primaryKey().defaultRandom(),
  word: varchar('word', { length: 30 }).notNull().unique(),
  language: varchar('language', { length: 5 }).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at', {
    withTimezone: true,
    mode: 'date',
  }).defaultNow(),
});

export const apps = pgTable('apps', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 255 }).notNull(),
  apiKey: varchar('api_key', { length: 255 }).unique(), // deprecated — legacy, jangan generate baru lagi, hapus setelah full migrasi ke api_keys
  joinCode: varchar('join_code', { length: 20 }).unique(),
  isActive: boolean('is_active').default(true),
  subscriptionPlan: subscriptionPlanEnum('plan').default('FREE').notNull(),
  createdAt: timestamp('created_at', {
    withTimezone: true,
    mode: 'date',
  }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const apiKeys = pgTable('api_keys', {
  id: uuid('id').primaryKey().defaultRandom(),
  appId: uuid('app_id')
    .references(() => apps.id, { onDelete: 'cascade' })
    .notNull(),
  label: varchar('label', { length: 100 }).notNull(),
  key: varchar('key', { length: 255 }).unique(),
  keyHash: varchar('key_hash', { length: 64 }).notNull().unique(),
  keyPrefix: varchar('key_prefix', { length: 16 }).notNull(),
  role: varchar('role', { length: 20 }), // null = normal tenant client key; 'AGENT' = readonly key (Hermes dkk)
  isActive: boolean('is_active').default(true).notNull(),
  lastUsedAt: timestamp('last_used_at', { withTimezone: true, mode: 'date' }),
  revokedAt: timestamp('revoked_at', { withTimezone: true, mode: 'date' }),
  createdAt: timestamp('created_at', {
    withTimezone: true,
    mode: 'date',
  }).defaultNow(),
});

export const appSubmissions = pgTable('app_submissions', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id')
    .references(() => users.id)
    .notNull(),
  businessName: varchar('business_name', { length: 255 }).notNull(),
  businessType: businessTypeEnum('business_type'),
  shortDescription: text('short_description'),
  status: submissionStatusEnum('status').default('PENDING').notNull(),
  reviewedBy: uuid('reviewed_by').references(() => users.id),
  reviewedAt: timestamp('reviewed_at', { withTimezone: true, mode: 'date' }),
  rejectionReason: text('rejection_reason'),
  resultingAppId: uuid('resulting_app_id').references(() => apps.id),
  createdAt: timestamp('created_at', {
    withTimezone: true,
    mode: 'date',
  }).defaultNow(),
});

export const userApps = pgTable(
  'user_apps',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .references(() => users.id)
      .notNull(),
    appId: uuid('app_id')
      .references(() => apps.id)
      .notNull(),
    role: appRoleEnum('role').default('USER').notNull(),
    status: joinStatusEnum('status').default('PENDING').notNull(),
    createdAt: timestamp('created_at', {
      withTimezone: true,
      mode: 'date',
    }).defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => ({
    userAppUnique: uniqueIndex('user_apps_user_app_unique').on(
      table.userId,
      table.appId,
    ),
  }),
);

export const teamMembers = pgTable('team_members', {
  id: uuid('id').primaryKey().defaultRandom(),
  appId: uuid('app_id')
    .references(() => apps.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  phone: varchar('phone', { length: 20 }),
  userId: uuid('user_id').references(() => users.id),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at', {
    withTimezone: true,
    mode: 'date',
  }).defaultNow(),
});

export const appInvites = pgTable(
  'app_invites',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    appId: uuid('app_id')
      .references(() => apps.id, { onDelete: 'cascade' })
      .notNull(),
    email: varchar('email', { length: 255 }).notNull(),
    role: appRoleEnum('role').default('STAFF').notNull(),
    invitedBy: uuid('invited_by').references(() => users.id),
    createdAt: timestamp('created_at', {
      withTimezone: true,
      mode: 'date',
    }).defaultNow(),
  },
  (table) => ({
    appEmailUnique: uniqueIndex('app_invites_app_email_unique').on(
      table.appId,
      table.email,
    ),
  }),
);

export const appSettings = pgTable(
  'app_settings',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    appId: uuid('app_id')
      .references(() => apps.id, { onDelete: 'cascade' })
      .notNull(),
    key: varchar('key', { length: 100 }).notNull(),
    value: jsonb('value').notNull(),
    createdAt: timestamp('created_at', {
      withTimezone: true,
      mode: 'date',
    }).defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => ({
    appKeyUnique: uniqueIndex('app_settings_app_key_unique').on(
      table.appId,
      table.key,
    ), // ← ini target conflict-nya
  }),
);

export const items = pgTable('items', {
  id: uuid('id').primaryKey().defaultRandom(),
  appId: uuid('app_id')
    .references(() => apps.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  sku: text('sku'),
  price: decimal('price', { precision: 15, scale: 2 }).notNull(),
  cogs: decimal('cogs', { precision: 15, scale: 2 }).default('0'),
  category: text('category'),
  type: itemTypeEnum('type').default('SERVICE').notNull(),
  unit: varchar('unit', { length: 20 }),
  isActive: boolean('is_active').default(true),
  metadata: jsonb('metadata'),
  createdAt: timestamp('created_at', {
    withTimezone: true,
    mode: 'date',
  }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const rawMaterials = pgTable('raw_materials', {
  id: uuid('id').primaryKey().defaultRandom(),
  appId: uuid('app_id')
    .references(() => apps.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  unit: varchar('unit', { length: 20 }),
  category: varchar('category', { length: 100 }),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at', {
    withTimezone: true,
    mode: 'date',
  }).defaultNow(),
});

export const txItems = pgTable(
  'transaction_items',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    transactionId: uuid('transaction_id')
      .references(() => transactions.id, { onDelete: 'cascade' })
      .notNull(),
    rawMaterialId: uuid('raw_material_id').references(() => rawMaterials.id),
    itemName: text('item_name').notNull(),
    qty: decimal('qty', { precision: 10, scale: 2 }).notNull(),
    unit: varchar('unit', { length: 20 }),
    price: decimal('price', { precision: 15, scale: 2 }).notNull(),
    subtotal: decimal('subtotal', { precision: 15, scale: 2 }).notNull(),
    createdAt: timestamp('created_at', {
      withTimezone: true,
      mode: 'date',
    }).defaultNow(),
  },
  (table) => ({
    transactionIdx: index('transaction_items_tx_idx').on(table.transactionId),
  }),
);

export const transactions = pgTable(
  'transactions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    appId: uuid('app_id')
      .references(() => apps.id)
      .notNull(),
    txNumber: varchar('tx_number', { length: 50 }),
    type: transactionTypeEnum('type').notNull(),
    category: txCategoryEnum('category').notNull(),
    amount: decimal('amount', { precision: 15, scale: 2 }).notNull(),
    fee: decimal('fee', { precision: 15, scale: 2 }),
    paymentMethod: varchar('payment_method', { length: 100 }),
    paymentStatus: paymentStatusEnum('payment_status')
      .default('PAID')
      .notNull(),
    paidAt: timestamp('paid_at', { withTimezone: true, mode: 'date' }),
    dueDate: timestamp('due_date', { withTimezone: true, mode: 'date' }),
    handledBy: uuid('handled_by').references(() => users.id),
    teamMemberId: uuid('team_member_id').references(() => teamMembers.id),
    description: varchar('description', { length: 255 }),
    customerId: uuid('customer_id').references(() => customers.id),
    // counterparty: varchar('counterparty', { length: 100 }),
    referenceId: uuid('reference_id'),
    metadata: jsonb('metadata'),
    createdAt: timestamp('created_at', {
      withTimezone: true,
      mode: 'date',
    }).defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'date' }),
  },
  (table) => ({
    appCreatedIdx: index('transactions_app_created_idx').on(
      table.appId,
      table.createdAt,
    ),
    referenceIdx: index('transactions_reference_idx').on(table.referenceId),
  }),
);

export const assets = pgTable('assets', {
  id: uuid('id').primaryKey().defaultRandom(),
  appId: uuid('app_id')
    .references(() => apps.id, { onDelete: 'cascade' })
    .notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  purchaseCost: decimal('purchase_cost', { precision: 15, scale: 2 }).notNull(),
  purchaseDate: timestamp('purchase_date', {
    withTimezone: true,
    mode: 'date',
  }).notNull(),
  usefulLifeMonths: integer('useful_life_months').notNull(),
  salvageValue: decimal('salvage_value', { precision: 15, scale: 2 })
    .default('0')
    .notNull(),
  linkedTransactionIds: jsonb('linked_transaction_ids')
    .$type<string[]>()
    .default([]),
  createdAt: timestamp('created_at', {
    withTimezone: true,
    mode: 'date',
  }).defaultNow(),
  deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'date' }),
});

export const customers = pgTable(
  'customers',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    appId: uuid('app_id')
      .references(() => apps.id, { onDelete: 'cascade' })
      .notNull(),
    userId: uuid('user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    name: text('name').notNull(),
    loyaltyPoints: integer('loyalty_points').default(0).notNull(),
    phone: varchar('phone', { length: 20 }),
    email: text('email'),
    gender: genderEnum('gender'),
    birthDate: timestamp('birth_date', { mode: 'date' }),
    addressDetail: text('address_detail'),
    village: varchar('village', { length: 100 }),
    district: varchar('district', { length: 100 }),
    city: varchar('city', { length: 100 }),
    province: varchar('province', { length: 100 }),
    postalCode: varchar('postal_code', { length: 10 }),
    notes: text('notes'),
    tags: jsonb('tags').$type<string[]>(),
    metadata: jsonb('metadata'),
    createdAt: timestamp('created_at', {
      withTimezone: true,
      mode: 'date',
    }).defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => ({
    userAppUnique: uniqueIndex('customers_user_app_unique').on(
      table.appId,
      table.userId,
    ),
    appPhoneUnique: uniqueIndex('customers_app_phone_unique').on(
      table.appId,
      table.phone,
    ),
  }),
);

export const orders = pgTable(
  'orders',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    appId: uuid('app_id')
      .references(() => apps.id)
      .notNull(),
    handledBy: uuid('handled_by').references(() => users.id),
    teamMemberId: uuid('team_member_id').references(() => teamMembers.id),
    customerId: uuid('customer_id').references(() => customers.id),
    dueDate: timestamp('due_date', { withTimezone: true, mode: 'date' }),
    orderNumber: varchar('order_number', { length: 100 }).notNull(),
    trackingToken: varchar('tracking_token', { length: 40 }).unique(),
    totalAmount: decimal('total_amount', { precision: 15, scale: 2 }).notNull(),
    totalCogs: decimal('total_cogs', { precision: 15, scale: 2 }).default('0'),
    paymentMethod: varchar('payment_method', { length: 100 }),
    paymentStatus: paymentStatusEnum('payment_status')
      .default('PAID')
      .notNull(),
    paidAt: timestamp('paid_at', { withTimezone: true, mode: 'date' }),
    status: orderStatusEnum('status').default('RECEIVED').notNull(),
    promoId: uuid('promo_id').references(() => promos.id), // nullable
    discountAmount: decimal('discount_amount', {
      precision: 15,
      scale: 2,
    }).default('0'),
    finalAmount: decimal('final_amount', { precision: 15, scale: 2 }), // nullable, diisi saat create
    metadata: jsonb('metadata'),
    createdAt: timestamp('created_at', {
      withTimezone: true,
      mode: 'date',
    }).defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => ({
    appCreatedIdx: index('orders_app_created_idx').on(
      table.appId,
      table.createdAt,
    ),
  }),
);

export const orderItems = pgTable(
  'order_items',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    orderId: uuid('order_id')
      .references(() => orders.id)
      .notNull(),
    itemId: uuid('item_id').references(() => items.id),
    itemName: text('item_name').notNull(),
    qty: decimal('qty', { precision: 10, scale: 2 }).notNull(),
    price: decimal('price', { precision: 15, scale: 2 }).notNull(),
    cogs: decimal('cogs', { precision: 15, scale: 2 }).default('0'),
    subtotal: decimal('subtotal', { precision: 15, scale: 2 }).notNull(),
    metadata: jsonb('metadata'),
    createdAt: timestamp('created_at', {
      withTimezone: true,
      mode: 'date',
    }).defaultNow(),
  },
  (table) => ({
    orderIdx: index('order_items_order_idx').on(table.orderId),
  }),
);

export const auditLogs = pgTable(
  'audit_logs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    appId: uuid('app_id').references(() => apps.id, { onDelete: 'cascade' }),
    userId: uuid('user_id').references(() => users.id), // nullable — ApiKey-only request tidak ada userId
    apiKeyId: uuid('api_key_id').references(() => apiKeys.id, {
      onDelete: 'set null',
    }),
    teamMemberId: uuid('team_member_id').references(() => teamMembers.id, {
      onDelete: 'set null',
    }),
    actorType: varchar('actor_type', { length: 10 })
      .$type<'HUMAN' | 'SYSTEM' | 'SERVICE'>()
      .notNull()
      .default('SYSTEM'),
    action: auditActionEnum('action').notNull(),
    entity: varchar('entity', { length: 100 }).notNull(), // 'orders' | 'items' | 'userApps' | ...
    entityId: uuid('entity_id'), // id row yang terpengaruh
    before: jsonb('before'), // state sebelum (update/delete)
    after: jsonb('after'), // state sesudah
    ipAddress: varchar('ip_address', { length: 45 }), // IPv4 max 15, IPv6 max 45
    createdAt: timestamp('created_at', {
      withTimezone: true,
      mode: 'date',
    }).defaultNow(),
  },
  (table) => ({
    appCreatedIdx: index('audit_logs_app_created_idx').on(
      table.appId,
      table.createdAt,
    ),
  }),
);

export const pushSubscriptions = pgTable('push_subscriptions', {
  id: uuid('id').primaryKey().defaultRandom(),
  orderId: uuid('order_id')
    .references(() => orders.id, { onDelete: 'cascade' })
    .notNull(),
  endpoint: text('endpoint').notNull().unique(),
  p256dh: text('p256dh').notNull(),
  authKey: text('auth_key').notNull(),
  createdAt: timestamp('created_at', {
    withTimezone: true,
    mode: 'date',
  }).defaultNow(),
});

export const promos = pgTable('promos', {
  id: uuid('id').primaryKey().defaultRandom(),
  appId: uuid('app_id')
    .references(() => apps.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  code: varchar('code', { length: 50 }), // nullable = promo tanpa kode (manual apply)
  type: promoTypeEnum('type').notNull(),
  value: decimal('value', { precision: 15, scale: 2 }).notNull(),
  minOrder: decimal('min_order', { precision: 15, scale: 2 }),
  maxDiscount: decimal('max_discount', { precision: 15, scale: 2 }), // cap untuk PERCENTAGE
  scope: promoScopeEnum('scope').default('ALL').notNull(),
  itemIds: jsonb('item_ids').$type<string[]>(), // nullable
  customerIds: jsonb('customer_ids').$type<string[]>(), // nullable
  maxUsagePerCustomer: integer('max_usage_per_customer'), // null = no per-customer cap
  isActive: boolean('is_active').default(true).notNull(),
  startDate: timestamp('start_date', { withTimezone: true, mode: 'date' }),
  endDate: timestamp('end_date', { withTimezone: true, mode: 'date' }),
  usageLimit: integer('usage_limit'), // nullable = unlimited
  usageCount: integer('usage_count').default(0).notNull(),
  createdAt: timestamp('created_at', {
    withTimezone: true,
    mode: 'date',
  }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const promoUsages = pgTable(
  'promo_usages',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    appId: uuid('app_id')
      .references(() => apps.id, { onDelete: 'cascade' })
      .notNull(),
    promoId: uuid('promo_id')
      .references(() => promos.id)
      .notNull(),
    orderId: uuid('order_id')
      .references(() => orders.id)
      .notNull(),
    customerId: uuid('customer_id').references(() => customers.id),
    discountAmount: decimal('discount_amount', {
      precision: 15,
      scale: 2,
    }).notNull(),
    createdAt: timestamp('created_at', {
      withTimezone: true,
      mode: 'date',
    }).defaultNow(),
  },
  (table) => ({
    promoCustomerIdx: index('promo_usages_promo_customer_idx').on(
      table.promoId,
      table.customerId,
    ),
  }),
);

// 3. Tambah docCounters table — untuk sequential number per usaha per hari
export const docCounters = pgTable(
  'doc_counters',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    appId: uuid('app_id')
      .references(() => apps.id, { onDelete: 'cascade' })
      .notNull(),
    prefix: varchar('prefix', { length: 20 }).notNull(), // 'ORD', 'TX', dll
    date: varchar('date', { length: 10 }).notNull(), // '2026-04-26'
    seq: integer('seq').default(1).notNull(),
  },
  (t) => ({
    // Unique constraint: satu counter per (appId + prefix + date)
    uniqCounter: uniqueIndex('uniq_doc_counter').on(t.appId, t.prefix, t.date),
  }),
);

export const attachments = pgTable('attachments', {
  id: uuid('id').primaryKey().defaultRandom(),
  appId: uuid('app_id')
    .references(() => apps.id, { onDelete: 'cascade' })
    .notNull(),
  uploadedBy: uuid('uploaded_by')
    .references(() => users.id)
    .notNull(),
  fileName: text('file_name').notNull(),
  originalName: text('original_name').notNull(),
  mimeType: varchar('mime_type', { length: 100 }).notNull(),
  fileSize: integer('file_size').notNull(),
  storagePath: text('storage_path').notNull(),
  note: text('note'),
  createdAt: timestamp('created_at', {
    withTimezone: true,
    mode: 'date',
  }).defaultNow(),
});

export const channelLinkCodes = pgTable(
  'channel_link_codes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    appId: uuid('app_id')
      .references(() => apps.id, { onDelete: 'cascade' })
      .notNull(),
    channel: varchar('channel', { length: 50 }).notNull(),
    code: varchar('code', { length: 20 }).notNull(),
    expiresAt: timestamp('expires_at', {
      withTimezone: true,
      mode: 'date',
    }).notNull(),
    consumedAt: timestamp('consumed_at', { withTimezone: true, mode: 'date' }),
    createdAt: timestamp('created_at', {
      withTimezone: true,
      mode: 'date',
    }).defaultNow(),
  },
  (table) => ({
    codeUnique: uniqueIndex('channel_link_codes_code_unique').on(table.code),
  }),
);

export const cashClosings = pgTable(
  'cash_closings',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    appId: uuid('app_id')
      .references(() => apps.id, { onDelete: 'cascade' })
      .notNull(),
    periodStart: timestamp('period_start', {
      withTimezone: true,
      mode: 'date',
    }).notNull(),
    periodEnd: timestamp('period_end', {
      withTimezone: true,
      mode: 'date',
    }).notNull(),
    createdBy: uuid('created_by').references(() => users.id),
    teamMemberId: uuid('team_member_id').references(() => teamMembers.id),
    lines: jsonb('lines')
      .$type<
        Array<{
          method: string;
          expectedAmount: number;
          actualAmount: number;
        }>
      >()
      .notNull(),
    totalExpected: decimal('total_expected', {
      precision: 15,
      scale: 2,
    }).notNull(),
    totalActual: decimal('total_actual', {
      precision: 15,
      scale: 2,
    }).notNull(),
    totalDiff: decimal('total_diff', { precision: 15, scale: 2 }).notNull(),
    note: text('note'),
    hasOverrideAfterLock: boolean('has_override_after_lock')
      .default(false)
      .notNull(),
    createdAt: timestamp('created_at', {
      withTimezone: true,
      mode: 'date',
    }).defaultNow(),
  },
  (table) => ({
    appPeriodIdx: index('cash_closings_app_period_idx').on(
      table.appId,
      table.periodStart,
      table.periodEnd,
    ),
  }),
);

export const productFeedback = pgTable(
  'product_feedback',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    appId: uuid('app_id').references(() => apps.id, { onDelete: 'cascade' }),
    target: feedbackTargetEnum('target').notNull(),
    source: feedbackSourceEnum('source').default('APP').notNull(),
    submittedBy: uuid('submitted_by').references(() => users.id),
    submittedEmailRaw: varchar('submitted_email_raw', { length: 255 }),
    submittedRole: varchar('submitted_role', { length: 20 }).notNull(),
    ratings: jsonb('ratings').$type<Record<string, number>>().default({}),
    message: text('message'),
    status: feedbackStatusEnum('status').default('OPEN').notNull(),
    createdAt: timestamp('created_at', {
      withTimezone: true,
      mode: 'date',
    }).defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => ({
    targetIdx: index('product_feedback_target_idx').on(table.target),
    appIdx: index('product_feedback_app_idx').on(table.appId),
  }),
);
