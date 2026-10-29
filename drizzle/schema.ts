import { pgTable, index, foreignKey, uuid, text, numeric, jsonb, timestamp, uniqueIndex, varchar, integer, unique, boolean, primaryKey, pgEnum } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"

export const auditAction = pgEnum("audit_action", ['CREATE_ORDER', 'UPDATE_ORDER_STATUS', 'MARK_ORDER_PAID', 'CREATE_ITEM', 'UPDATE_ITEM', 'DELETE_ITEM', 'CREATE_APP', 'REQUEST_JOIN', 'APPROVE_MEMBER', 'REMOVE_MEMBER', 'INVITE_MEMBER', 'CREATE_TEAM_MEMBER', 'CREATE_APP_SUBMISSION', 'APPROVE_APP_SUBMISSION', 'REJECT_APP_SUBMISSION', 'UPDATE_APP_SUBMISSION', 'CREATE_TRANSACTION', 'MARK_TRANSACTION_PAID', 'DELETE_TRANSACTION', 'CREATE_CUSTOMER', 'UPDATE_CUSTOMER', 'DELETE_CUSTOMER', 'CREATE_PROMO', 'UPDATE_PROMO', 'DELETE_PROMO', 'UPDATE_APP_SETTINGS', 'USER_LOGIN', 'CREATE_RAW_MATERIAL', 'UPDATE_RAW_MATERIAL', 'UPLOAD_ATTACHMENT', 'DELETE_ATTACHMENT', 'CREATE_API_KEY', 'REVOKE_API_KEY', 'CREATE_ASSET', 'DELETE_ASSET', 'CREATE_PRODUCT_FEEDBACK', 'UPDATE_PRODUCT_FEEDBACK_STATUS', 'REVEAL_PRODUCT_FEEDBACK_IDENTITY', 'CREATE_CHANNEL_LINK_CODE', 'LINK_NOTIFICATION_CHANNEL', 'CONNECT_WHATSAPP', 'UPDATE_NOTIFICATION_SETTING', 'SEND_ORDER_WHATSAPP', 'UNLINK_NOTIFICATION_CHANNEL', 'DISCONNECT_WHATSAPP'])
export const businessType = pgEnum("business_type", ['JASA', 'FNB', 'RETAIL', 'PERSONAL', 'OTHER'])
export const feedbackSource = pgEnum("feedback_source", ['APP', 'GOOGLE_FORM'])
export const feedbackStatus = pgEnum("feedback_status", ['OPEN', 'IN_PROGRESS', 'DONE'])
export const feedbackTarget = pgEnum("feedback_target", ['COTE', 'BUSINESS'])
export const gender = pgEnum("gender", ['MALE', 'FEMALE', 'OTHER'])
export const itemType = pgEnum("item_type", ['SERVICE', 'GOOD'])
export const joinStatus = pgEnum("join_status", ['PENDING', 'ACTIVE', 'REJECTED'])
export const orderStatus = pgEnum("order_status", ['PENDING', 'RECEIVED', 'IN_PROCESS', 'READY', 'DONE', 'CANCELLED'])
export const paymentStatus = pgEnum("payment_status", ['PAID', 'UNPAID'])
export const promoScope = pgEnum("promo_scope", ['ALL', 'SPECIFIC_ITEMS', 'SPECIFIC_CUSTOMERS'])
export const promoType = pgEnum("promo_type", ['PERCENTAGE', 'NOMINAL'])
export const submissionStatus = pgEnum("submission_status", ['PENDING', 'APPROVED', 'REJECTED'])
export const subscriptionPlan = pgEnum("subscription_plan", ['FREE', 'PAID', 'RIZIYAN'])
export const transactionCategory = pgEnum("transaction_category", ['SALES', 'EXPENSE', 'FUND_IN', 'FUND_OUT', 'OTHER', 'ADJUSTMENT', 'CAPEX', 'INVENTORY_PURCHASE', 'LOAN_OUT', 'LOAN_IN'])
export const transactionType = pgEnum("transaction_type", ['IN', 'OUT'])
export const userRole = pgEnum("user_role", ['DEV', 'OWNER', 'ADMIN', 'STAFF', 'USER'])


