import { coreSchema } from './schemaCore';
import { additionalSchema } from './schemaAdditional';

export const defaultSchema = [...coreSchema, ...additionalSchema] as const;
