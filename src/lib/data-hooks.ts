import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { listAll, addRow, updateRow, removeRow } from "./db";
import type { Col } from "./types";

export function useCollection<T>(c: Col, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: [c],
    queryFn: () => listAll<T>(c),
    staleTime: 5 * 60_000,
    ...(options.enabled === false ? { enabled: false } : {}),
  });
}
export function useSave(c: Col) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id?: string; data: Record<string, unknown> }) =>
      id ? updateRow(c, id, data).then(() => id) : addRow(c, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: [c] }),
  });
}
export function useRemove(c: Col) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => removeRow(c, id),
    onSuccess: () => qc.invalidateQueries({ queryKey: [c] }),
  });
}