export const orderItems = pgTable("order_items", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	orderId: uuid("order_id").notNull(),
	itemId: uuid("item_id"),
	itemName: text("item_name").notNull(),
	qty: numeric({ precision: 10, scale:  2 }).notNull(),
	price: numeric({ precision: 15, scale:  2 }).notNull(),
	cogs: numeric({ precision: 15, scale:  2 }).default('0'),
	subtotal: numeric({ precision: 15, scale:  2 }).notNull(),
	metadata: jsonb(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow(),
}, (table) => [
	index("order_items_order_idx").using("btree", table.orderId.asc().nullsLast().op("uuid_ops")),
	foreignKey({
			columns: [table.orderId],
			foreignColumns: [orders.id],
			name: "order_items_order_id_orders_id_fk"
		}),
	foreignKey({
			columns: [table.itemId],
			foreignColumns: [items.id],
			name: "order_items_item_id_items_id_fk"
		}),
]);

export const session = pgTable("session", {
	sessionToken: text().primaryKey().notNull(),
	userId: uuid().notNull(),
	expires: timestamp({ mode: 'string' }).notNull(),
}, (table) => [
	foreignKey({
			columns: [table.userId],
			foreignColumns: [user.id],
			name: "session_userId_user_id_fk"
		}).onDelete("cascade"),
]);

export const userApps = pgTable("user_apps", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	userId: uuid("user_id").notNull(),
	appId: uuid("app_id").notNull(),
	role: userRole().default('USER').notNull(),
	status: joinStatus().default('PENDING').notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow(),
}, (table) => [
	uniqueIndex("user_apps_user_app_unique").using("btree", table.userId.asc().nullsLast().op("uuid_ops"), table.appId.asc().nullsLast().op("uuid_ops")),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [user.id],
			name: "user_apps_user_id_user_id_fk"
		}),
	foreignKey({
			columns: [table.appId],
			foreignColumns: [apps.id],
			name: "user_apps_app_id_apps_id_fk"
		}),
]);

export const docCounters = pgTable("doc_counters", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	appId: uuid("app_id").notNull(),
	prefix: varchar({ length: 20 }).notNull(),
	date: varchar({ length: 10 }).notNull(),
	seq: integer().default(1).notNull(),
}, (table) => [
	uniqueIndex("uniq_doc_counter").using("btree", table.appId.asc().nullsLast().op("text_ops"), table.prefix.asc().nullsLast().op("text_ops"), table.date.asc().nullsLast().op("text_ops")),
	foreignKey({
			columns: [table.appId],
			foreignColumns: [apps.id],
			name: "doc_counters_app_id_apps_id_fk"
		}).onDelete("cascade"),
]);

export const transactions = pgTable("transactions", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	appId: uuid("app_id").notNull(),
	type: transactionType().notNull(),
	category: transactionCategory().notNull(),
	amount: numeric({ precision: 15, scale:  2 }).notNull(),
	paymentMethod: varchar("payment_method", { length: 100 }),
	description: varchar({ length: 255 }),
	referenceId: uuid("reference_id"),
	metadata: jsonb(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow(),
	txNumber: varchar("tx_number", { length: 50 }),
	paymentStatus: paymentStatus("payment_status").default('PAID').notNull(),
	paidAt: timestamp("paid_at", { withTimezone: true, mode: 'string' }),
	dueDate: timestamp("due_date", { withTimezone: true, mode: 'string' }),
	fee: numeric({ precision: 15, scale:  2 }),
	teamMemberId: uuid("team_member_id"),
	deletedAt: timestamp("deleted_at", { withTimezone: true, mode: 'string' }),
	handledBy: uuid("handled_by"),
}, (table) => [
	index("transactions_app_created_idx").using("btree", table.appId.asc().nullsLast().op("timestamptz_ops"), table.createdAt.asc().nullsLast().op("timestamptz_ops")),
	index("transactions_reference_idx").using("btree", table.referenceId.asc().nullsLast().op("uuid_ops")),
	foreignKey({
			columns: [table.appId],
			foreignColumns: [apps.id],
			name: "transactions_app_id_apps_id_fk"
		}),
	foreignKey({
			columns: [table.teamMemberId],
			foreignColumns: [teamMembers.id],
			name: "transactions_team_member_id_team_members_id_fk"
		}),
	foreignKey({
			columns: [table.handledBy],
			foreignColumns: [user.id],
			name: "transactions_handled_by_user_id_fk"
		}),
]);

