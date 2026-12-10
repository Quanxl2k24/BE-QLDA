import { BadRequestException, Injectable } from '@nestjs/common';
import { IPaymentStrategy } from '../domain/payment-strategy.interface';
import { CodPaymentStrategy } from '../infrastructure/strategies/cod.strategy';
import { VnpayPaymentStrategy } from '../infrastructure/strategies/vnpay.strategy';
import { MomoPaymentStrategy } from '../infrastructure/strategies/momo.strategy';
import { BankTransferPaymentStrategy } from '../infrastructure/strategies/bank-transfer.strategy';

@Injectable()
export class PaymentFactory {
  private readonly strategies = new Map<string, IPaymentStrategy>();

  constructor(
    private readonly codStrategy: CodPaymentStrategy,
    private readonly vnpayStrategy: VnpayPaymentStrategy,
    private readonly momoStrategy: MomoPaymentStrategy,
    private readonly bankTransferStrategy: BankTransferPaymentStrategy,
  ) {
    this.registerStrategy(this.codStrategy);
    this.registerStrategy(this.vnpayStrategy);
    this.registerStrategy(this.momoStrategy);
    this.registerStrategy(this.bankTransferStrategy);
  }

  registerStrategy(strategy: IPaymentStrategy): void {
    this.strategies.set(strategy.method.toUpperCase(), strategy);
  }

  getStrategy(method: string): IPaymentStrategy {
    const normalizedMethod = method.toUpperCase();
    const strategy = this.strategies.get(normalizedMethod);
    if (!strategy) {
      throw new BadRequestException(
        `Phương thức thanh toán "${method}" không được hỗ trợ.`,
      );
    }
    return strategy;
  }
}
