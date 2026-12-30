import { useState } from 'react';
import type { Equipment, Sport } from '@/api/types';
import { ConfirmButton } from '@/components/ConfirmButton';
import { fieldErrorsOf, FormField } from '@/components/FormField';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/Select';
import { Textarea } from '@/components/ui/textarea';
import { EquipmentImage } from '@/features/equipment/components/EquipmentImage';
import {
  useDeleteEquipmentImage,
  useSaveEquipment,
  useUploadEquipmentImage,
} from '@/features/equipment/hooks/useEquipment';
import { FormDialog } from './FormDialog';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

interface Props {
  /** Null for a new one. */
  equipment: Equipment | null;
  sports: Sport[];
  onClose: () => void;
}

export function EquipmentDialog({ equipment, sports, onClose }: Props) {
  const [name, setName] = useState(equipment?.name ?? '');
  const [description, setDescription] = useState(equipment?.description ?? '');
  const [count, setCount] = useState(String(equipment?.count ?? 1));
  const [sportId, setSportId] = useState(equipment?.sport.id ?? '');
  const [file, setFile] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState(equipment?.thumbnailUrl);
  // Set as soon as it exists. If only the image fails, saving again must not create the equipment a second time.
  const [savedId, setSavedId] = useState(equipment?.id);

  const save = useSaveEquipment();
  const upload = useUploadEquipmentImage();
  const deleteImage = useDeleteEquipmentImage();
  const errors = fieldErrorsOf(save.error);
  const fileTooLarge = file !== null && file.size > MAX_IMAGE_BYTES;

  const submit = async () => {
    if (fileTooLarge) return;
    upload.reset();
    try {
      const saved = await save.mutateAsync({ id: savedId, name, description, count: Number(count), sportId });
      setSavedId(saved.id);
      if (file) await upload.mutateAsync({ equipmentId: saved.id, file });
      onClose();
    } catch {
      // The form shows the error.
    }
  };

  return (
    <FormDialog
      title={equipment ? 'Sportszer szerkesztése' : 'Új sportszer'}
      pending={save.isPending || upload.isPending}
      error={save.error ?? upload.error}
      onSave={() => void submit()}
      onClose={onClose}
    >
      <FormField label="Név" error={errors.name}>
        {(control) => (
          <Input {...control} required maxLength={120} value={name} onChange={(event) => setName(event.target.value)} />
        )}
      </FormField>
      <div className="flex flex-wrap gap-4">
        <FormField label="Sport" error={errors.sportId}>
          {(control) => (
            <Select
              {...control}
              required
              columns={2}
              placeholder="Válassz sportot"
              value={sportId}
              options={sports.map(({ id, name }) => ({ value: id, label: name }))}
              onChange={setSportId}
            />
          )}
        </FormField>
        <FormField label="Összes darab" error={errors.count} className="w-32">
          {(control) => (
            <Input
              {...control}
              type="number"
              required
              min={0}
              max={10_000}
              value={count}
              onChange={(event) => setCount(event.target.value)}
            />
          )}
        </FormField>
      </div>
      <FormField label="Leírás" error={errors.description}>
        {(control) => (
          <Textarea
            {...control}
            rows={4}
            maxLength={2_000}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        )}
      </FormField>
      <div className="flex items-start gap-4">
        <EquipmentImage src={imageUrl} className="size-20 shrink-0 rounded-md border" />
        <FormField
          label={imageUrl ? 'Kép cseréje' : 'Kép'}
          hint="JPEG vagy PNG, legfeljebb 5 MB."
          error={fileTooLarge ? 'A kép legfeljebb 5 MB lehet.' : undefined}
          className="min-w-0 flex-1"
        >
          {(control) => (
            <Input
              {...control}
              type="file"
              accept="image/jpeg,image/png"
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            />
          )}
        </FormField>
      </div>
      {equipment && imageUrl && (
        <ConfirmButton
          type="button"
          variant="outline"
          size="sm"
          question="Törlöd a képet?"
          confirmLabel="Kép törlése"
          onConfirm={async () => {
            await deleteImage.mutateAsync(equipment.id);
            setImageUrl(null);
          }}
        >
          Kép törlése
        </ConfirmButton>
      )}
    </FormDialog>
  );
}
