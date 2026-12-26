import { ConflictException } from '@nestjs/common';

/**
 * Refuses to delete a record others point to. Deleting would silently empty
 * those links and past reports with them; the UI says "deactivate" instead.
 */
export function assertNotInUse(counts: Record<string, number>) {
  if (Object.values(counts).some((count) => count > 0)) {
    throw new ConflictException({ message: 'IN_USE', counts });
  }
}
