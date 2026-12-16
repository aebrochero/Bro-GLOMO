import { defineConfig } from 'vite';
import { asoMockPlugin } from './src/mocks/aso-server.js';

export default defineConfig({
  plugins: [asoMockPlugin()],
  build: {
    target: 'es2022',
    sourcemap: false,
  },
});
