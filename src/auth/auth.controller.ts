// cotebek/src/auth/auth.controller.ts
import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  Req,
  UseGuards,
  Get,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { LogoutDto } from './dto/logout.dto';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { LoginDto } from './dto/login.dto';
import { Throttle } from '@nestjs/throttler';
import { GoogleLoginDto } from './dto/google-login.dto';
import { DualAuthGuard } from './dual-auth/dual-auth.guard';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Throttle({ strict: { ttl: 60_000, limit: 10 } }) // ← max 10x per menit
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login with email & password' })
  @ApiResponse({ status: 200, description: 'Login successful.' })
  @ApiResponse({ status: 401, description: 'Invalid credentials.' })
  login(@Req() req: any, @Body() dto: LoginDto) {
    return this.authService.login(dto.email, dto.password, req.ip);
  }

  @Throttle({ strict: { ttl: 60_000, limit: 10 } })
  @Post('google')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login or register using Google ID token' })
  @ApiResponse({ status: 200, description: 'Login successful.' })
  @ApiResponse({ status: 401, description: 'Invalid Google token.' })
  loginWithGoogle(@Req() req: any, @Body() dto: GoogleLoginDto) {
    return this.authService.loginWithGoogle(dto.idToken, req.ip);
  }

  @Throttle({ strict: { ttl: 60_000, limit: 20 } })
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Refresh access token using refresh token' })
  @ApiResponse({ status: 200, description: 'New token pair returned.' })
  @ApiResponse({
    status: 401,
    description: 'Invalid or expired refresh token.',
  })
  refresh(@Body() dto: RefreshTokenDto) {
    return this.authService.refresh(dto.refreshToken);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Logout and invalidate refresh token' })
  @ApiResponse({ status: 200, description: 'Logged out successfully.' })
  logout(@Body() dto: LogoutDto) {
    return this.authService.logout(dto.refreshToken);
  }

  @UseGuards(DualAuthGuard)
  @Get('membership')
  async getMembership(@Req() req: any) {
    if (!req.user?.id || !req.appInfo?.id) {
      return { data: { isMember: false, role: null } };
    }

    const membership = await this.authService.getMembership(
      req.appInfo.id,
      req.user.id,
    );
    return { data: membership };
  }
}
