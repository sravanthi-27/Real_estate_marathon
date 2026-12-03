import LoginClient from './LoginClient';

export const metadata = {
  title: 'Admin sign in',
  robots: { index: false, follow: false },
};

export default function AdminLoginPage() {
  return <LoginClient />;
}
