import { relations } from "drizzle-orm/relations";
import { orders, orderItems, items, user, session, userApps, apps, docCounters, transactions, teamMembers, promoUsages, promos, customers, auditLogs, apiKeys, appSettings, rawMaterials, transactionItems, assets, appSubmissions, productFeedback, appInvites, attachments, channelLinkCodes, cashClosings, refreshToken, pushSubscriptions, account } from "./schema";

export const orderItemsRelations = relations(orderItems, ({one}) => ({
	order: one(orders, {
		fields: [orderItems.orderId],
		references: [orders.id]
	}),
	item: one(items, {
		fields: [orderItems.itemId],
		references: [items.id]
	}),
}));

export const ordersRelations = relations(orders, ({one, many}) => ({
	orderItems: many(orderItems),
	promoUsages: many(promoUsages),
	app: one(apps, {
		fields: [orders.appId],
		references: [apps.id]
	}),
	user: one(user, {
		fields: [orders.handledBy],
		references: [user.id]
	}),
	customer: one(customers, {
		fields: [orders.customerId],
		references: [customers.id]
	}),
	promo: one(promos, {
		fields: [orders.promoId],
		references: [promos.id]
	}),
	teamMember: one(teamMembers, {
		fields: [orders.teamMemberId],
		references: [teamMembers.id]
	}),
	pushSubscriptions: many(pushSubscriptions),
}));

export const itemsRelations = relations(items, ({one, many}) => ({
	orderItems: many(orderItems),
	app: one(apps, {
		fields: [items.appId],
		references: [apps.id]
	}),
}));

export const sessionRelations = relations(session, ({one}) => ({
	user: one(user, {
		fields: [session.userId],
		references: [user.id]
	}),
}));

export const userRelations = relations(user, ({many}) => ({
	sessions: many(session),
	userApps: many(userApps),
	transactions: many(transactions),
	auditLogs: many(auditLogs),
	customers: many(customers),
	appSubmissions_userId: many(appSubmissions, {
		relationName: "appSubmissions_userId_user_id"
	}),
	appSubmissions_reviewedBy: many(appSubmissions, {
		relationName: "appSubmissions_reviewedBy_user_id"
	}),
	productFeedbacks: many(productFeedback),
	appInvites: many(appInvites),
	attachments: many(attachments),
	teamMembers: many(teamMembers),
	cashClosings: many(cashClosings),
	refreshTokens: many(refreshToken),
	orders: many(orders),
	accounts: many(account),
}));

export const userAppsRelations = relations(userApps, ({one}) => ({
	user: one(user, {
		fields: [userApps.userId],
		references: [user.id]
	}),
	app: one(apps, {
		fields: [userApps.appId],
		references: [apps.id]
	}),
}));

export const appsRelations = relations(apps, ({many}) => ({
	userApps: many(userApps),
	docCounters: many(docCounters),
	transactions: many(transactions),
	promoUsages: many(promoUsages),
	auditLogs: many(auditLogs),
	customers: many(customers),
	appSettings: many(appSettings),
	items: many(items),
	rawMaterials: many(rawMaterials),
	assets: many(assets),
	appSubmissions: many(appSubmissions),
	productFeedbacks: many(productFeedback),
	apiKeys: many(apiKeys),
	promos: many(promos),
	appInvites: many(appInvites),
	attachments: many(attachments),
	teamMembers: many(teamMembers),
	channelLinkCodes: many(channelLinkCodes),
	cashClosings: many(cashClosings),
	orders: many(orders),
}));

export const docCountersRelations = relations(docCounters, ({one}) => ({
	app: one(apps, {
		fields: [docCounters.appId],
		references: [apps.id]
	}),
}));

export const transactionsRelations = relations(transactions, ({one, many}) => ({
	app: one(apps, {
		fields: [transactions.appId],
		references: [apps.id]
	}),
	teamMember: one(teamMembers, {
		fields: [transactions.teamMemberId],
		references: [teamMembers.id]
	}),
	user: one(user, {
		fields: [transactions.handledBy],
		references: [user.id]
	}),
	transactionItems: many(transactionItems),
}));

export const teamMembersRelations = relations(teamMembers, ({one, many}) => ({
	transactions: many(transactions),
	auditLogs: many(auditLogs),
	app: one(apps, {
		fields: [teamMembers.appId],
		references: [apps.id]
	}),
	user: one(user, {
		fields: [teamMembers.userId],
		references: [user.id]
	}),
	cashClosings: many(cashClosings),
	orders: many(orders),
}));

export const promoUsagesRelations = relations(promoUsages, ({one}) => ({
	app: one(apps, {
		fields: [promoUsages.appId],
		references: [apps.id]
	}),
	promo: one(promos, {
		fields: [promoUsages.promoId],
		references: [promos.id]
	}),
	order: one(orders, {
		fields: [promoUsages.orderId],
		references: [orders.id]
	}),
	customer: one(customers, {
		fields: [promoUsages.customerId],
		references: [customers.id]
	}),
}));

