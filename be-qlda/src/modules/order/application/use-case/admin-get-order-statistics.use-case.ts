import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '@/database/prisma/prisma.services';

export interface OrderStatisticsParams {
  fromDate?: Date;
  toDate?: Date;
  categoryId?: string;
}

function toVietnamDateKey(date: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

@Injectable()
export class AdminGetOrderStatisticsUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(params: OrderStatisticsParams) {
    const where: Prisma.OrderWhereInput = {};

    if (params.fromDate || params.toDate) {
      where.createdAt = {
        ...(params.fromDate ? { gte: params.fromDate } : {}),
        ...(params.toDate ? { lte: params.toDate } : {}),
      };
    }

    if (params.categoryId) {
      where.items = {
        some: {
          variant: {
            product: {
              categoryId: params.categoryId,
            },
          },
        },
      };
    }

    const orders = await this.prisma.order.findMany({
      where,
      select: {
        status: true,
        totalAmount: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'asc' },
    });

    let totalRevenue = 0;
    let deliveredRevenue = 0;
    const statusCounts: Record<string, number> = {};
    const dailyMap = new Map<string, { revenue: number; count: number }>();

    for (const o of orders) {
      statusCounts[o.status] = (statusCounts[o.status] ?? 0) + 1;

      if (o.status !== 'CANCELLED' && o.status !== 'REFUNDED') {
        const amount = Number(o.totalAmount);
        totalRevenue += amount;
        if (o.status === 'DELIVERED') {
          deliveredRevenue += amount;
        }

        const dateKey = toVietnamDateKey(o.createdAt);
        const prev = dailyMap.get(dateKey) ?? { revenue: 0, count: 0 };
        dailyMap.set(dateKey, {
          revenue: prev.revenue + amount,
          count: prev.count + 1,
        });
      }
    }

    const dailyChart = Array.from(dailyMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, val]) => ({
        date,
        revenue: val.revenue,
        count: val.count,
      }));

    return {
      totalOrders: orders.length,
      totalRevenue,
      deliveredRevenue,
      statusCounts,
      dailyChart,
    };
  }
}
