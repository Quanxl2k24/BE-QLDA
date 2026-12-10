import { BadRequestException } from '@nestjs/common';
import { CodPaymentStrategy } from './infrastructure/strategies/cod.strategy';
import { VnpayPaymentStrategy } from './infrastructure/strategies/vnpay.strategy';
import { MomoPaymentStrategy } from './infrastructure/strategies/momo.strategy';
import { BankTransferPaymentStrategy } from './infrastructure/strategies/bank-transfer.strategy';
import { PaymentFactory } from './application/payment.factory';

describe('Payment Strategy & Factory', () => {
  let codStrategy: CodPaymentStrategy;
  let vnpayStrategy: VnpayPaymentStrategy;
  let momoStrategy: MomoPaymentStrategy;
  let bankTransferStrategy: BankTransferPaymentStrategy;
  let factory: PaymentFactory;

  beforeEach(() => {
    codStrategy = new CodPaymentStrategy();
    vnpayStrategy = new VnpayPaymentStrategy();
    momoStrategy = new MomoPaymentStrategy();
    bankTransferStrategy = new BankTransferPaymentStrategy();
    factory = new PaymentFactory(
      codStrategy,
      vnpayStrategy,
      momoStrategy,
      bankTransferStrategy,
    );
  });

  it('CodPaymentStrategy: xử lý thanh toán COD trả về status PENDING và method COD', async () => {
    const result = await codStrategy.processPayment({
      orderId: 'order-1',
      orderCode: 'ORD-TEST-123',
      amount: 500000,
      userId: 'user-1',
    });

    expect(result.success).toBe(true);
    expect(result.method).toBe('COD');
    expect(result.status).toBe('PENDING');
    expect(result.transactionCode).toBe('COD-ORD-TEST-123');
  });

  it('PaymentFactory: lấy thành công các strategy COD, VNPAY, MOMO, BANK_TRANSFER', () => {
    expect(factory.getStrategy('COD').method).toBe('COD');
    expect(factory.getStrategy('VNPAY').method).toBe('VNPAY');
    expect(factory.getStrategy('MOMO').method).toBe('MOMO');
    expect(factory.getStrategy('BANK_TRANSFER').method).toBe('BANK_TRANSFER');
  });

  it('PaymentFactory: ném BadRequestException nếu truyền phương thức không được hỗ trợ', () => {
    expect(() => factory.getStrategy('UNKNOWN_METHOD')).toThrow(
      BadRequestException,
    );
  });
});