export const apps = pgTable("apps", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	name: varchar({ length: 255 }).notNull(),
	apiKey: varchar("api_key", { length: 255 }),
	isActive: boolean("is_active").default(true),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow(),
	plan: subscriptionPlan().default('FREE').notNull(),
	joinCode: varchar("join_code", { length: 20 }),
}, (table) => [
	unique("apps_api_key_unique").on(table.apiKey),
	unique("apps_join_code_unique").on(table.joinCode),
]);

export const user = pgTable("user", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	name: text(),
	email: text().notNull(),
	emailVerified: timestamp({ mode: 'string' }),
	image: text(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow(),
	password: text(),
}, (table) => [
	uniqueIndex("user_email_lower_unique").using("btree", sql`lower(email)`),
]);

export const promoUsages = pgTable("promo_usages", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	appId: uuid("app_id").notNull(),
	promoId: uuid("promo_id").notNull(),
	orderId: uuid("order_id").notNull(),
	customerId: uuid("customer_id"),
	discountAmount: numeric("discount_amount", { precision: 15, scale:  2 }).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow(),
}, (table) => [
	index("promo_usages_promo_customer_idx").using("btree", table.promoId.asc().nullsLast().op("uuid_ops"), table.customerId.asc().nullsLast().op("uuid_ops")),
	foreignKey({
			columns: [table.appId],
			foreignColumns: [apps.id],
			name: "promo_usages_app_id_apps_id_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.promoId],
			foreignColumns: [promos.id],
			name: "promo_usages_promo_id_promos_id_fk"
		}),
	foreignKey({
			columns: [table.orderId],
			foreignColumns: [orders.id],
			name: "promo_usages_order_id_orders_id_fk"
		}),
	foreignKey({
			columns: [table.customerId],
			foreignColumns: [customers.id],
			name: "promo_usages_customer_id_customers_id_fk"
		}),
]);

export const auditLogs = pgTable("audit_logs", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	appId: uuid("app_id"),
	userId: uuid("user_id"),
	action: auditAction().notNull(),
	entity: varchar({ length: 100 }).notNull(),
	entityId: uuid("entity_id"),
	before: jsonb(),
	after: jsonb(),
	ipAddress: varchar("ip_address", { length: 45 }),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow(),
	actorType: varchar("actor_type", { length: 10 }).default('SYSTEM').notNull(),
	apiKeyId: uuid("api_key_id"),
	teamMemberId: uuid("team_member_id"),
}, (table) => [
	index("audit_logs_app_created_idx").using("btree", table.appId.asc().nullsLast().op("timestamptz_ops"), table.createdAt.asc().nullsLast().op("timestamptz_ops")),
	foreignKey({
			columns: [table.appId],
			foreignColumns: [apps.id],
			name: "audit_logs_app_id_apps_id_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [user.id],
			name: "audit_logs_user_id_user_id_fk"
		}),
	foreignKey({
			columns: [table.apiKeyId],
			foreignColumns: [apiKeys.id],
			name: "audit_logs_api_key_id_api_keys_id_fk"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.teamMemberId],
			foreignColumns: [teamMembers.id],
			name: "audit_logs_team_member_id_team_members_id_fk"
		}).onDelete("set null"),
]);

export const customers = pgTable("customers", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	appId: uuid("app_id").notNull(),
	name: text().notNull(),
	phone: varchar({ length: 20 }),
	email: text(),
	gender: gender(),
	birthDate: timestamp("birth_date", { mode: 'string' }),
	addressDetail: text("address_detail"),
	village: varchar({ length: 100 }),
	district: varchar({ length: 100 }),
	city: varchar({ length: 100 }),
	province: varchar({ length: 100 }),
	postalCode: varchar("postal_code", { length: 10 }),
	notes: text(),
	tags: jsonb(),
	metadata: jsonb(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow(),
	loyaltyPoints: integer("loyalty_points").default(0).notNull(),
	userId: uuid("user_id"),
}, (table) => [
	uniqueIndex("customers_app_phone_unique").using("btree", table.appId.asc().nullsLast().op("text_ops"), table.phone.asc().nullsLast().op("uuid_ops")),
	uniqueIndex("customers_user_app_unique").using("btree", table.appId.asc().nullsLast().op("uuid_ops"), table.userId.asc().nullsLast().op("uuid_ops")),
	foreignKey({
			columns: [table.appId],
			foreignColumns: [apps.id],
			name: "customers_app_id_apps_id_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [user.id],
			name: "customers_user_id_user_id_fk"
		}).onDelete("set null"),
]);

