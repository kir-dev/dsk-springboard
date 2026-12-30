import { screen } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';

/** Opens a dropdown and clicks one of its options. */
export async function choose(actions: UserEvent, field: HTMLElement, option: string) {
  await actions.click(field);
  await actions.click(await screen.findByRole('option', { name: option }));
}
