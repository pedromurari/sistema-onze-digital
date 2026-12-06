import data from "@/content/es-vida.json";

export type NumberText = {
  name: string; keyword: string; essence: string; gifts: string[]; shadow: string;
  love: string; work: string; path: string; soul: string; outer: string;
};
export type CoupleText = { name: string; text: string; strength: string; watch: string; ritual: string };
export type Aspect = "lifePath" | "expression" | "soul" | "personality";

export const VIDA = data as {
  aspects: Record<Aspect, { title: string; intro: string }>;
  numbers: Record<string, NumberText>;
  couple: Record<string, CoupleText>;
};