export const appSettings = pgTable("app_settings", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	appId: uuid("app_id").notNull(),
	key: varchar({ length: 100 }).notNull(),
	value: jsonb().notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow(),
}, (table) => [
	uniqueIndex("app_settings_app_key_unique").using("btree", table.appId.asc().nullsLast().op("text_ops"), table.key.asc().nullsLast().op("text_ops")),
	foreignKey({
			columns: [table.appId],
			foreignColumns: [apps.id],
			name: "app_settings_app_id_apps_id_fk"
		}).onDelete("cascade"),
]);

export const items = pgTable("items", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	appId: uuid("app_id").notNull(),
	name: text().notNull(),
	sku: text(),
	price: numeric({ precision: 15, scale:  2 }).notNull(),
	cogs: numeric({ precision: 15, scale:  2 }).default('0'),
	category: text(),
	isActive: boolean("is_active").default(true),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow(),
	metadata: jsonb(),
	type: itemType().default('SERVICE').notNull(),
	unit: varchar({ length: 20 }),
}, (table) => [
	foreignKey({
			columns: [table.appId],
			foreignColumns: [apps.id],
			name: "items_app_id_apps_id_fk"
		}).onDelete("cascade"),
]);

export const rawMaterials = pgTable("raw_materials", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	appId: uuid("app_id").notNull(),
	name: text().notNull(),
	unit: varchar({ length: 20 }),
	category: varchar({ length: 100 }),
	isActive: boolean("is_active").default(true).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow(),
}, (table) => [
	foreignKey({
			columns: [table.appId],
			foreignColumns: [apps.id],
			name: "raw_materials_app_id_apps_id_fk"
		}).onDelete("cascade"),
]);

export const transactionItems = pgTable("transaction_items", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	transactionId: uuid("transaction_id").notNull(),
	rawMaterialId: uuid("raw_material_id"),
	itemName: text("item_name").notNull(),
	qty: numeric({ precision: 10, scale:  2 }).notNull(),
	unit: varchar({ length: 20 }),
	price: numeric({ precision: 15, scale:  2 }).notNull(),
	subtotal: numeric({ precision: 15, scale:  2 }).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow(),
}, (table) => [
	index("transaction_items_tx_idx").using("btree", table.transactionId.asc().nullsLast().op("uuid_ops")),
	foreignKey({
			columns: [table.transactionId],
			foreignColumns: [transactions.id],
			name: "transaction_items_transaction_id_transactions_id_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.rawMaterialId],
			foreignColumns: [rawMaterials.id],
			name: "transaction_items_raw_material_id_raw_materials_id_fk"
		}),
]);

export const assets = pgTable("assets", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	appId: uuid("app_id").notNull(),
	name: varchar({ length: 255 }).notNull(),
	purchaseCost: numeric("purchase_cost", { precision: 15, scale:  2 }).notNull(),
	purchaseDate: timestamp("purchase_date", { withTimezone: true, mode: 'string' }).notNull(),
	usefulLifeMonths: integer("useful_life_months").notNull(),
	salvageValue: numeric("salvage_value", { precision: 15, scale:  2 }).default('0').notNull(),
	linkedTransactionIds: jsonb("linked_transaction_ids").default([]),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow(),
	deletedAt: timestamp("deleted_at", { withTimezone: true, mode: 'string' }),
}, (table) => [
	foreignKey({
			columns: [table.appId],
			foreignColumns: [apps.id],
			name: "assets_app_id_apps_id_fk"
		}).onDelete("cascade"),
]);

