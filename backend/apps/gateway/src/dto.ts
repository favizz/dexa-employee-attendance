import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsDateString, IsEmail, IsEnum, IsIn, IsInt, IsOptional, IsString, Length, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';
import { AttendanceStatus, EmploymentStatus, Role } from '@app/common';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class LoginDto {
  @Transform(trim) @IsEmail({}, { message: 'Enter a valid email' }) email!: string;
  @IsString() @MinLength(1, { message: 'Enter your password' }) password!: string;
}

export class CreateEmployeeDto {
  @Transform(trim) @IsString() @Length(2, 120) fullName!: string;
  @Transform(trim) @IsEmail({}, { message: 'Enter a valid email' }) email!: string;
  @Transform(trim) @IsOptional() @Matches(/^\+?[0-9 -]{6,20}$/, { message: 'Phone may contain digits, spaces, dashes and a leading +' }) phone?: string;
  @Type(() => Number) @IsInt() @Min(1) departmentId!: number;
  @Transform(trim) @IsString() @Length(2, 100) jobPosition!: string;
  @IsEnum(EmploymentStatus) employmentStatus!: EmploymentStatus;
  @IsDateString({ strict: true }, { message: 'Join date must be YYYY-MM-DD' }) joinDate!: string;
  @IsOptional() @IsEnum(Role) role?: Role;
  @IsString() @MinLength(8, { message: 'Initial password must be at least 8 characters' }) @MaxLength(72) password!: string;
}

export class UpdateEmployeeDto {
  @Transform(trim) @IsOptional() @IsString() @Length(2, 120) fullName?: string;
  @Transform(trim) @IsOptional() @IsEmail({}, { message: 'Enter a valid email' }) email?: string;
  @Transform(trim) @IsOptional() @Matches(/^(\+?[0-9 -]{6,20})?$/, { message: 'Phone may contain digits, spaces, dashes and a leading +' }) phone?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) departmentId?: number;
  @Transform(trim) @IsOptional() @IsString() @Length(2, 100) jobPosition?: string;
  @IsOptional() @IsEnum(EmploymentStatus) employmentStatus?: EmploymentStatus;
  @IsOptional() @IsDateString({ strict: true }, { message: 'Join date must be YYYY-MM-DD' }) joinDate?: string;
  @IsOptional() @IsBoolean() isActive?: boolean;
  @IsOptional() @IsEnum(Role) role?: Role;
  @IsOptional() @IsString() @MinLength(8, { message: 'New password must be at least 8 characters' }) @MaxLength(72) password?: string;
}

export class ListEmployeesQuery {
  @IsOptional() @IsString() @MaxLength(100) search?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) departmentId?: number;
  @IsOptional() @IsIn(['active', 'inactive']) status?: 'active' | 'inactive';
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit?: number;
}

export class DateRangeQuery {
  @IsOptional() @IsDateString({ strict: true }) from?: string;
  @IsOptional() @IsDateString({ strict: true }) to?: string;
}

export class ListAttendanceQuery extends DateRangeQuery {
  @IsOptional() @IsString() @MaxLength(100) search?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) departmentId?: number;
  @IsOptional() @IsEnum(AttendanceStatus) status?: AttendanceStatus;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit?: number;
}

export class ClockDto {
  @Transform(trim) @IsOptional() @IsString() @MaxLength(255) note?: string;
}
