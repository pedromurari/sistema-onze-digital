import es from "@/content/es.json";
import en from "@/content/en.json";
import type { Lang } from "./copy";

export type YearText = {
  name: string;
  keyword: string;
  summary: string;
  love: string;
  work: string;
  inner: string;
  challenge: string;
  advice: string[];
  affirmation: string;
};

export type MonthText = {
  name: string;
  keyword: string;
  text: string;
  do: string[];
  avoid: string[];
};

export type Reading = {
  universal: { title: string; text: string };
  years: Record<string, YearText>;
  months: Record<string, MonthText>;
};

const CONTENT: Record<Lang, Reading> = { es, en };

export const readingFor = (lang: Lang) => CONTENT[lang];
