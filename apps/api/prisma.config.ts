import 'dotenv/config';
import { defineConfig } from 'prisma/config';
import { envSchema } from './src/core/config/env/env.schema';

// Only validate what Prisma actually needs to avoid failing on unrelated missing env vars (like OPENAI_API_KEY)
const validated = envSchema.pick({ DATABASE_URL: true }).parse(process.env);

export default defineConfig({
	schema: 'prisma/schema.prisma',
	migrations: {
		path: 'prisma/migrations',
	},
	datasource: {
		url: validated.DATABASE_URL,
	},
});
