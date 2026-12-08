/* Navbar e rodapé no padrão do site institucional (NavbarComecar / SiteFooter do apps/membros).
   O funil roda como export estático servido em idmpsi.com.br/mapa-2027, então os links do site
   são absolutos para a raiz do domínio (não passam pelo basePath). */

const SITE = "https://www.idmpsi.com.br";
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

function Marca({ size = 30 }: { size?: number }) {
  return (
    <span className="flex items-center gap-2.5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`${BASE}/idm/despertamente-simbolo-branco.png`} alt="IDM" width={size} height={size} className="object-contain" />
      <span className="display whitespace-nowrap text-[14px] text-white sm:text-[15px]" style={{ letterSpacing: 0 }}>
        Instituto <span className="text-gold">Despertamente</span>
      </span>
    </span>
  );
}

export function IdmHeader() {
  return (
    <nav className="no-print sticky top-0 z-40 border-b border-line bg-deep">
      <div className="wrap flex h-[64px] items-center justify-between gap-6">
        <a href={`${SITE}/`} aria-label="Instituto Despertamente">
          <Marca />
        </a>
        <div className="hidden items-center gap-7 text-sm text-white/65 md:flex">
          <a href={`${SITE}/programas`} className="hover:text-white">Programas</a>
          <a href={`${SITE}/programas/mentoria-nps`} className="hover:text-white">Método NPS</a>
          <a href={`${SITE}/blog`} className="hover:text-white">Blog</a>
          <a href={`${SITE}/contato`} className="hover:text-white">Contato</a>
        </div>
        <a href={`${BASE}/#calc`} className="whitespace-nowrap rounded border border-white/15 px-3 py-2 text-xs font-semibold text-white/80 hover:border-white/30">
          Calcular<span className="hidden sm:inline"> grátis</span>
        </a>
      </div>
    </nav>
  );
}

export function IdmFooter() {
  return (
    <footer className="no-print border-t border-line bg-deep">
      <div className="wrap grid gap-8 py-12 sm:grid-cols-3">
        <div className="space-y-3">
          <Marca size={26} />
          <p className="max-w-[260px] text-[13px] leading-relaxed text-white/45">
            Transformação humana com psicanálise, PNL, terapia breve e numerologia.
          </p>
        </div>
        <div className="space-y-2 text-[13px]">
          <p className="text-xs font-bold uppercase tracking-widest text-white/45">Instituto</p>
          <a className="block text-white/60 hover:text-white" href={`${SITE}/programas`}>Programas</a>
          <a className="block text-white/60 hover:text-white" href={`${SITE}/metodo`}>Nossa metodologia</a>
          <a className="block text-white/60 hover:text-white" href={`${SITE}/certificado`}>Certificações</a>
        </div>
        <div className="space-y-2 text-[13px]">
          <p className="text-xs font-bold uppercase tracking-widest text-white/45">Legal</p>
          <a className="block text-white/60 hover:text-white" href={`${BASE}/privacidade/`}>Privacidade deste produto</a>
          <a className="block text-white/60 hover:text-white" href={`${SITE}/termos`}>Termos de uso</a>
          <a className="block text-white/60 hover:text-white" href={`${SITE}/contato`}>Contato</a>
        </div>
      </div>
      <div className="wrap border-t border-line py-5 text-center text-xs text-white/40">
        © {new Date().getFullYear()} Instituto Despertamente · GRUPO DESPERTAMENTE · Av. Paulista 1636, sala 1105, São Paulo
      </div>
    </footer>
  );
}