export const appSubmissions = pgTable("app_submissions", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	userId: uuid("user_id").notNull(),
	businessName: varchar("business_name", { length: 255 }).notNull(),
	businessType: businessType("business_type"),
	shortDescription: text("short_description"),
	status: submissionStatus().default('PENDING').notNull(),
	reviewedBy: uuid("reviewed_by"),
	reviewedAt: timestamp("reviewed_at", { withTimezone: true, mode: 'string' }),
	rejectionReason: text("rejection_reason"),
	resultingAppId: uuid("resulting_app_id"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow(),
}, (table) => [
	foreignKey({
			columns: [table.userId],
			foreignColumns: [user.id],
			name: "app_submissions_user_id_user_id_fk"
		}),
	foreignKey({
			columns: [table.reviewedBy],
			foreignColumns: [user.id],
			name: "app_submissions_reviewed_by_user_id_fk"
		}),
	foreignKey({
			columns: [table.resultingAppId],
			foreignColumns: [apps.id],
			name: "app_submissions_resulting_app_id_apps_id_fk"
		}),
]);

export const productFeedback = pgTable("product_feedback", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	appId: uuid("app_id"),
	target: feedbackTarget().notNull(),
	source: feedbackSource().default('APP').notNull(),
	submittedBy: uuid("submitted_by"),
	submittedEmailRaw: varchar("submitted_email_raw", { length: 255 }),
	submittedRole: varchar("submitted_role", { length: 20 }).notNull(),
	ratings: jsonb().default({}),
	message: text(),
	status: feedbackStatus().default('OPEN').notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow(),
}, (table) => [
	index("product_feedback_app_idx").using("btree", table.appId.asc().nullsLast().op("uuid_ops")),
	index("product_feedback_target_idx").using("btree", table.target.asc().nullsLast().op("enum_ops")),
	foreignKey({
			columns: [table.appId],
			foreignColumns: [apps.id],
			name: "product_feedback_app_id_apps_id_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.submittedBy],
			foreignColumns: [user.id],
			name: "product_feedback_submitted_by_user_id_fk"
		}),
]);

export const apiKeys = pgTable("api_keys", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	appId: uuid("app_id").notNull(),
	label: varchar({ length: 100 }).notNull(),
	key: varchar({ length: 255 }),
	isActive: boolean("is_active").default(true).notNull(),
	lastUsedAt: timestamp("last_used_at", { withTimezone: true, mode: 'string' }),
	revokedAt: timestamp("revoked_at", { withTimezone: true, mode: 'string' }),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow(),
	keyHash: varchar("key_hash", { length: 64 }).notNull(),
	keyPrefix: varchar("key_prefix", { length: 16 }).notNull(),
	role: varchar({ length: 20 }),
}, (table) => [
	foreignKey({
			columns: [table.appId],
			foreignColumns: [apps.id],
			name: "api_keys_app_id_apps_id_fk"
		}).onDelete("cascade"),
	unique("api_keys_key_unique").on(table.key),
	unique("api_keys_key_hash_unique").on(table.keyHash),
]);

export const promos = pgTable("promos", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	appId: uuid("app_id").notNull(),
	name: text().notNull(),
	code: varchar({ length: 50 }),
	type: promoType().notNull(),
	value: numeric({ precision: 15, scale:  2 }).notNull(),
	minOrder: numeric("min_order", { precision: 15, scale:  2 }),
	maxDiscount: numeric("max_discount", { precision: 15, scale:  2 }),
	scope: promoScope().default('ALL').notNull(),
	itemIds: jsonb("item_ids"),
	customerIds: jsonb("customer_ids"),
	isActive: boolean("is_active").default(true).notNull(),
	startDate: timestamp("start_date", { withTimezone: true, mode: 'string' }),
	endDate: timestamp("end_date", { withTimezone: true, mode: 'string' }),
	usageLimit: integer("usage_limit"),
	usageCount: integer("usage_count").default(0).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow(),
	maxUsagePerCustomer: integer("max_usage_per_customer"),
}, (table) => [
	foreignKey({
			columns: [table.appId],
			foreignColumns: [apps.id],
			name: "promos_app_id_apps_id_fk"
		}).onDelete("cascade"),
]);

