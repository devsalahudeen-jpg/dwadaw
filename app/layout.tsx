import { ReactNode } from 'react';
import './globals.css';
import Providers from './providers';

export const metadata = {
  title: 'Fundrilo',
  description: 'Referral & Commission Platform',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}