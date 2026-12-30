import { Link } from 'react-router-dom';
import { PageLayout } from '@/components/PageLayout';
import { Button } from '@/components/ui/button';
import { EquipmentCard } from '../components/EquipmentCard';
import { EquipmentGrid } from '../components/EquipmentGrid';
import { EquipmentToolbar } from '../components/EquipmentToolbar';
import { useEquipmentSearch } from '../hooks/useEquipment';
import { useEquipmentFilter } from '../hooks/useEquipmentFilter';

export function EquipmentPage() {
  const { filter, change, setPage } = useEquipmentFilter();
  const equipment = useEquipmentSearch(filter);

  return (
    <PageLayout title="Sportszerek" description="Minden, amit kölcsönadunk. Bérelni belépés után tudsz.">
      <div className="panel mb-4 p-3 sm:p-4">
        <EquipmentToolbar filter={filter} onChange={change} />
      </div>
      <EquipmentGrid
        query={equipment}
        onPageChange={setPage}
        className="md:grid-cols-3 lg:grid-cols-4"
        renderCard={(item, open) => (
          <EquipmentCard
            key={item.id}
            equipment={item}
            onOpen={open}
            stock={`${item.count} db`}
            action={
              <Button asChild size="sm">
                <Link to={`/renting?equipment=${item.id}`} aria-label={`Bérlés: ${item.name}`}>
                  Bérlés
                </Link>
              </Button>
            }
          />
        )}
      />
    </PageLayout>
  );
}
