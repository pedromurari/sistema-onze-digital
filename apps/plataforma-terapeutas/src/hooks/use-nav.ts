'use client';
import { useMemo } from 'react';
import type { NavItem, NavGroup } from '@/types';
import { useEhAdmin } from '@/lib/admin';

// Itens marcados com soAdmin aparecem só para a equipe IDM.
export function useFilteredNavItems(items: NavItem[]) {
  const { data: ehAdmin } = useEhAdmin();
  return useMemo(() => items.filter((i) => !i.soAdmin || ehAdmin), [items, ehAdmin]);
}

export function useFilteredNavGroups(groups: NavGroup[]) {
  const { data: ehAdmin } = useEhAdmin();
  return useMemo(
    () => groups.map((g) => ({ ...g, items: g.items.filter((i) => !i.soAdmin || ehAdmin) })).filter((g) => g.items.length > 0),
    [groups, ehAdmin]
  );
}
