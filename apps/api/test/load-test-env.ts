import { resolve } from 'node:path';
import { config } from 'dotenv';

config({
	path: resolve(__dirname, '../.env.test'),
	override: true,
	quiet: true,
});

process.env.NODE_ENV = 'test';
