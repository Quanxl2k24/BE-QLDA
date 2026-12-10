import { Injectable } from '@nestjs/common';
import {
  IPaymentStrategy,
  PaymentProcessingResult,
  ProcessPaymentInput,
} from '../../domain/payment-strategy.interface';

@Injectable()
export class VnpayPaymentStrategy implements IPaymentStrategy {
  readonly method = 'VNPAY';

  async processPayment(
    input: ProcessPaymentInput,
  ): Promise<PaymentProcessingResult> {
    return {
      success: true,
      method: this.method,
      status: 'PENDING',
      transactionCode: `VNP-${input.orderCode}`,
      paymentUrl: `/payment/gateway?orderId=${input.orderId}&method=VNPAY`,
      message: 'Khởi tạo giao dịch VNPay thành công',
    };
  }
}
