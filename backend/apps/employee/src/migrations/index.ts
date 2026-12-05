import { CreateEmployees1764892800000 } from './1764892800000-create-employees';
import { SeedDemoEmployees1764892900000 } from './1764892900000-seed-demo-employees';
import { WidenEmployeeEmail1764979200000 } from './1764979200000-widen-email';
import { WorkLocations1764988800000 } from './1764988800000-work-locations';

// Listed explicitly (not globbed) because each service is bundled into a single file.
export const migrations = [CreateEmployees1764892800000, SeedDemoEmployees1764892900000, WidenEmployeeEmail1764979200000, WorkLocations1764988800000];
