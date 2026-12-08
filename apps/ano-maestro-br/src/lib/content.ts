import pt from "@/content/pt.json";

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

export const CONTENT = { pt };

export const readingFor = (_lang?: unknown) => pt as Reading;
