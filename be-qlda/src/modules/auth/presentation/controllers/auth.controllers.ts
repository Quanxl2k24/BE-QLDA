import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { LoginUseCase } from '../../application/use-cases/login.use-case';
import {
  AuthForgotDTO,
  AuthLoginDTO,
  AuthOTPForgotDTO,
  AuthRestPasswordDTO,
  AuthResendOtpDTO,
} from '../dto/auth-login.dto';
import type { Request, Response } from 'express';
import { ConfigService } from '@nestjs/config';
import { RefreshTokenUseCase } from '../../application/use-cases/refresh.use-case';
import { RefreshTokenGuard } from '../../infrastructure/guards/refresh-token.guard';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import type { PayloadToken } from '@/common/types/types';
import { AccessTokenGuard } from '../../infrastructure/guards/access-token.guard';
import { LogoutUseCase } from '../../application/use-cases/logout.use-case';
import { ForgotUseCase } from '../../application/use-cases/forgot.use-case';
import { OTPUseCase } from '../../application/use-cases/otp.use-case';
import { RestPasswordUseCase } from '../../application/use-cases/rest-pass.use-case';
import { ResendOtpUseCase } from '../../application/use-cases/resend-otp.use-case';
@Controller({
  path: 'auth',
  version: '1',
})
export class AuthController {
  constructor(
    private readonly loginUseCase: LoginUseCase,
    private readonly configService: ConfigService,
    private readonly refreshTokenUseCase: RefreshTokenUseCase,
    private readonly logoutUseCase: LogoutUseCase,
    private readonly forgotUseCase: ForgotUseCase,
    private readonly otpUseCase: OTPUseCase,
    private readonly restPasswordUseCase: RestPasswordUseCase,
    private readonly resendOtpUseCase: ResendOtpUseCase,
  ) {}

  private getAccessCookieMaxAge(): number {
    const raw = this.configService.get<string | number>('MAX_AGE_ACCESS');
    const parsed = parseInt(String(raw ?? ''), 10);
    const minutes = !isNaN(parsed) && parsed > 0 ? parsed : 15;
    return minutes * 60 * 1000;
  }

  private getRefreshCookieMaxAge(): number {
    const raw = this.configService.get<string | number>('MAX_AGE_REFRESH');
    const parsed = parseInt(String(raw ?? ''), 10);
    const days = !isNaN(parsed) && parsed > 0 ? parsed : 30;
    return days * 24 * 60 * 60 * 1000;
  }

  private getCookieOptions(maxAge: number) {
    const isProd = process.env.NODE_ENV === 'production';
    return {
      httpOnly: true,
      secure: isProd,
      sameSite: (isProd ? 'none' : 'lax') as 'none' | 'lax',
      maxAge,
      path: '/',
    };
  }

  @Post('/login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() body: AuthLoginDTO,
    @Res({ passthrough: true }) res: Response,
    @Req() req: Request,
  ) {
    const result = await this.loginUseCase.execute(body, req);

    res.cookie(
      'accessToken',
      result.data.accessToken,
      this.getCookieOptions(this.getAccessCookieMaxAge()),
    );

    res.cookie(
      'refreshToken',
      result.data.refreshToken,
      this.getCookieOptions(this.getRefreshCookieMaxAge()),
    );

    return {
      message: 'Login successfully',
    };
  }

  @Post('/refresh')
  @UseGuards(RefreshTokenGuard)
  @HttpCode(HttpStatus.OK)
  async refreshToken(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @CurrentUser() user: PayloadToken,
  ) {
    const result = await this.refreshTokenUseCase.execute(
      req.cookies.refreshToken,
      user,
    );

    res.cookie(
      'accessToken',
      result.data.accessTokenNew,
      this.getCookieOptions(this.getAccessCookieMaxAge()),
    );

    const refreshRemainingMs = Math.floor(
      Math.max(0, result.data.expiresAt.getTime() - Date.now()),
    );

    res.cookie(
      'refreshToken',
      result.data.refreshTokenNew,
      this.getCookieOptions(
        refreshRemainingMs > 0
          ? refreshRemainingMs
          : this.getRefreshCookieMaxAge(),
      ),
    );

    return {
      message: 'Refresh token successfully',
    };
  }

  @UseGuards(AccessTokenGuard)
  @Post('/logout')
  @HttpCode(HttpStatus.OK)
  async logout(@Res({ passthrough: true }) res: Response, @Req() req: Request) {
    const isProd = process.env.NODE_ENV === 'production';
    const clearOpts = {
      httpOnly: true,
      secure: isProd,
      sameSite: (isProd ? 'none' : 'lax') as 'none' | 'lax',
      path: '/',
    };
    res.clearCookie('refreshToken', clearOpts);
    res.clearCookie('accessToken', clearOpts);
    return await this.logoutUseCase.execute(req.cookies.refreshToken);
  }

  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  async forgotPassword(@Body() body: AuthForgotDTO) {
    return await this.forgotUseCase.execute(body.email);
  }

  @Post('/otp-forgot')
  @HttpCode(HttpStatus.OK)
  async otpForgot(@Body() body: AuthOTPForgotDTO) {
    return await this.otpUseCase.execute(body.email, body.otp);
  }

  @Post('/rest-password')
  @HttpCode(HttpStatus.OK)
  async restPassword(
    @Query('token') token: string,
    @Body() body: AuthRestPasswordDTO,
  ) {
    return await this.restPasswordUseCase.execute(token, body.password);
  }

  @Post('/resend-otp')
  @HttpCode(HttpStatus.OK)
  async resendOtp(@Body() body: AuthResendOtpDTO) {
    return await this.resendOtpUseCase.execute(body.email);
  }
}
