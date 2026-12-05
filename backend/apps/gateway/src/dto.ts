import { Transform, Type } from 'class-transformer';
import {
  IsBoolean, IsDateString, IsEmail, IsEnum, IsIn, IsInt, IsOptional, IsString, Length, Matches, Max, MaxLength, Min, MinLength,
  ValidateBy, ValidationOptions,
} from 'class-validator';
import { AttendanceStatus, EmploymentStatus, LIMITS, maxJoinDate, PATTERNS, Role } from '@app/common';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
const L = LIMITS;

/** A YYYY-MM-DD date between LIMITS.joinDate.min and one year from today. */
const IsJoinDate = (options?: ValidationOptions) => ValidateBy({
  name: 'isJoinDate',
  validator: {
    validate: (v: unknown) => typeof v === 'string' && v >= L.joinDate.min && v <= maxJoinDate(),
    defaultMessage: () => `Join date must be between ${L.joinDate.min} and one year from today`,
  },
}, options);

const NAME_MSG = `Full name must be ${L.fullName.min}-${L.fullName.max} characters: letters, spaces, dots, apostrophes and hyphens`;
const PHONE_MSG = `Phone must be ${L.phone.min}-${L.phone.max} characters: digits, spaces, dashes and a leading +`;
const POSITION_MSG = `Job position must be ${L.jobPosition.min}-${L.jobPosition.max} characters`;
const PASSWORD_MSG = `Password must be ${L.password.min}-${L.password.max} characters`;

export class LoginDto {
  @Transform(trim) @MaxLength(L.email.max) @IsEmail({}, { message: 'Enter a valid email' }) email!: string;
  @IsString() @MinLength(1, { message: 'Enter your password' }) @MaxLength(L.password.max, { message: PASSWORD_MSG }) password!: string;
}

export class CreateEmployeeDto {
  @Transform(trim) @IsString() @Length(L.fullName.min, L.fullName.max, { message: NAME_MSG }) @Matches(PATTERNS.name, { message: NAME_MSG }) fullName!: string;
  @Transform(trim) @MaxLength(L.email.max, { message: `Email must be at most ${L.email.max} characters` }) @IsEmail({}, { message: 'Enter a valid email' }) email!: string;
  @Transform(trim) @IsOptional() @Length(L.phone.min, L.phone.max, { message: PHONE_MSG }) @Matches(PATTERNS.phone, { message: PHONE_MSG }) phone?: string;
  @Type(() => Number) @IsInt() @Min(1) departmentId!: number;
  @Transform(trim) @IsString() @Length(L.jobPosition.min, L.jobPosition.max, { message: POSITION_MSG }) jobPosition!: string;
  @IsEnum(EmploymentStatus) employmentStatus!: EmploymentStatus;
  @IsDateString({ strict: true }, { message: 'Join date must be YYYY-MM-DD' }) @IsJoinDate() joinDate!: string;
  @IsOptional() @IsEnum(Role) role?: Role;
  @IsString() @Length(L.password.min, L.password.max, { message: PASSWORD_MSG }) password!: string;
}

export class UpdateEmployeeDto {
  @Transform(trim) @IsOptional() @IsString() @Length(L.fullName.min, L.fullName.max, { message: NAME_MSG }) @Matches(PATTERNS.name, { message: NAME_MSG }) fullName?: string;
  @Transform(trim) @IsOptional() @MaxLength(L.email.max, { message: `Email must be at most ${L.email.max} characters` }) @IsEmail({}, { message: 'Enter a valid email' }) email?: string;
  // An empty string clears the phone number.
  @Transform(trim) @IsOptional() @ValidateBy({
    name: 'phoneOrEmpty',
    validator: { validate: (v: unknown) => v === '' || (typeof v === 'string' && v.length >= L.phone.min && v.length <= L.phone.max && PATTERNS.phone.test(v)), defaultMessage: () => PHONE_MSG },
  }) phone?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) departmentId?: number;
  @Transform(trim) @IsOptional() @IsString() @Length(L.jobPosition.min, L.jobPosition.max, { message: POSITION_MSG }) jobPosition?: string;
  @IsOptional() @IsEnum(EmploymentStatus) employmentStatus?: EmploymentStatus;
  @IsOptional() @IsDateString({ strict: true }, { message: 'Join date must be YYYY-MM-DD' }) @IsJoinDate() joinDate?: string;
  @IsOptional() @IsBoolean() isActive?: boolean;
  @IsOptional() @IsEnum(Role) role?: Role;
  @IsOptional() @IsString() @Length(L.password.min, L.password.max, { message: PASSWORD_MSG }) password?: string;
}

export class ListEmployeesQuery {
  @IsOptional() @IsString() @MaxLength(L.search.max) search?: string;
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
  @IsOptional() @IsString() @MaxLength(L.search.max) search?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) departmentId?: number;
  @IsOptional() @IsEnum(AttendanceStatus) status?: AttendanceStatus;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit?: number;
}

export class ClockDto {
  @Transform(trim) @IsOptional() @IsString() @MaxLength(L.note.max, { message: `Note must be at most ${L.note.max} characters` }) note?: string;
}
