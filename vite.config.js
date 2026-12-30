import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    open: false,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('/react-dom/') || id.includes('/react/') || id.includes('/scheduler/')) {
            return 'vendor-react';
          }
          if (id.includes('/framer-motion/')) {
            return 'vendor-motion';
          }
          if (id.includes('/recharts/') || id.includes('/d3-') || id.includes('/victory-vendor/')) {
            return 'vendor-charts';
          }
          if (id.includes('/lucide-react/')) {
            return 'vendor-icons';
          }
          if (id.includes('/jspdf-autotable/')) {
            return 'vendor-pdf-table';
          }
          if (id.includes('/jspdf/')) {
            return 'vendor-pdf-core';
          }
          if (id.includes('/html2canvas/') || id.includes('/dompurify/') || id.includes('/canvg/')) {
            return 'vendor-pdf-extras';
          }
          return undefined;
        },
      },
    },
  },
});

