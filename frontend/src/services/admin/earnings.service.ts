import { axiosInstance } from "@/src/utlis/axiosInstance";
import type { ListParams } from "@/src/types/admin/common.types";
import type { MyEarnings } from "@/src/types/admin/earnings.types";
import { cleanParams } from "./access.service";

export const earningsApi = {
  mine: async (params: ListParams): Promise<MyEarnings> =>
    (
      await axiosInstance.get<{ data: MyEarnings }>("/earnings/me", {
        params: cleanParams(params),
      })
    ).data.data,
};
