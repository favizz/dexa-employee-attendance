import { Transform, Type } from 'class-transformer';
import {
  IsBoolean, IsDateString, IsEmail, IsEnum, IsIn, IsInt, IsNumber, IsOptional, IsString, Length, Matches, Max, MaxLength, Min, MinLength,
  ValidateBy, ValidationOptions,
} from 'class-validator';
import { AttendanceStatus, EmploymentStatus, LIMITS, maxJoinDate, PATTERNS, phoneDigits, Role, utf8Bytes, WorkMode } from '@app/common';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
const L = LIMITS;

/** A YYYY-MM-DD date between LIMITS.joinDate.min and 90 days from today. */
const IsJoinDate = (options?: ValidationOptions) => ValidateBy({
  name: 'isJoinDate',
  validator: {
    validate: (v: unknown) => typeof v === 'string' && v >= L.joinDate.min && v <= maxJoinDate(),
    defaultMessage: () => `Join date must be between ${L.joinDate.min} and ${L.joinDate.maxDaysAhead} days from today`,
  },
}, options);

const PHONE_MSG = `Phone must have ${L.phone.minDigits}-${L.phone.maxDigits} digits, start with 0 or +, and use only digits, spaces and dashes`;
const validPhone = (v: unknown) => typeof v === 'string' && v.length <= L.phone.maxLength && PATTERNS.phone.test(v)
  && phoneDigits(v) >= L.phone.minDigits && phoneDigits(v) <= L.phone.maxDigits;
/** Indonesian or international phone number (E.164 digit count). With allowEmpty, '' clears the number. */
const IsPhone = (allowEmpty = false) => ValidateBy({
  name: 'isPhone',
  validator: { validate: (v: unknown) => (allowEmpty && v === '') || validPhone(v), defaultMessage: () => PHONE_MSG },
});

const PASSWORD_MSG = `Password must be ${L.password.min}-${L.password.max} characters (at most ${L.password.maxBytes} bytes)`;
/** Length in characters (NIST) and in UTF-8 bytes (bcrypt reads at most 72). */
const IsPassword = () => ValidateBy({
  name: 'isPassword',
  validator: {
    validate: (v: unknown) => typeof v === 'string' && [...v].length >= L.password.min && [...v].length <= L.password.max && utf8Bytes(v) <= L.password.maxBytes,
    defaultMessage: () => PASSWORD_MSG,
  },
});

const NAME_MSG = `Full name must be ${L.fullName.min}-${L.fullName.max} characters: letters, spaces, dots, apostrophes and hyphens`;
const POSITION_MSG = `Job position must be ${L.jobPosition.min}-${L.jobPosition.max} characters`;

export class LoginDto {
  @Transform(trim) @MaxLength(L.email.max) @IsEmail({}, { message: 'Enter a valid email' }) email!: string;
  @IsString() @MinLength(1, { message: 'Enter your password' }) @MaxLength(L.password.max, { message: PASSWORD_MSG }) password!: string; // no byte check: a wrong password should just fail sign-in
}

export class CreateEmployeeDto {
  @Transform(trim) @IsString() @Length(L.fullName.min, L.fullName.max, { message: NAME_MSG }) @Matches(PATTERNS.name, { message: NAME_MSG }) fullName!: string;
  @Transform(trim) @MaxLength(L.email.max, { message: `Email must be at most ${L.email.max} characters` }) @IsEmail({}, { message: 'Enter a valid email' }) email!: string;
  @Transform(trim) @IsOptional() @IsPhone() phone?: string;
  @Type(() => Number) @IsInt() @Min(1) departmentId!: number;
  @Transform(trim) @IsString() @Length(L.jobPosition.min, L.jobPosition.max, { message: POSITION_MSG }) jobPosition!: string;
  @IsEnum(EmploymentStatus) employmentStatus!: EmploymentStatus;
  @IsDateString({ strict: true }, { message: 'Join date must be YYYY-MM-DD' }) @IsJoinDate() joinDate!: string;
  @IsOptional() @IsEnum(Role) role?: Role;
  @IsPassword() password!: string;
  // Home location for the WFH check (must be in Indonesia).
  @Transform(trim) @IsString() @Length(2, 100, { message: 'Home area must be 2-100 characters' }) homeLabel!: string;
  @Type(() => Number) @IsNumber({}, { message: 'Home latitude must be a number' }) @Min(L.latitude.min, { message: `Home latitude must be between ${L.latitude.min} and ${L.latitude.max} (Indonesia)` }) @Max(L.latitude.max, { message: `Home latitude must be between ${L.latitude.min} and ${L.latitude.max} (Indonesia)` }) homeLatitude!: number;
  @Type(() => Number) @IsNumber({}, { message: 'Home longitude must be a number' }) @Min(L.longitude.min, { message: `Home longitude must be between ${L.longitude.min} and ${L.longitude.max} (Indonesia)` }) @Max(L.longitude.max, { message: `Home longitude must be between ${L.longitude.min} and ${L.longitude.max} (Indonesia)` }) homeLongitude!: number;
  @Type(() => Number) @IsOptional() @IsInt() @Min(L.homeRadiusM.min) @Max(L.homeRadiusM.max) homeRadiusM?: number;
}

