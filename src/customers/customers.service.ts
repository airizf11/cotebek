// cotebek/src/customers/customers.service.ts
import {
  Inject,
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { QueryCustomerDto } from './dto/query-customer.dto';
import { DRIZZLE } from '../database/database.module';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../database/schema';
import { eq, and, or, ilike, sql, count } from 'drizzle-orm';
import { paginate } from '../common/utils/paginate.util';
import { AuditService } from 'src/common/services/audit.service';
import { AUDIT_ACTIONS } from 'src/common/constants/enums.constant';

@Injectable()
export class CustomersService {
  constructor(
    @Inject(DRIZZLE) private db: NodePgDatabase<typeof schema>,
    private auditService: AuditService,
  ) {}

  async create(
    appId: string,
    dto: CreateCustomerDto,
    userId?: string | null,
    ipAddress?: string | null,
  ) {
    if (dto.phone) {
      // Check duplicate phone per appId
      const existing = await this.db
        .select()
        .from(schema.customers)
        .where(
          and(
            eq(schema.customers.appId, appId),
            eq(schema.customers.phone, dto.phone),
          ),
        )
        .limit(1);

      if (existing[0]) {
        throw new ConflictException(
          `Customer with phone ${dto.phone} already exists.`,
        );
      }
    }

    let newCustomer;
    try {
      newCustomer = await this.db
        .insert(schema.customers)
        .values({
          appId,
          name: dto.name,
          phone: dto.phone ?? null,
          email: dto.email,
          gender: dto.gender,
          birthDate: dto.birthDate,
          addressDetail: dto.addressDetail,
          village: dto.village,
          district: dto.district,
          city: dto.city,
          province: dto.province,
          postalCode: dto.postalCode,
          notes: dto.notes,
          tags: dto.tags ?? [],
        })
        .returning();
    } catch (err: any) {
      if (err.code === '23505') {
        throw new ConflictException(
          `Customer with phone ${dto.phone} already exists.`,
        );
      }
      throw err;
    }

    await this.auditService.log({
      appId,
      userId: userId ?? null,
      action: AUDIT_ACTIONS.CREATE_CUSTOMER,
      entity: 'customers',
      entityId: newCustomer[0].id,
      after: {
        name: dto.name,
        phone: dto.phone,
        email: dto.email ?? null,
        city: dto.city ?? null,
      },
      ipAddress: ipAddress ?? null,
    });

    return {
      message: 'Customer successfully added.',
      data: newCustomer[0],
    };
  }

  async findAll(appId: string, query: QueryCustomerDto) {
    // const { page = 1, limit = 20, offset, search, city, district, tag } = query;
    const {
      page = 1,
      limit = 20,
      offset,
      search,
      nameStartsWith,
      gender,
      city,
      district,
      tag,
      sortBy = 'name_asc',
    } = query;

    const filters = [eq(schema.customers.appId, appId)];

    if (gender) {
      filters.push(eq(schema.customers.gender, gender));
    }

    let sortOrder = sql`${schema.customers.name} ASC`;
    if (sortBy === 'name_desc') sortOrder = sql`${schema.customers.name} DESC`;
    if (sortBy === 'created_at_desc')
      sortOrder = sql`${schema.customers.createdAt} DESC`;

    // Search by name or phone
    if (search) {
      filters.push(
        or(
          ilike(schema.customers.name, `%${search}%`),
          ilike(schema.customers.phone, `%${search}%`),
        ) as any,
      );
    }

    // awalan
    if (nameStartsWith) {
      filters.push(ilike(schema.customers.name, `${nameStartsWith}%`));
    }

    if (city) filters.push(ilike(schema.customers.city, `%${city}%`));
    if (district)
      filters.push(ilike(schema.customers.district, `%${district}%`));

    // Filter by tag — jsonb array contains
    if (tag) {
      filters.push(
        sql`${schema.customers.tags} @> ${JSON.stringify([tag])}::jsonb` as any,
      );
    }

    const [customers, [{ total }]] = await Promise.all([
      this.db
        .select()
        .from(schema.customers)
        .where(and(...filters))
        .limit(limit)
        .offset(offset)
        // .orderBy(schema.customers.name),
        .orderBy(sortOrder),

      this.db
        .select({ total: count() })
        .from(schema.customers)
        .where(and(...filters)),
    ]);

    return {
      message: 'Customer list successfully retrieved.',
      ...paginate(customers, Number(total), page, limit),
    };
  }

  async findOne(appId: string, id: string) {
    const customer = await this.db
      .select()
      .from(schema.customers)
      .where(
        and(eq(schema.customers.id, id), eq(schema.customers.appId, appId)),
      )
      .limit(1);

    if (!customer[0]) throw new NotFoundException('Customer not found.');

    // Get order history — last 10
    const orderHistory = await this.db
      .select({
        id: schema.orders.id,
        orderNumber: schema.orders.orderNumber,
        totalAmount: schema.orders.totalAmount,
        status: schema.orders.status,
        dueDate: schema.orders.dueDate,
        createdAt: schema.orders.createdAt,
      })
      .from(schema.orders)
      .where(eq(schema.orders.customerId, id))
      .orderBy(sql`${schema.orders.createdAt} DESC`)
      .limit(10);

    return {
      message: 'Customer detail successfully retrieved.',
      data: {
        ...customer[0],
        orderHistory: orderHistory.map((o) => ({
          ...o,
          totalAmount: Number(o.totalAmount),
        })),
      },
    };
  }

  async update(
    appId: string,
    id: string,
    dto: UpdateCustomerDto,
    userId?: string | null,
    ipAddress?: string | null,
  ) {
    // If phone is being updated, check for duplicate
    if (dto.phone) {
      const existing = await this.db
        .select()
        .from(schema.customers)
        .where(
          and(
            eq(schema.customers.appId, appId),
            eq(schema.customers.phone, dto.phone),
          ),
        )
        .limit(1);

      if (existing[0] && existing[0].id !== id) {
        throw new ConflictException(
          `Phone ${dto.phone} is already used by another customer.`,
        );
      }
    }

    const updateData = Object.fromEntries(
      Object.entries(dto).filter(([_, v]) => v !== undefined),
    ) as Partial<typeof dto>;

    if (Object.keys(updateData).length === 0) {
      throw new BadRequestException('No fields to update.');
    }

    // ← ambil state sebelumnya
    const beforeData = await this.findOne(appId, id);

    const updated = await this.db
      .update(schema.customers)
      .set(updateData)
      .where(
        and(eq(schema.customers.id, id), eq(schema.customers.appId, appId)),
      )
      .returning();

    if (!updated[0]) throw new NotFoundException('Customer not found.');

    await this.auditService.log({
      appId,
      userId: userId ?? null,
      action: AUDIT_ACTIONS.UPDATE_CUSTOMER,
      entity: 'customers',
      entityId: id,
      before: beforeData.data as Record<string, unknown>,
      after: updated[0] as unknown as Record<string, unknown>,
      ipAddress: ipAddress ?? null,
    });

    return { message: 'Customer successfully updated.', data: updated[0] };
  }

  async findByPhone(appId: string, phone: string) {
    const customer = await this.db
      .select()
      .from(schema.customers)
      .where(
        and(
          eq(schema.customers.appId, appId),
          eq(schema.customers.phone, phone),
        ),
      )
      .limit(1);

    if (!customer[0]) throw new NotFoundException('Customer not found.');

    return { message: 'Customer found.', data: customer[0] };
  }

  async remove(
    appId: string,
    id: string,
    userId?: string | null,
    ipAddress?: string | null,
  ) {
    const existing = await this.findOne(appId, id);

    try {
      const deleted = await this.db
        .delete(schema.customers)
        .where(
          and(eq(schema.customers.id, id), eq(schema.customers.appId, appId)),
        )
        .returning();

      if (!deleted[0]) throw new NotFoundException('Customer not found.');

      await this.auditService.log({
        appId,
        userId: userId ?? null,
        action: AUDIT_ACTIONS.DELETE_CUSTOMER,
        entity: 'customers',
        entityId: id,
        before: existing.data as Record<string, unknown>,
        after: null,
        ipAddress: ipAddress ?? null,
      });

      return { message: 'Customer successfully deleted.' };
    } catch (err: any) {
      if (err.code === '23503') {
        throw new ConflictException(
          'Customer still has order history, cannot be deleted.',
        );
      }
      throw err;
    }
  }

  async getDemographics(appId: string) {
    const rows = await this.db
      .select({
        gender: schema.customers.gender,
        city: schema.customers.city,
        birthDate: schema.customers.birthDate,
      })
      .from(schema.customers)
      .where(eq(schema.customers.appId, appId));

    // Gender breakdown
    const genderBreakdown: Record<string, number> = {
      MALE: 0,
      FEMALE: 0,
      OTHER: 0,
      UNSPECIFIED: 0,
    };
    rows.forEach((r) => {
      genderBreakdown[r.gender ?? 'UNSPECIFIED']++;
    });

    // Top cities
    const cityCounts = new Map<string, number>();
    let noCityCount = 0;
    rows.forEach((r) => {
      if (!r.city) {
        noCityCount++;
        return;
      }
      cityCounts.set(r.city, (cityCounts.get(r.city) ?? 0) + 1);
    });
    const sortedCities = [...cityCounts.entries()].sort((a, b) => b[1] - a[1]);
    const topCities = sortedCities
      .slice(0, 10)
      .map(([city, count]) => ({ city, count }));
    const otherCitiesCount = sortedCities
      .slice(10)
      .reduce((sum, [, c]) => sum + c, 0);
    if (otherCitiesCount > 0)
      topCities.push({ city: 'Lainnya', count: otherCitiesCount });
    if (noCityCount > 0)
      topCities.push({ city: 'Tidak diisi', count: noCityCount });

    // Age brackets
    const ageBrackets: Record<string, number> = {
      '<18': 0,
      '18-25': 0,
      '26-35': 0,
      '36-45': 0,
      '46+': 0,
      unknown: 0,
    };
    const now = new Date();
    rows.forEach((r) => {
      if (!r.birthDate) {
        ageBrackets.unknown++;
        return;
      }
      const age = now.getFullYear() - r.birthDate.getFullYear();
      if (age < 18) ageBrackets['<18']++;
      else if (age <= 25) ageBrackets['18-25']++;
      else if (age <= 35) ageBrackets['26-35']++;
      else if (age <= 45) ageBrackets['36-45']++;
      else ageBrackets['46+']++;
    });

    return {
      message: 'Customer demographics retrieved.',
      data: {
        totalCustomers: rows.length,
        genderBreakdown,
        topCities,
        ageBrackets,
      },
    };
  }
}
