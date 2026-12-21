import { PayloadToken } from '@/common/types/types';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@/database/prisma/prisma.services';
import { UserRepository } from '../../domain/repositories/user.repository';

@Injectable()
export class GetMeUseCase {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly prisma: PrismaService,
  ) {}

  async execute(payload: PayloadToken) {
    if (!payload.sub) throw new BadRequestException('Token không hợp lệ');
    const user = await this.userRepository.findById(payload.sub);
    if (!user) throw new NotFoundException('User không tồn tại');

    const userRoles = await this.prisma.userRole.findMany({
      where: { userId: payload.sub },
      include: { role: { select: { name: true } } },
    });

    const { passwordHash, ...data } = user;
    return {
      ...data,
      roles: userRoles.map((ur) => ur.role.name),
    };
  }
}
