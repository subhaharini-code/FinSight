/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ivory: {
          50: '#FFFDFA',
          100: '#FAF6F1',
          200: '#F5EEE5',
          300: '#EFE5D8',
          400: '#E5D6C3',
        },
        sand: {
          DEFAULT: '#E4D6C5',
          light: '#EDE2D4',
          dark: '#D4C1AA',
        },
        copper: {
          50: '#FDF3EC',
          100: '#F9E1CF',
          200: '#F1C19F',
          300: '#E69B6A',
          400: '#D8824B',
          500: '#C26733',
          600: '#A94F22',
          700: '#883C19',
          800: '#6C3016',
        },
        burnt: {
          DEFAULT: '#C86428',
          light: '#DD7B3F',
          dark: '#A34A19',
        },
        espresso: {
          DEFAULT: '#2B1B12',
          800: '#3D271B',
          700: '#533728',
          600: '#6A4936',
        },
        taupe: {
          DEFAULT: '#876D5D',
          light: '#A89182',
          dark: '#665042',
        },
        sage: {
          DEFAULT: '#2F6F4E',
          soft: '#EBF4EE',
          border: '#C8E0D1',
        },
        ochre: {
          DEFAULT: '#B47619',
          soft: '#FCF3E2',
          border: '#EED4A5',
        },
        terracotta: {
          DEFAULT: '#B13D2E',
          soft: '#FAECE9',
          border: '#E8C5BE',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Fraunces"', 'Georgia', 'serif'],
      },
      boxShadow: {
        card: '0 4px 24px -6px rgba(61, 39, 27, 0.07), 0 1px 3px rgba(61, 39, 27, 0.04)',
        'card-hover': '0 14px 34px -10px rgba(136, 60, 25, 0.14), 0 4px 12px -4px rgba(61, 39, 27, 0.06)',
        copper: '0 10px 28px -8px rgba(184, 93, 46, 0.35)',
        soft: '0 2px 12px -3px rgba(61, 39, 27, 0.06)',
        sidebar: '4px 0 28px -12px rgba(61, 39, 27, 0.08)',
        floating: '0 20px 50px -15px rgba(61, 39, 27, 0.18)',
      },
      borderRadius: {
        '2xl': '1.25rem',
        '3xl': '1.5rem',
      },
      backgroundImage: {
        'warm-canvas':
          'radial-gradient(ellipse at 12% 8%, rgba(232, 189, 152, 0.22) 0%, transparent 48%), radial-gradient(ellipse at 88% 12%, rgba(224, 174, 134, 0.18) 0%, transparent 42%), linear-gradient(180deg, #FCF9F5 0%, #FAF5EE 52%, #F6EFE6 100%)',
        'copper-hero':
          'linear-gradient(135deg, #D98A54 0%, #BC5F2D 52%, #853A18 100%)',
        'copper-bar':
          'linear-gradient(90deg, #E2975E 0%, #C2632F 60%, #9E471E 100%)',
        'cream-card':
          'linear-gradient(160deg, #FFFEFC 0%, #FAF4EC 100%)',
      },
    },
  },
  plugins: [],
};

