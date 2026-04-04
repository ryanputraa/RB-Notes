/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/renderer/src/**/*.{js,ts,jsx,tsx}', './src/renderer/index.html'],
  theme: {
    extend: {
      colors: {
        base: '#12151C',
        'base-2': '#1a1e28',
        'base-3': '#222635',
        primary: '#078d70',
        'primary-hover': '#0aa882',
        'accent-green': '#98e8c1',
        'accent-blue': '#7bade2',
        'accent-purple': '#3d1a78'
      },
      fontFamily: {
        sans: ['Inter', 'Segoe UI', 'system-ui', 'sans-serif']
      }
    }
  },
  plugins: []
}
