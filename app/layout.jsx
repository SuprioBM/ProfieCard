import './globals.css';
import { themeKey, systemQuery } from './theme';

export const metadata = {
  title: 'Suprio Biswas Mugdha | Full-Stack Software Engineer',
  icons: { icon: '/skills/rest.svg' },
};

// Run before paint to avoid a light flash on dark page loads.
const initialTheme = `(() => {
  const root = document.documentElement;
  let saved;
  try { saved = localStorage.getItem('${themeKey}'); } catch {}
  if (saved === 'light' || saved === 'dark') {
    root.dataset.theme = saved;
    root.dataset.manual = 'true';
  } else {
    root.dataset.theme = window.matchMedia?.('${systemQuery}').matches ? 'dark' : 'light';
  }
})();`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: initialTheme }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