export const promosRelations = relations(promos, ({one, many}) => ({
	promoUsages: many(promoUsages),
	app: one(apps, {
		fields: [promos.appId],
		references: [apps.id]
	}),
	orders: many(orders),
}));

export const customersRelations = relations(customers, ({one, many}) => ({
	promoUsages: many(promoUsages),
	app: one(apps, {
		fields: [customers.appId],
		references: [apps.id]
	}),
	user: one(user, {
		fields: [customers.userId],
		references: [user.id]
	}),
	orders: many(orders),
}));

export const auditLogsRelations = relations(auditLogs, ({one}) => ({
	app: one(apps, {
		fields: [auditLogs.appId],
		references: [apps.id]
	}),
	user: one(user, {
		fields: [auditLogs.userId],
		references: [user.id]
	}),
	apiKey: one(apiKeys, {
		fields: [auditLogs.apiKeyId],
		references: [apiKeys.id]
	}),
	teamMember: one(teamMembers, {
		fields: [auditLogs.teamMemberId],
		references: [teamMembers.id]
	}),
}));

export const apiKeysRelations = relations(apiKeys, ({one, many}) => ({
	auditLogs: many(auditLogs),
	app: one(apps, {
		fields: [apiKeys.appId],
		references: [apps.id]
	}),
}));

export const appSettingsRelations = relations(appSettings, ({one}) => ({
	app: one(apps, {
		fields: [appSettings.appId],
		references: [apps.id]
	}),
}));

export const rawMaterialsRelations = relations(rawMaterials, ({one, many}) => ({
	app: one(apps, {
		fields: [rawMaterials.appId],
		references: [apps.id]
	}),
	transactionItems: many(transactionItems),
}));

export const transactionItemsRelations = relations(transactionItems, ({one}) => ({
	transaction: one(transactions, {
		fields: [transactionItems.transactionId],
		references: [transactions.id]
	}),
	rawMaterial: one(rawMaterials, {
		fields: [transactionItems.rawMaterialId],
		references: [rawMaterials.id]
	}),
}));

export const assetsRelations = relations(assets, ({one}) => ({
	app: one(apps, {
		fields: [assets.appId],
		references: [apps.id]
	}),
}));

export const appSubmissionsRelations = relations(appSubmissions, ({one}) => ({
	user_userId: one(user, {
		fields: [appSubmissions.userId],
		references: [user.id],
		relationName: "appSubmissions_userId_user_id"
	}),
	user_reviewedBy: one(user, {
		fields: [appSubmissions.reviewedBy],
		references: [user.id],
		relationName: "appSubmissions_reviewedBy_user_id"
	}),
	app: one(apps, {
		fields: [appSubmissions.resultingAppId],
		references: [apps.id]
	}),
}));

export const productFeedbackRelations = relations(productFeedback, ({one}) => ({
	app: one(apps, {
		fields: [productFeedback.appId],
		references: [apps.id]
	}),
	user: one(user, {
		fields: [productFeedback.submittedBy],
		references: [user.id]
	}),
}));

export const appInvitesRelations = relations(appInvites, ({one}) => ({
	app: one(apps, {
		fields: [appInvites.appId],
		references: [apps.id]
	}),
	user: one(user, {
		fields: [appInvites.invitedBy],
		references: [user.id]
	}),
}));

export const attachmentsRelations = relations(attachments, ({one}) => ({
	app: one(apps, {
		fields: [attachments.appId],
		references: [apps.id]
	}),
	user: one(user, {
		fields: [attachments.uploadedBy],
		references: [user.id]
	}),
}));

export const channelLinkCodesRelations = relations(channelLinkCodes, ({one}) => ({
	app: one(apps, {
		fields: [channelLinkCodes.appId],
		references: [apps.id]
	}),
}));

export const cashClosingsRelations = relations(cashClosings, ({one}) => ({
	app: one(apps, {
		fields: [cashClosings.appId],
		references: [apps.id]
	}),
	user: one(user, {
		fields: [cashClosings.createdBy],
		references: [user.id]
	}),
	teamMember: one(teamMembers, {
		fields: [cashClosings.teamMemberId],
		references: [teamMembers.id]
	}),
}));

export const refreshTokenRelations = relations(refreshToken, ({one}) => ({
	user: one(user, {
		fields: [refreshToken.userId],
		references: [user.id]
	}),
}));

export const pushSubscriptionsRelations = relations(pushSubscriptions, ({one}) => ({
	order: one(orders, {
		fields: [pushSubscriptions.orderId],
		references: [orders.id]
	}),
}));

export const accountRelations = relations(account, ({one}) => ({
	user: one(user, {
		fields: [account.userId],
		references: [user.id]
	}),
}));