export const appInvites = pgTable("app_invites", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	appId: uuid("app_id").notNull(),
	email: varchar({ length: 255 }).notNull(),
	role: userRole().default('STAFF').notNull(),
	invitedBy: uuid("invited_by"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow(),
}, (table) => [
	uniqueIndex("app_invites_app_email_unique").using("btree", table.appId.asc().nullsLast().op("text_ops"), table.email.asc().nullsLast().op("text_ops")),
	foreignKey({
			columns: [table.appId],
			foreignColumns: [apps.id],
			name: "app_invites_app_id_apps_id_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.invitedBy],
			foreignColumns: [user.id],
			name: "app_invites_invited_by_user_id_fk"
		}),
]);

export const attachments = pgTable("attachments", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	appId: uuid("app_id").notNull(),
	uploadedBy: uuid("uploaded_by").notNull(),
	fileName: text("file_name").notNull(),
	originalName: text("original_name").notNull(),
	mimeType: varchar("mime_type", { length: 100 }).notNull(),
	fileSize: integer("file_size").notNull(),
	storagePath: text("storage_path").notNull(),
	note: text(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow(),
}, (table) => [
	foreignKey({
			columns: [table.appId],
			foreignColumns: [apps.id],
			name: "attachments_app_id_apps_id_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.uploadedBy],
			foreignColumns: [user.id],
			name: "attachments_uploaded_by_user_id_fk"
		}),
]);

export const teamMembers = pgTable("team_members", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	appId: uuid("app_id").notNull(),
	name: text().notNull(),
	phone: varchar({ length: 20 }),
	userId: uuid("user_id"),
	isActive: boolean("is_active").default(true).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow(),
}, (table) => [
	foreignKey({
			columns: [table.appId],
			foreignColumns: [apps.id],
			name: "team_members_app_id_apps_id_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [user.id],
			name: "team_members_user_id_user_id_fk"
		}),
]);

export const channelLinkCodes = pgTable("channel_link_codes", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	appId: uuid("app_id").notNull(),
	channel: varchar({ length: 50 }).notNull(),
	code: varchar({ length: 20 }).notNull(),
	expiresAt: timestamp("expires_at", { withTimezone: true, mode: 'string' }).notNull(),
	consumedAt: timestamp("consumed_at", { withTimezone: true, mode: 'string' }),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow(),
}, (table) => [
	uniqueIndex("channel_link_codes_code_unique").using("btree", table.code.asc().nullsLast().op("text_ops")),
	foreignKey({
			columns: [table.appId],
			foreignColumns: [apps.id],
			name: "channel_link_codes_app_id_apps_id_fk"
		}).onDelete("cascade"),
]);

export const cashClosings = pgTable("cash_closings", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	appId: uuid("app_id").notNull(),
	periodStart: timestamp("period_start", { withTimezone: true, mode: 'string' }).notNull(),
	periodEnd: timestamp("period_end", { withTimezone: true, mode: 'string' }).notNull(),
	createdBy: uuid("created_by"),
	teamMemberId: uuid("team_member_id"),
	lines: jsonb().notNull(),
	totalExpected: numeric("total_expected", { precision: 15, scale:  2 }).notNull(),
	totalActual: numeric("total_actual", { precision: 15, scale:  2 }).notNull(),
	totalDiff: numeric("total_diff", { precision: 15, scale:  2 }).notNull(),
	note: text(),
	hasOverrideAfterLock: boolean("has_override_after_lock").default(false).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow(),
}, (table) => [
	index("cash_closings_app_period_idx").using("btree", table.appId.asc().nullsLast().op("uuid_ops"), table.periodStart.asc().nullsLast().op("timestamptz_ops"), table.periodEnd.asc().nullsLast().op("uuid_ops")),
	foreignKey({
			columns: [table.appId],
			foreignColumns: [apps.id],
			name: "cash_closings_app_id_apps_id_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.createdBy],
			foreignColumns: [user.id],
			name: "cash_closings_created_by_user_id_fk"
		}),
	foreignKey({
			columns: [table.teamMemberId],
			foreignColumns: [teamMembers.id],
			name: "cash_closings_team_member_id_team_members_id_fk"
		}),
]);

