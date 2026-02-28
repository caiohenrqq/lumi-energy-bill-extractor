import 'dotenv/config';
import { defineConfig } from 'prisma/config';
import { envSchema } from './src/core/config/env/env.schema';

const validated = envSchema
	.pick({ DATABASE_URL: true, DIRECT_URL: true })
	.parse(process.env);

export default defineConfig({
	schema: 'prisma/schema.prisma',
	migrations: {
		path: 'prisma/migrations',
	},
	datasource: {
		url: validated.DIRECT_URL ?? validated.DATABASE_URL,
	},
});
