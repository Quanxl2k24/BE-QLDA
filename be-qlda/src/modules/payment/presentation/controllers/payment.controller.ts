import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AccessTokenGuard } from '@/modules/auth/infrastructure/guards/access-token.guard';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import * as types from '@/common/types/types';
import { SimulatePaymentDto } from '../dto/simulate-payment.dto';
import { SimulatePaymentUseCase } from '../../application/use-case/simulate-payment.use-case';

@ApiTags('Payments')
@Controller({
  path: 'payments',
  version: '1',
})
export class PaymentController {
  constructor(
    private readonly simulatePaymentUseCase: SimulatePaymentUseCase,
  ) {}

  @Post('simulate')
  @UseGuards(AccessTokenGuard)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Xử lý mô phỏng kết quả thanh toán trực tuyến (VNPAY / MOMO / BANK_TRANSFER)',
  })
  async simulatePayment(
    @CurrentUser() user: types.PayloadToken,
    @Body() dto: SimulatePaymentDto,
  ) {
    return await this.simulatePaymentUseCase.execute(user.sub, dto);
  }
}
