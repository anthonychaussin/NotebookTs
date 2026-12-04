import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig({
	server: {
		port: 3000
	},
	root: 'demo',
	resolve: {
		alias: {
			'/cdn/notebook-viewer-ts.es.js': path.resolve(__dirname, 'src/index.ts'),
			'./cdn/notebook-viewer-ts.es.js': path.resolve(__dirname, 'src/index.ts')
		}
	}
});
