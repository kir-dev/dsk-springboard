import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { LoginProvider } from '@/api/types';
import { returnPathOf, saveReturnPath, takeReturnPath } from '@/auth/returnPath';
import { PROVIDER_LABELS } from '@/auth/roles';
import { useAuth } from '@/auth/useAuth';
import { PageLayout } from '@/components/PageLayout';
import { Message, QueryView } from '@/components/states';
import { Button } from '@/components/ui/button';
import { openAddress } from '@/lib/openAddress';
import { MockUserList } from '../components/MockUserList';
import { useLoginOptions } from '../hooks/useLogin';

export function LoginPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const options = useLoginOptions();
  const [mockProvider, setMockProvider] = useState<LoginProvider | null>(null);

  const from = returnPathOf(params);
  const loggedIn = user !== null;
  // This page stays until the next one is ready.
  useEffect(() => {
    if (loggedIn) void navigate(from ?? '/', { replace: true });
  }, [loggedIn, from, navigate]);

  const leaveFor = (url: string) => {
    // After a failed login the page opens again without the address, but it is still remembered.
    saveReturnPath(from ?? takeReturnPath() ?? '/');
    openAddress(url);
  };

  return (
    <PageLayout title="Belépés" description="Bérléshez és boxterem-foglaláshoz be kell lépned." width="narrow">
      <div className="panel mx-auto max-w-md space-y-4 p-6">
        {params.get('error') && (
          <p role="alert" className="error-note">
            A belépés nem sikerült. Próbáld újra.
          </p>
        )}
        <QueryView query={options}>
          {({ mockLogin, providers }) => {
            const real = (provider: LoginProvider) => providers.find((option) => option.provider === provider);
            const offered = (['AUTHSCH', 'GOOGLE'] as const).filter((provider) => mockLogin || real(provider));
            const realOfMock = mockProvider && real(mockProvider);

            if (offered.length === 0) return <Message title="A belépés most nem elérhető" />;
            return (
              <>
                {offered.map((provider) => (
                  <Button
                    key={provider}
                    size="lg"
                    variant={provider === 'AUTHSCH' ? 'default' : 'outline'}
                    className="w-full text-base"
                    aria-expanded={mockLogin ? mockProvider === provider : undefined}
                    onClick={() => (mockLogin ? setMockProvider(provider) : leaveFor(real(provider)!.url))}
                  >
                    Belépés {PROVIDER_LABELS[provider]}-fiókkal
                  </Button>
                ))}
                {mockProvider && <MockUserList provider={mockProvider} />}
                {realOfMock && (
                  <Button variant="ghost" className="w-full" onClick={() => leaveFor(realOfMock.url)}>
                    Valódi {PROVIDER_LABELS[realOfMock.provider]}-belépés
                  </Button>
                )}
              </>
            );
          }}
        </QueryView>
      </div>
    </PageLayout>
  );
}
