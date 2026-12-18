import { useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import {
  createDefaultPermissions,
  loadUserPermissions,
  saveUserPermissions,
  type UserAccessPermissions,
} from "@/lib/user-access";

export const USER_PERMISSIONS_QUERY_KEY = ["user-access-permissions"] as const;

export function getUserPermissionsQueryKey(userId?: string | null | undefined) {
  return [...USER_PERMISSIONS_QUERY_KEY, userId ?? "anonymous"] as const;
}

export function useUserPermissions(userId?: string | null | undefined) {
  const queryClient = useQueryClient();
  const queryKey = getUserPermissionsQueryKey(userId);

  const query = useQuery<UserAccessPermissions>({
    queryKey,
    enabled: Boolean(userId),
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    initialData: () => createDefaultPermissions(false),
    queryFn: async () => {
      if (!userId) return createDefaultPermissions(false);
      return loadUserPermissions(userId);
    },
  });

  const invalidate = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey });
  }, [queryClient, queryKey]);

  const updatePermissions = useCallback(
    async (nextPerms: UserAccessPermissions) => {
      if (!userId) {
        return { ok: false, persistedRemote: false };
      }
      const res = await saveUserPermissions(userId, nextPerms);
      queryClient.setQueryData(queryKey, nextPerms);
      await queryClient.invalidateQueries({ queryKey });
      return res;
    },
    [userId, queryClient, queryKey],
  );

  return {
    permissions: query.data ?? createDefaultPermissions(false),
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    refetch: query.refetch,
    invalidate,
    updatePermissions,
  };
}