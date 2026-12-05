import { CreateAttendances1764892800000 } from './1764892800000-create-attendances';
import { AttendanceLocations1764988800000 } from './1764988800000-attendance-locations';

// Listed explicitly (not globbed) because each service is bundled into a single file.
export const migrations = [CreateAttendances1764892800000, AttendanceLocations1764988800000];
