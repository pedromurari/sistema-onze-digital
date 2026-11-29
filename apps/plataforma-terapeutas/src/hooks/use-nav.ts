'use client';
import { useMemo } from 'react';
import type { NavItem, NavGroup } from '@/types';

// Sem controle de papel por enquanto: o terapeuta vê todo o menu.
export function useFilteredNavItems(items: NavItem[]) {
  return items;
}

export function useFilteredNavGroups(groups: NavGroup[]) {
  return useMemo(() => groups.filter((g) => g.items.length > 0), [groups]);
}
