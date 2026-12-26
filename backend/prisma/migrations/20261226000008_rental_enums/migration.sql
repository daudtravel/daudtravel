-- New values can only be used after this migration commits, so the table that
-- goes with them is in the next one.

-- AlterEnum
ALTER TYPE "BookingType" ADD VALUE 'RENTAL';

-- AlterEnum
ALTER TYPE "PermissionModule" ADD VALUE 'BOOKINGS_RENTAL';
