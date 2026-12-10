import { Module } from '@nestjs/common';
import { CodPaymentStrategy } from './infrastructure/strategies/cod.strategy';
import { VnpayPaymentStrategy } from './infrastructure/strategies/vnpay.strategy';
import { MomoPaymentStrategy } from './infrastructure/strategies/momo.strategy';
import { BankTransferPaymentStrategy } from './infrastructure/strategies/bank-transfer.strategy';
import { PaymentFactory } from './application/payment.factory';
import { SimulatePaymentUseCase } from './application/use-case/simulate-payment.use-case';
import { PaymentController } from './presentation/controllers/payment.controller';

@Module({
  controllers: [PaymentController],
  providers: [
    CodPaymentStrategy,
    VnpayPaymentStrategy,
    MomoPaymentStrategy,
    BankTransferPaymentStrategy,
    PaymentFactory,
    SimulatePaymentUseCase,
  ],
  exports: [PaymentFactory, CodPaymentStrategy],
})
export class PaymentModule {}
