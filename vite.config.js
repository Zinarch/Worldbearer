import { defineConfig } from 'vite';
import { resolve } from 'path';


export default defineConfig({
  publicDir: false,
  build: {
    outDir: 'public/dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        editor: resolve(__dirname, 'src/editor.js'),
        app: resolve(__dirname, 'src/app/main.js')
      },
      output: {
        entryFileNames: '[name].js',
        format: 'es'
      }
    }
  }
});



