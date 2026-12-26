"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { earningsApi } from "@/src/services/admin/earnings.service";
import type { ListParams } from "@/src/types/admin/common.types";
import { adminRetry } from "@/src/utlis/admin/errors";

export const useMyEarnings = (params: ListParams) =>
  useQuery({
    // Under "bookings", so saving one refreshes this too
    queryKey: ["admin", "bookings", "my-earnings", params],
    queryFn: () => earningsApi.mine(params),
    placeholderData: keepPreviousData,
    retry: adminRetry,
  });
