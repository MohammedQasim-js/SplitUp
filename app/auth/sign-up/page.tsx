import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AuthForm } from '@/features/auth/auth-form';
import { getAuthContext } from '@/lib/supabase/repository';
import { sanitizeNextPath } from '@/lib/validation/supabase';
import { SubtleEntrance } from '@/components/animations/page-transition';

export const metadata: Metadata = {
  title: 'Create Account — SplitUp',
  description: 'Create an optional SplitUp account to sync fictional simulation runs.',
};

export default async function SignUpPage({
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
          mode="sign-up"
          supabaseConfigured={auth.configured}
          nextPath={nextPath}
        />
      </SubtleEntrance>
    </div>
  );
}
