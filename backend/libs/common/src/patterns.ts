// Message patterns shared by the gateway and the services. One place, so a typo cannot split a contract.
export const SERVICES = {
  AUTH: 'AUTH_SERVICE',
  EMPLOYEE: 'EMPLOYEE_SERVICE',
  ATTENDANCE: 'ATTENDANCE_SERVICE',
} as const;

export const AUTH = {
  LOGIN: 'auth.login',
  CREATE_USER: 'auth.create_user',
  UPDATE_USER: 'auth.update_user',
  GET_USER: 'auth.get_user',
  DELETE_USER: 'auth.delete_user',
} as const;

export const EMPLOYEE = {
  LIST: 'employee.list',
  GET: 'employee.get',
  GET_MANY: 'employee.get_many',
  CREATE: 'employee.create',
  UPDATE: 'employee.update',
  REMOVE: 'employee.remove',
  STATS: 'employee.stats',
  DEPARTMENTS: 'employee.departments',
  WORK_PLACES: 'employee.work_places',
} as const;

export const ATTENDANCE = {
  CLOCK_IN: 'attendance.clock_in',
  CLOCK_OUT: 'attendance.clock_out',
  TODAY: 'attendance.today',
  HISTORY: 'attendance.history',
  LIST: 'attendance.list',
  GET_PHOTO: 'attendance.get_photo',
  SUMMARY: 'attendance.summary',
} as const;
