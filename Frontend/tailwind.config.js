const token = (nombre) => `rgb(var(--${nombre}) / <alpha-value>)`

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      // Los valores viven en src/index.css; los de marca los calcula ProveedorTema.
      colors: {
        fondo: token('fondo'),
        superficie: token('superficie'),
        hundido: token('hundido'),
        borde: token('borde'),
        control: token('control'),
        texto: token('texto'),
        tenue: token('tenue'),
        marca: { DEFAULT: token('marca'), fuerte: token('marca-fuerte'), texto: token('marca-texto'), suave: token('marca-suave') },
        exito: { DEFAULT: token('exito'), suave: token('exito-suave') },
        aviso: { DEFAULT: token('aviso'), suave: token('aviso-suave') },
        peligro: { DEFAULT: token('peligro'), suave: token('peligro-suave'), boton: token('peligro-boton') },
      },
      fontFamily: { sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'] },
      boxShadow: { flotante: '0 12px 32px rgb(15 23 42 / 0.18)' },
    },
  },
  plugins: [],
}
