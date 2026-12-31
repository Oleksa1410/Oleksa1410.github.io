import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Relative base lets the same build work at http://localhost:5173/
// and at https://<user>.github.io/oleksiuk/ (project GitHub Pages).
export default defineConfig({
  plugins: [react()],
  base: './',
})
