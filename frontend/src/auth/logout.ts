import { toast } from 'sonner';
import { api, errorMessage, isUnauthenticated } from '@/api/client';
import { openAddress } from '@/lib/openAddress';

export async function logout(): Promise<void> {
  try {
    await api.POST('/api/auth/logout');
  } catch (error) {
    // Without a session there is nothing left to end.
    if (!isUnauthenticated(error)) {
      toast.error(errorMessage(error));
      return;
    }
  }
  // A full page load, so nothing personal stays in the memory for the next user of the browser.
  openAddress('/');
}
