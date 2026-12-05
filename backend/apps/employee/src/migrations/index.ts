import { CreateEmployees1764892800000 } from './1764892800000-create-employees';
import { SeedDemoEmployees1764892900000 } from './1764892900000-seed-demo-employees';

// Listed explicitly (not globbed) because each service is bundled into a single file.
export const migrations = [CreateEmployees1764892800000, SeedDemoEmployees1764892900000];