export const refreshToken = pgTable("refresh_token", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	userId: uuid("user_id").notNull(),
	token: text().notNull(),
	expiresAt: timestamp("expires_at", { withTimezone: true, mode: 'string' }).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow(),
}, (table) => [
	foreignKey({
			columns: [table.userId],
			foreignColumns: [user.id],
			name: "refresh_token_user_id_user_id_fk"
		}).onDelete("cascade"),
	unique("refresh_token_token_unique").on(table.token),
]);

export const trackingWords = pgTable("tracking_words", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	word: varchar({ length: 30 }).notNull(),
	language: varchar({ length: 5 }).notNull(),
	isActive: boolean("is_active").default(true).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow(),
}, (table) => [
	unique("tracking_words_word_unique").on(table.word),
]);

export const orders = pgTable("orders", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	appId: uuid("app_id").notNull(),
	orderNumber: varchar("order_number", { length: 100 }).notNull(),
	totalAmount: numeric("total_amount", { precision: 15, scale:  2 }).notNull(),
	totalCogs: numeric("total_cogs", { precision: 15, scale:  2 }).default('0'),
	paymentMethod: varchar("payment_method", { length: 100 }),
	status: orderStatus().default('RECEIVED').notNull(),
	metadata: jsonb(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow(),
	handledBy: uuid("handled_by"),
	customerId: uuid("customer_id"),
	dueDate: timestamp("due_date", { withTimezone: true, mode: 'string' }),
	promoId: uuid("promo_id"),
	discountAmount: numeric("discount_amount", { precision: 15, scale:  2 }).default('0'),
	finalAmount: numeric("final_amount", { precision: 15, scale:  2 }),
	paymentStatus: paymentStatus("payment_status").default('PAID').notNull(),
	paidAt: timestamp("paid_at", { withTimezone: true, mode: 'string' }),
	teamMemberId: uuid("team_member_id"),
	trackingToken: varchar("tracking_token", { length: 40 }),
}, (table) => [
	index("orders_app_created_idx").using("btree", table.appId.asc().nullsLast().op("timestamptz_ops"), table.createdAt.asc().nullsLast().op("timestamptz_ops")),
	foreignKey({
			columns: [table.appId],
			foreignColumns: [apps.id],
			name: "orders_app_id_apps_id_fk"
		}),
	foreignKey({
			columns: [table.handledBy],
			foreignColumns: [user.id],
			name: "orders_handled_by_user_id_fk"
		}),
	foreignKey({
			columns: [table.customerId],
			foreignColumns: [customers.id],
			name: "orders_customer_id_customers_id_fk"
		}),
	foreignKey({
			columns: [table.promoId],
			foreignColumns: [promos.id],
			name: "orders_promo_id_promos_id_fk"
		}),
	foreignKey({
			columns: [table.teamMemberId],
			foreignColumns: [teamMembers.id],
			name: "orders_team_member_id_team_members_id_fk"
		}),
	unique("orders_tracking_token_unique").on(table.trackingToken),
]);

export const pushSubscriptions = pgTable("push_subscriptions", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	orderId: uuid("order_id").notNull(),
	endpoint: text().notNull(),
	p256Dh: text().notNull(),
	authKey: text("auth_key").notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow(),
}, (table) => [
	foreignKey({
			columns: [table.orderId],
			foreignColumns: [orders.id],
			name: "push_subscriptions_order_id_orders_id_fk"
		}).onDelete("cascade"),
	unique("push_subscriptions_endpoint_unique").on(table.endpoint),
]);

export const account = pgTable("account", {
	userId: uuid().notNull(),
	type: text().notNull(),
	provider: text().notNull(),
	providerAccountId: text().notNull(),
	refreshToken: text("refresh_token"),
	accessToken: text("access_token"),
	expiresAt: integer("expires_at"),
	tokenType: text("token_type"),
	scope: text(),
	idToken: text("id_token"),
	sessionState: text("session_state"),
}, (table) => [
	foreignKey({
			columns: [table.userId],
			foreignColumns: [user.id],
			name: "account_userId_user_id_fk"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.provider, table.providerAccountId], name: "account_provider_providerAccountId_pk"}),
]);
