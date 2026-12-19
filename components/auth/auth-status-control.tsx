'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function SignOutButton({ className }: { className?: string }) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await fetch('/api/auth/signout', { method: 'POST' });
      router.push('/');
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <Button
      variant="secondary"
      size="sm"
      onClick={handleSignOut}
      disabled={signingOut}
      className={className}
    >
      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
      {signingOut ? 'Signing out…' : 'Sign out'}
    </Button>
  );
}

export function NavbarAuthLink() {
  return (
    <Link
      href="/auth/sign-in"
      className="hidden lg:inline-flex whitespace-nowrap shrink-0 text-sm font-medium text-[var(--color-ink-secondary)] transition-colors hover:text-[var(--color-dark)]"
    >
      Sign in
    </Link>
  );
}
