import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export enum SimulatePaymentAction {
  SUCCESS = 'SUCCESS',
  FAIL = 'FAIL',
}

export class SimulatePaymentDto {
  @ApiProperty({
    description: 'UUID của đơn hàng cần thanh toán',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsNotEmpty({ message: 'orderId không được để trống' })
  @IsUUID('4', { message: 'orderId phải là UUID v4 hợp lệ' })
  orderId!: string;

  @ApiProperty({
    description: 'Kết quả mô phỏng thanh toán (SUCCESS hoặc FAIL)',
    enum: SimulatePaymentAction,
    example: SimulatePaymentAction.SUCCESS,
  })
  @IsNotEmpty({ message: 'action không được để trống' })
  @IsEnum(SimulatePaymentAction, {
    message: 'action phải là SUCCESS hoặc FAIL',
  })
  action!: SimulatePaymentAction;

  @ApiPropertyOptional({
    description: 'Lý do nếu thanh toán thất bại',
    example: 'Giao dịch bị từ chối bởi ngân hàng phát hành',
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  reason?: string;
}
