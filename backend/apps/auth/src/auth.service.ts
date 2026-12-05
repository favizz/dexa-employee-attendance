import { HttpStatus, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
// Native bcrypt: hashing runs on libuv's thread pool instead of blocking the event loop (see load test).
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { AuthUser, Role, rpcError } from '@app/common';
import { User } from './user.entity';

export interface CreateUserInput { employeeId: number; email: string; password: string; role?: Role }
export interface UpdateUserInput { employeeId: number; email?: string; password?: string; role?: Role; isActive?: boolean }

const publicUser = (u: User) => ({ id: u.id, employeeId: u.employeeId, email: u.email, role: u.role, isActive: u.isActive, lastLoginAt: u.lastLoginAt });

@Injectable()
export class AuthService {
  constructor(@InjectRepository(User) private readonly users: Repository<User>, private readonly jwt: JwtService) {}

  async login(email: string, password: string) {
    const user = await this.users.createQueryBuilder('u').addSelect('u.passwordHash').where('u.email = :email', { email: email.trim().toLowerCase() }).getOne();
    // Same message for unknown email and wrong password, so the login form does not reveal which accounts exist.
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) throw rpcError(HttpStatus.UNAUTHORIZED, 'Invalid email or password');
    if (!user.isActive) throw rpcError(HttpStatus.FORBIDDEN, 'This account is inactive. Contact HR.');
    await this.users.update(user.id, { lastLoginAt: new Date() });
    const payload: AuthUser = { sub: user.id, employeeId: user.employeeId, email: user.email, role: user.role };
    return { accessToken: await this.jwt.signAsync(payload), user: publicUser(user) };
  }

  async create(input: CreateUserInput) {
    const email = input.email.trim().toLowerCase();
    if (await this.users.exist({ where: [{ email }, { employeeId: input.employeeId }] })) throw rpcError(HttpStatus.CONFLICT, 'A login already exists for this email or employee');
    const user = await this.users.save(this.users.create({
      employeeId: input.employeeId, email, role: input.role ?? Role.EMPLOYEE, isActive: true,
      passwordHash: await bcrypt.hash(input.password, 10),
    }));
    return publicUser(user);
  }

  async update(input: UpdateUserInput) {
    const user = await this.users.findOne({ where: { employeeId: input.employeeId } });
    if (!user) throw rpcError(HttpStatus.NOT_FOUND, 'Login not found for this employee');
    if (input.email !== undefined) {
      const email = input.email.trim().toLowerCase();
      const taken = await this.users.findOne({ where: { email } });
      if (taken && taken.id !== user.id) throw rpcError(HttpStatus.CONFLICT, 'Email is already used by another login');
      user.email = email;
    }
    if (input.role !== undefined) user.role = input.role;
    if (input.isActive !== undefined) user.isActive = input.isActive;
    if (input.password) user.passwordHash = await bcrypt.hash(input.password, 10);
    const { passwordHash: _ignored, ...saved } = await this.users.save(user);
    return publicUser(saved as User);
  }

  async getByEmployee(employeeId: number) {
    const user = await this.users.findOne({ where: { employeeId } });
    if (!user) throw rpcError(HttpStatus.NOT_FOUND, 'Login not found for this employee');
    return publicUser(user);
  }

  // Used only to undo a half-finished employee creation (see the gateway's create flow).
  async deleteByEmployee(employeeId: number) {
    await this.users.delete({ employeeId });
    return { deleted: true };
  }
}
