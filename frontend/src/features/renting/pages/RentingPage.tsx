import { ShoppingBasket } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import type { Equipment } from '@/api/types';
import { useUser } from '@/auth/useUser';
import { PageLayout } from '@/components/PageLayout';
import { Button } from '@/components/ui/button';
import { EquipmentCard } from '@/features/equipment/components/EquipmentCard';
import { EquipmentGrid } from '@/features/equipment/components/EquipmentGrid';
import { EquipmentToolbar } from '@/features/equipment/components/EquipmentToolbar';
import { useEquipment, useEquipmentSearch } from '@/features/equipment/hooks/useEquipment';
import { useEquipmentFilter } from '@/features/equipment/hooks/useEquipmentFilter';
import { useUrlState } from '@/hooks/useUrlState';
import { toInstants } from '@/lib/time';
import { CartPanel } from '../components/CartPanel';
import { PeriodPicker } from '../components/PeriodPicker';
import { RentingControls, Stock } from '../components/RentingControls';
import { SelectedEquipment } from '../components/SelectedEquipment';
import { useCart } from '../hooks/useCart';
import { useAvailability, useCreateRenting } from '../hooks/useRentings';
import { checkCart, countOf } from '../utils/cart';
import { isExpired } from '../utils/period';

export function RentingPage() {
  const user = useUser();
  const navigate = useNavigate();
  const url = useUrlState();
  const { filter, change, setPage } = useEquipmentFilter();

  const { cart, setCount, setPeriod, clear } = useCart(user.id);
  const { period } = cart;
  const periodExpired = period !== null && isExpired(period);

  const equipment = useEquipmentSearch(filter, period);
  const selectedId = url.get('equipment') || null;
  const selected = useEquipment(selectedId);
  const selectedStock = useAvailability(selectedId ? [selectedId] : [], period);
  const stock = useAvailability(
    cart.items.map((item) => item.equipmentId),
    period,
  );
  const checked = stock.isSuccess && !stock.isPlaceholderData;
  const createRenting = useCreateRenting(() => {
    clear();
    url.remove('equipment');
    toast.success('Elküldtük a bérlési kérést.', {
      description: 'Az állapotát a profilodon követheted.',
      action: { label: 'Profil', onClick: () => void navigate('/profile') },
    });
  });

  const controlsOf = (item: Equipment) => (
    <RentingControls
      equipment={item}
      count={countOf(cart, item.id)}
      canAdd={period !== null && !periodExpired}
      onCountChange={(count) => setCount(item.id, count)}
    />
  );
  const selectedNow = selectedStock.data?.find(({ id }) => id === selectedId) ?? selected.data;

  return (
    <PageLayout title="Bérlés" description="Válassz időszakot, tedd a kosárba a sportszereket, és küldd el a kérést.">
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-6">
        <div className="space-y-4">
          <PeriodPicker period={period} onChange={setPeriod} />
          {selectedNow && (
            <SelectedEquipment
              equipment={selectedNow}
              controls={controlsOf(selectedNow)}
              onDismiss={() => url.remove('equipment')}
            />
          )}
          <div className="panel p-3 sm:p-4">
            <EquipmentToolbar filter={filter} onChange={change} />
          </div>
          <EquipmentGrid
            query={equipment}
            onPageChange={setPage}
            className="md:grid-cols-3"
            renderCard={(item, open) => (
              <EquipmentCard
                key={item.id}
                equipment={item}
                onOpen={open}
                highlighted={countOf(cart, item.id) > 0}
                stock={<Stock equipment={item} />}
                action={controlsOf(item)}
              />
            )}
          />
        </div>
        <div className="lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto">
          <CartPanel
            period={period}
            periodExpired={periodExpired}
            lines={checkCart(cart, stock.data, checked)}
            checked={checked}
            sending={createRenting.isPending}
            onCountChange={setCount}
            onClear={clear}
            onSend={() => period && createRenting.mutate({ ...toInstants(period), items: cart.items })}
          />
        </div>
      </div>
      {cart.items.length > 0 && (
        // On small screens the cart is below the list, this leads to it.
        <Button
          size="lg"
          className="sticky bottom-4 z-30 mt-4 ml-auto flex w-fit shadow-lg lg:hidden"
          onClick={() => document.getElementById('cart')?.scrollIntoView({ behavior: 'smooth' })}
        >
          <ShoppingBasket aria-hidden />
          Kosár ({cart.items.length})
        </Button>
      )}
    </PageLayout>
  );
}
