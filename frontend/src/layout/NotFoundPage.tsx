import { Link } from 'react-router-dom';
import { PageLayout } from '@/components/PageLayout';
import { Message } from '@/components/states';
import { Button } from '@/components/ui/button';

export function NotFoundPage() {
  return (
    <PageLayout title="Az oldal nem található" width="narrow">
      <div className="panel">
        <Message
          title="Itt nincs semmi"
          action={
            <Button asChild>
              <Link to="/">Vissza a kezdőlapra</Link>
            </Button>
          }
        >
          Lehet, hogy elírtad a címet, vagy az oldal már nem létezik.
        </Message>
      </div>
    </PageLayout>
  );
}
