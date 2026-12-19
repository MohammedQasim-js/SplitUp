import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AuthForm } from '@/features/auth/auth-form';
import { getAuthContext } from '@/lib/supabase/repository';
import { sanitizeNextPath } from '@/lib/validation/supabase';
import { SubtleEntrance } from '@/components/animations/page-transition';

export const metadata: Metadata = {
  title: 'Sign In — SplitUp',
  description: 'Sign in to access your saved fictional simulations and learning progress.',
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const query = await searchParams;
  const nextPath = sanitizeNextPath(query.next, '/dashboard');
  const auth = await getAuthContext();

  if (auth.configured && auth.user) {
    redirect(nextPath);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 md:py-20">
      <SubtleEntrance>
        <AuthForm
          mode="sign-in"
          supabaseConfigured={auth.configured}
          nextPath={nextPath}
        />
      </SubtleEntrance>
    </div>
  );
}
