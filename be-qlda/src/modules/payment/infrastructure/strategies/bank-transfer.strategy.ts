import { Injectable } from '@nestjs/common';
import {
  IPaymentStrategy,
  PaymentProcessingResult,
  ProcessPaymentInput,
} from '../../domain/payment-strategy.interface';

@Injectable()
export class BankTransferPaymentStrategy implements IPaymentStrategy {
  readonly method = 'BANK_TRANSFER';

  async processPayment(
    input: ProcessPaymentInput,
  ): Promise<PaymentProcessingResult> {
    return {
      success: true,
      method: this.method,
      status: 'PENDING',
      transactionCode: `BANK-${input.orderCode}`,
      paymentUrl: `/payment/gateway?orderId=${input.orderId}&method=BANK_TRANSFER`,
      message: 'Khởi tạo thông tin chuyển khoản thành công',
    };
  }
}