export class UpdateEmployeeDto {
  @Transform(trim) @IsOptional() @IsString() @Length(L.fullName.min, L.fullName.max, { message: NAME_MSG }) @Matches(PATTERNS.name, { message: NAME_MSG }) fullName?: string;
  @Transform(trim) @IsOptional() @MaxLength(L.email.max, { message: `Email must be at most ${L.email.max} characters` }) @IsEmail({}, { message: 'Enter a valid email' }) email?: string;
  // An empty string clears the phone number.
  @Transform(trim) @IsOptional() @IsPhone(true) phone?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) departmentId?: number;
  @Transform(trim) @IsOptional() @IsString() @Length(L.jobPosition.min, L.jobPosition.max, { message: POSITION_MSG }) jobPosition?: string;
  @IsOptional() @IsEnum(EmploymentStatus) employmentStatus?: EmploymentStatus;
  @IsOptional() @IsDateString({ strict: true }, { message: 'Join date must be YYYY-MM-DD' }) @IsJoinDate() joinDate?: string;
  @IsOptional() @IsBoolean() isActive?: boolean;
  @IsOptional() @IsEnum(Role) role?: Role;
  @IsOptional() @IsPassword() password?: string;
  // Home location for the WFH check (must be in Indonesia).
  @Transform(trim) @IsOptional() @IsString() @Length(2, 100, { message: 'Home area must be 2-100 characters' }) homeLabel?: string;
  @Type(() => Number) @IsOptional() @IsNumber({}, { message: 'Home latitude must be a number' }) @Min(L.latitude.min, { message: `Home latitude must be between ${L.latitude.min} and ${L.latitude.max} (Indonesia)` }) @Max(L.latitude.max, { message: `Home latitude must be between ${L.latitude.min} and ${L.latitude.max} (Indonesia)` }) homeLatitude?: number;
  @Type(() => Number) @IsOptional() @IsNumber({}, { message: 'Home longitude must be a number' }) @Min(L.longitude.min, { message: `Home longitude must be between ${L.longitude.min} and ${L.longitude.max} (Indonesia)` }) @Max(L.longitude.max, { message: `Home longitude must be between ${L.longitude.min} and ${L.longitude.max} (Indonesia)` }) homeLongitude?: number;
  @Type(() => Number) @IsOptional() @IsInt() @Min(L.homeRadiusM.min) @Max(L.homeRadiusM.max) homeRadiusM?: number;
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
  @IsOptional() @IsIn(['WFH', 'WFO', 'OUTSIDE', 'UNVERIFIED']) workMode?: WorkMode;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit?: number;
}

/** The device position from the browser's Geolocation API. Multipart fields arrive as strings, hence @Type. */
export class LocationDto {
  @Type(() => Number) @IsNumber({}, { message: 'Your location is required (latitude missing)' }) @Min(-90) @Max(90) latitude!: number;
  @Type(() => Number) @IsNumber({}, { message: 'Your location is required (longitude missing)' }) @Min(-180) @Max(180) longitude!: number;
  @Type(() => Number) @IsNumber({}, { message: 'Location accuracy is required' }) @Min(0) @Max(100_000) accuracy!: number;
}

export class ClockDto extends LocationDto {
  @Transform(trim) @IsOptional() @IsString() @MaxLength(L.note.max, { message: `Note must be at most ${L.note.max} characters` }) note?: string;
}
