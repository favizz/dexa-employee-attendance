import { CreateUsers1764892800000 } from './1764892800000-create-users';
import { SeedDemoUsers1764892900000 } from './1764892900000-seed-demo-users';

// Listed explicitly (not globbed) because each service is bundled into a single file.
export const migrations = [CreateUsers1764892800000, SeedDemoUsers1764892900000];
