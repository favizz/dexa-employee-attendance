export type Role = 'EMPLOYEE' | 'HR_ADMIN';
export type EmploymentStatus = 'PERMANENT' | 'CONTRACT' | 'PROBATION' | 'INTERN';
export type AttendanceStatus = 'ON_TIME' | 'LATE';
export type WorkMode = 'WFH' | 'WFO' | 'OUTSIDE' | 'UNVERIFIED';
export interface LocationResult { mode: WorkMode; place: string | null; distanceM: number | null; accuracyM: number }

export interface Employee {
  id: number; employeeCode: string; fullName: string; email: string; phone: string | null;
  departmentId: number; departmentName: string | null; jobPosition: string;
  employmentStatus: EmploymentStatus; joinDate: string; isActive: boolean;
  homeLabel: string | null; homeRadiusM: number; hasHomeLocation: boolean;
  homeLatitude?: number | null; homeLongitude?: number | null; // only in HR's edit form
  account?: { email: string; role: Role; isActive: boolean; lastLoginAt: string | null } | null;
}
export interface Department { id: number; name: string }
export interface SessionUser { id: number; employeeId: number; email: string; role: Role }

export interface Attendance {
  id: number; employeeId: number; workDate: string; status: AttendanceStatus;
  workMode: WorkMode | null; clockInLocation: LocationResult | null; clockOutLocation: LocationResult | null;
  clockInAt: string; clockInNote: string | null; hasClockInPhoto: boolean;
  clockOutAt: string | null; clockOutNote: string | null; hasClockOutPhoto: boolean;
  workMinutes: number | null;
  employee?: { id: number; employeeCode: string; fullName: string; departmentName: string | null; jobPosition: string } | null;
}
export interface Schedule { workDate: string; shiftStart: string; shiftEnd: string; timezone: string; serverTime: string }
export interface Paged<T> { data: T[]; total: number; page: number; limit: number }
