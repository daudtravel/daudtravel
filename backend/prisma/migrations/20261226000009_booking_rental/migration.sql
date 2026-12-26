-- CreateTable
CREATE TABLE "booking_rentals" (
    "booking_id" TEXT NOT NULL,
    "owner_name" TEXT,
    "owner_phone" TEXT,
    "deposit_amount" DECIMAL(12,2),
    "deposit_returned" BOOLEAN NOT NULL DEFAULT false,
    "deposit_returned_at" TIMESTAMP(3),
    "handover_date" DATE,
    "handover_time" TEXT,
    "handover_place" TEXT,
    "handover_mileage" INTEGER,
    "handover_fuel" TEXT,
    "handover_notes" TEXT,
    "return_date" DATE,
    "return_time" TEXT,
    "return_place" TEXT,
    "return_mileage" INTEGER,
    "return_fuel" TEXT,
    "return_notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "booking_rentals_pkey" PRIMARY KEY ("booking_id")
);

-- AddForeignKey
ALTER TABLE "booking_rentals" ADD CONSTRAINT "booking_rentals_booking_id_fkey" FOREIGN KEY ("booking_id") REFERENCES "bookings"("id") ON DELETE CASCADE ON UPDATE CASCADE;
