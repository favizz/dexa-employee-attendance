import { Body, Controller, ForbiddenException, Get, HttpCode, Post } from '@nestjs/common';
import { AUTH, AuthUser, EMPLOYEE } from '@app/common';
import { Services } from './clients';
import { LoginDto } from './dto';
import { CurrentUser, Public } from './security';

@Controller()
export class AuthController {
  constructor(private readonly svc: Services) {}

  @Public()
  @Get('health')
  health() {
    // RENDER_GIT_COMMIT is set by Render; the deploy pipeline uses it to confirm which commit is live.
    const version = process.env.APP_VERSION ?? process.env.RENDER_GIT_COMMIT ?? 'dev';
    return { ok: true, service: 'gateway', version, time: new Date().toISOString() };
  }

  @Public()
  @Post('auth/login')
  @HttpCode(200)
  async login(@Body() dto: LoginDto) {
    const session = await this.svc.auth<{ accessToken: string; user: { employeeId: number } }>(AUTH.LOGIN, dto);
    const employee = await this.svc.employee(EMPLOYEE.GET, { id: session.user.employeeId });
    if (!employee.isActive) throw new ForbiddenException('This account is inactive. Contact HR.');
    return { ...session, employee };
  }

  @Get('me')
  async me(@CurrentUser() user: AuthUser) {
    const employee = await this.svc.employee(EMPLOYEE.GET, { id: user.employeeId });
    return { user: { id: user.sub, employeeId: user.employeeId, email: user.email, role: user.role }, employee };
  }
}
