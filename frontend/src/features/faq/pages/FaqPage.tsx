import { PageLayout } from '@/components/PageLayout';
import { Message, QueryView } from '@/components/states';
import { useFaq } from '../hooks/useFaq';

export function FaqPage() {
  const faq = useFaq();
  return (
    <PageLayout title="Gyakran ismételt kérdések" description="Bérlésről, foglalásról és a körről." width="narrow">
      <QueryView query={faq}>
        {(items) =>
          items.length === 0 ? (
            <Message title="Még nincs kérdés" />
          ) : (
            <ul className="space-y-4">
              {items.map((item) => (
                <li key={item.id} className="panel px-5 py-4 break-words sm:px-7 sm:py-5">
                  <h2 className="text-lg font-bold">{item.question}</h2>
                  <p className="mt-1.5 leading-relaxed whitespace-pre-line">{item.answer}</p>
                </li>
              ))}
            </ul>
          )
        }
      </QueryView>
    </PageLayout>
  );
}
