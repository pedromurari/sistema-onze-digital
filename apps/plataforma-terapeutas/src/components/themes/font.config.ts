import { Figtree, Geist_Mono, Instrument_Serif, JetBrains_Mono } from 'next/font/google';

import { cn } from '@/lib/utils';

// Marca Aurora (02/12/2026): Figtree no texto e no painel, Instrument Serif
// nos títulos de marca (site, entrar, link da bio).
const fontSans = Figtree({ subsets: ['latin'], variable: '--font-sans' });
const fontSerif = Instrument_Serif({ subsets: ['latin'], weight: '400', style: ['normal', 'italic'], variable: '--font-instrument-serif' });
const fontMono = Geist_Mono({ subsets: ['latin'], variable: '--font-mono' });
const fontJetBrainsMono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains-mono' });

export const fontVariables = cn(fontSans.variable, fontSerif.variable, fontMono.variable, fontJetBrainsMono.variable);
