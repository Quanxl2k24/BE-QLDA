import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { PrismaService } from '@/database/prisma/prisma.services';
import { OrderRepository } from '../../domain/repositories/order.repository';

const ONLINE_METHODS = ['VNPAY', 'MOMO', 'BANK_TRANSFER'];
const EXPIRE_MINUTES = 30;
const CHECK_INTERVAL_MS = 5 * 60 * 1000;

@Injectable()
export class ExpirePendingOrdersUseCase
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(ExpirePendingOrdersUseCase.name);
  private timer: NodeJS.Timeout | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly orderRepository: OrderRepository,
  ) {}

  onModuleInit() {
    this.timer = setInterval(() => {
      this.execute().catch((err) => {
        this.logger.error('Lỗi khi tự động hủy đơn quá hạn thanh toán', err);
      });
    }, CHECK_INTERVAL_MS);

    if (typeof this.timer.unref === 'function') {
      this.timer.unref();
    }
  }

  onModuleDestroy() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  async execute(expireMinutes = EXPIRE_MINUTES): Promise<{
    expiredCount: number;
    expiredOrderCodes: string[];
  }> {
    const cutoff = new Date(Date.now() - expireMinutes * 60 * 1000);

    const expiredOrders = await this.prisma.order.findMany({
      where: {
        status: 'PENDING',
        createdAt: { lt: cutoff },
        payment: {
          method: { in: ONLINE_METHODS },
          status: { in: ['PENDING', 'FAILED'] },
        },
      },
      select: { id: true, orderCode: true },
    });

    const expiredOrderCodes: string[] = [];

    for (const order of expiredOrders) {
      try {
        await this.orderRepository.cancelOrder(
          order.id,
          undefined,
          `Tự động hủy do quá hạn thanh toán trực tuyến (${expireMinutes} phút)`,
        );
        await this.prisma.payment.updateMany({
          where: { orderId: order.id, status: 'PENDING' },
          data: { status: 'FAILED' },
        });
        expiredOrderCodes.push(order.orderCode);
      } catch (err) {
        this.logger.warn(
          `Không thể tự động hủy đơn ${order.orderCode}: ${err}`,
        );
      }
    }

    if (expiredOrderCodes.length > 0) {
      this.logger.log(
        `Đã tự động hủy ${expiredOrderCodes.length} đơn quá hạn: ${expiredOrderCodes.join(', ')}`,
      );
    }

    return {
      expiredCount: expiredOrderCodes.length,
      expiredOrderCodes,
    };
  }
}
