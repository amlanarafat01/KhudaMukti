import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { AuditLog } from './entities/audit-log.entity.js';

export type AuditedTable = 'food_listings' | 'claims' | 'deliveries' | 'reviews';

export interface AuditLogFilters {
  action?: string;
  entity?: string;
  search?: string;
}

@Injectable()
export class AuditLogsService {
  constructor(
    @InjectRepository(AuditLog)
    private readonly repository: Repository<AuditLog>,
    private readonly dataSource: DataSource,
  ) {}

  async list(page = 1, limit = 20, filters: AuditLogFilters = {}) {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(100, Math.max(1, limit));

    const qb = this.repository.createQueryBuilder('audit');

    if (filters.action?.trim()) {
      qb.andWhere('UPPER(audit.action) = UPPER(:action)', {
        action: filters.action.trim(),
      });
    }

    if (filters.entity?.trim()) {
      qb.andWhere('audit.entity = :entity', {
        entity: filters.entity.trim(),
      });
    }

    if (filters.search?.trim()) {
      const term = `%${filters.search.trim()}%`;
      qb.andWhere(
        '(audit.entity ILIKE :term OR audit.entityId ILIKE :term OR audit.userId ILIKE :term OR audit.ip ILIKE :term OR audit.action ILIKE :term)',
        { term },
      );
    }

    const [items, total] = await qb
      .orderBy('audit.createdAt', 'DESC')
      .skip((safePage - 1) * safeLimit)
      .take(safeLimit)
      .getManyAndCount();

    return {
      items,
      meta: {
        page: safePage,
        limit: safeLimit,
        total,
        pages: Math.ceil(total / safeLimit),
      },
    };
  }

  async snapshot(entity: AuditedTable, id: string | number) {
    const rows = await this.dataSource.query(
      `SELECT * FROM "${entity}" WHERE id = $1 LIMIT 1`,
      [id],
    );
    return rows[0] ?? null;
  }

  record(entry: Partial<AuditLog>) {
    return this.repository.save(this.repository.create(entry));
  }
}
