import type { ReactNode } from 'react';
import './styles.css';

export const metadata = {
  title: 'Service health',
  description: 'Daily operations dashboard',
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-slate-50 font-sans text-slate-900">{children}</body>
    </html>
  );
}
