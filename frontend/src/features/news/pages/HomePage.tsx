import { PageLayout } from '@/components/PageLayout';
import { Pagination } from '@/components/Pagination';
import { Message, QueryView } from '@/components/states';
import { useUrlState } from '@/hooks/useUrlState';
import { ArticleCard } from '../components/ArticleCard';
import { useNews } from '../hooks/useNews';

export function HomePage() {
  const { page, setPage } = useUrlState();
  const news = useNews(page);

  return (
    <PageLayout title="Hírek" description="Ami a Diák Sport Körben történik." width="narrow">
      <QueryView query={news}>
        {(data) => (
          <>
            {data.items.length === 0 && (
              <div className="panel">
                <Message title="Még nincs hír">Nézz vissza később!</Message>
              </div>
            )}
            <div className="space-y-4">
              {data.items.map((article) => (
                <ArticleCard key={article.id} article={article} />
              ))}
            </div>
            <Pagination page={data} onChange={setPage} />
          </>
        )}
      </QueryView>
    </PageLayout>
  );
}
