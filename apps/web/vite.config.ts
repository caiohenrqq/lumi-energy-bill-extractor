import react from '@vitejs/plugin-react';
import path from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [react()],
	resolve: {
		alias: {
			'@': path.resolve(__dirname, './src'),
			'@app': path.resolve(__dirname, './src/app'),
			'@core': path.resolve(__dirname, './src/core'),
			'@shared': path.resolve(__dirname, './src/shared'),
			'@modules': path.resolve(__dirname, './src/modules'),
			'@assets': path.resolve(__dirname, './src/assets'),
		},
	},
	server: {
		port: 3001,
		proxy: {
			'/api': {
				target: 'http://localhost:3000',
				changeOrigin: true,
			},
		},
	},
});
