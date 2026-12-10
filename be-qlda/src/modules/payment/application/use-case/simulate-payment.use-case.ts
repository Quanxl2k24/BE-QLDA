import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@/database/prisma/prisma.services';
import {
  SimulatePaymentAction,
  SimulatePaymentDto,
} from '../../presentation/dto/simulate-payment.dto';

@Injectable()
export class SimulatePaymentUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(userId: string, dto: SimulatePaymentDto) {
    const order = await this.prisma.order.findUnique({
      where: { id: dto.orderId },
      include: { payment: true },
    });

    if (!order) {
      throw new NotFoundException('Không tìm thấy đơn hàng');
    }

    if (order.userId !== userId) {
      throw new ForbiddenException('Bạn không có quyền thanh toán đơn hàng này');
    }

    if (order.status === 'CANCELLED' || order.status === 'REFUNDED') {
      throw new BadRequestException(
        'Đơn hàng đã bị hủy hoặc hoàn tiền, không thể thanh toán',
      );
    }

    if (!order.payment) {
      throw new BadRequestException('Không tìm thấy thông tin thanh toán của đơn hàng');
    }

    if (order.payment.status === 'PAID') {
      throw new BadRequestException('Đơn hàng này đã được thanh toán trước đó');
    }

    const txCode = `${order.payment.method}-${order.orderCode}-${Date.now().toString().slice(-6)}`;

    if (dto.action === SimulatePaymentAction.SUCCESS) {
      const result = await this.prisma.$transaction(async (tx) => {
        await tx.paymentTransaction.create({
          data: {
            paymentId: order.payment!.id,
            provider: order.payment!.method,
            transactionId: txCode,
            amount: order.payment!.amount,
            status: 'SUCCESS',
            responseCode: '00',
            rawResponse: {
              simulated: true,
              message: 'Thanh toán trực tuyến thành công',
            },
          },
        });

        const updatedPayment = await tx.payment.update({
          where: { id: order.payment!.id },
          data: {
            status: 'PAID',
            transactionCode: txCode,
            paidAt: new Date(),
          },
        });

        let updatedOrderStatus = order.status;
        if (order.status === 'PENDING') {
          await tx.order.update({
            where: { id: order.id },
            data: { status: 'CONFIRMED' },
          });
          await tx.orderStatusHistory.create({
            data: {
              orderId: order.id,
              status: 'CONFIRMED',
              note: `Thanh toán trực tuyến thành công qua ${order.payment!.method} (${txCode})`,
              changedBy: userId,
            },
          });
          updatedOrderStatus = 'CONFIRMED';
        }

        return {
          success: true,
          orderId: order.id,
          orderCode: order.orderCode,
          orderStatus: updatedOrderStatus,
          paymentStatus: updatedPayment.status,
          transactionCode: updatedPayment.transactionCode,
          paidAt: updatedPayment.paidAt,
          message: 'Thanh toán trực tuyến thành công',
        };
      });

      return result;
    }

    // FAIL simulation
    const reason =
      dto.reason?.trim() || 'Giao dịch bị từ chối bởi cổng thanh toán';

    await this.prisma.$transaction(async (tx) => {
      await tx.paymentTransaction.create({
        data: {
          paymentId: order.payment!.id,
          provider: order.payment!.method,
          transactionId: txCode,
          amount: order.payment!.amount,
          status: 'FAILED',
          responseCode: '99',
          rawResponse: {
            simulated: true,
            reason,
          },
        },
      });

      await tx.payment.update({
        where: { id: order.payment!.id },
        data: {
          status: 'FAILED',
          transactionCode: txCode,
        },
      });
    });

    return {
      success: false,
      orderId: order.id,
      orderCode: order.orderCode,
      orderStatus: order.status,
      paymentStatus: 'FAILED',
      transactionCode: txCode,
      message: reason,
    };
  }
}
