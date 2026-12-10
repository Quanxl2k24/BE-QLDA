import { Injectable } from '@nestjs/common';
import {
  IPaymentStrategy,
  PaymentProcessingResult,
  ProcessPaymentInput,
} from '../../domain/payment-strategy.interface';

@Injectable()
export class MomoPaymentStrategy implements IPaymentStrategy {
  readonly method = 'MOMO';

  async processPayment(
    input: ProcessPaymentInput,
  ): Promise<PaymentProcessingResult> {
    return {
      success: true,
      method: this.method,
      status: 'PENDING',
      transactionCode: `MOMO-${input.orderCode}`,
      paymentUrl: `/payment/gateway?orderId=${input.orderId}&method=MOMO`,
      message: 'Khởi tạo giao dịch MoMo thành công',
    };
  }
}
