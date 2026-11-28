import { Inter, Poppins, Oswald } from 'next/font/google';
import '@/styles/styles.css';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { SITE } from '@/config/site';

const poppins = Poppins({ subsets: ['latin'], weight: ['400', '500', '600', '700', '800'], variable: '--font-poppins', display: 'swap' });
const oswald = Oswald({ subsets: ['latin'], weight: ['500', '600', '700'], variable: '--font-oswald', display: 'swap' });
const inter = Inter({ subsets: ['latin'], weight: ['400', '700'], variable: '--font-inter', display: 'swap' });

export const metadata = {
  title: { default: `${SITE.name} - World's First | ${SITE.hashtag}`, template: `%s | ${SITE.name}` },
  description: SITE.description,
  keywords: ['marathon', 'Hyderabad', 'real estate', 'running', 'community', 'Gachibowli'],
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${poppins.variable} ${oswald.variable} ${inter.variable}`}>
      <body>
        <a className="skipLink" href="#main-content">Skip to main content</a>
        <div className="appShell">
          <Navbar />
          <main id="main-content">{children}</main>
          <Footer />
        </div>
      </body>
    </html>
  );
}
