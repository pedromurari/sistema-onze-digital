---
name: pesquisa-mercado
description: Agente vasculhador de mercado do IDM. Use antes de escrever copy ou roteiro de anúncio de qualquer produto (Formação em Psicanálise, NPS, Divã, Sociedade, NPA...), ou quando pedirem "ver o que o mercado/concorrente está rodando". Varre a Biblioteca de Anúncios da Meta (texto E vídeo), YouTube/Instagram do nicho, e entrega um relatório de padrões + ângulos de diferenciação para o nosso produto.
---

# Pesquisa de mercado (nicho do produto)

Objetivo: descobrir o que está **convertendo agora** no nicho e devolver isso como matéria-prima de copy, já com o que o IDM tem de diferente. Modelar é permitido; copiar frase, não. Nunca usar nome, rosto ou marca de concorrente no nosso material.

## 1. Entrada

- Produto (ex.: Formação em Psicanálise) e as palavras que o público usa para buscá-lo: 3 a 5 termos (ex.: "formação psicanálise", "curso psicanálise", "ser psicanalista", "psicanálise clínica").
- Os fatos do nosso produto (carga horária, preço, diferenciais), tirados do sistema/site, nunca de memória.

## 2. Biblioteca de Anúncios — texto

1. Tool `ads_library_search` (Meta) com `countries:["BR"]`, `ad_active_status:"ACTIVE"`, `limit:50`, um termo por chamada. Dá volume e anunciantes, mas **não traz o texto nem o vídeo**.
2. Para texto e data, abrir no Chrome (Claude in Chrome):
   `https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=BR&q=<termo>&search_type=keyword_unordered&media_type=video`
   A página já vem ordenada por impressões (`sort_data[mode]=total_impressions`). Rolar 6× até o fim e extrair com JS:
   ```js
   const t=document.body.innerText;
   window.__ads=t.split(/Identificação da biblioteca:/).slice(1).map(p=>{const s=p.replace(/\n+/g,' | ');const m=s.match(/Veiculação iniciada em ([^|]+)/);const k=s.indexOf('Patrocinado |');const page=s.slice(0,k).split(' | ').filter(Boolean).slice(-1)[0];const n=(s.match(/(\d+) anúncios usam/)||[])[1]||'1';return {d:m?m[1].trim():'',page,n,body:s.slice(k+14).replace(/ \| /g,' ')}});
   ```
   A saída da ferramenta corta em ~1.000 caracteres: listar `índice|data|nº de cópias|página` primeiro e depois ler os corpos de 3 em 3.
3. **Sinal de anúncio vencedor:** está no topo por impressões, roda há 2+ meses e/ou "N anúncios usam esse criativo" com N alto (a pessoa escalou).

## 3. Biblioteca de Anúncios — assistir os vídeos

As URLs de vídeo são assinadas e a ferramenta bloqueia devolvê-las; não tentar baixar. Assistir dentro da página, montando uma folha de 16 quadros e tirando um screenshot:
```js
const AV=[...document.querySelectorAll('video')];
window.__sheet=async(i,n=16)=>{const v=AV[i];v.muted=true;if(!v.duration||isNaN(v.duration)){v.preload='auto';v.load();await new Promise(r=>{v.onloadedmetadata=r;setTimeout(r,6000)});}
const d=v.duration;let c=document.getElementById('__cv');if(!c){c=document.createElement('canvas');c.id='__cv';document.body.appendChild(c);}
const vw=v.videoWidth||720,vh=v.videoHeight||1280,rows=2,cols=n/rows;let tw=Math.floor(innerWidth/cols),th=Math.floor(tw*vh/vw);if(th*rows>innerHeight){th=Math.floor(innerHeight/rows);tw=Math.floor(th*vw/vh);}
c.width=tw*cols;c.height=th*rows;c.style.cssText=`position:fixed;left:0;top:0;width:${c.width}px;height:${c.height}px;z-index:2147483647;background:#000`;
const g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);g.font='bold 14px sans-serif';
for(let k=0;k<n;k++){const tt=d*(k+0.5)/n;v.currentTime=tt;await new Promise(r=>{v.onseeked=r;setTimeout(r,4000)});g.drawImage(v,(k%cols)*tw,Math.floor(k/cols)*th,tw,th);g.fillStyle='#ff0';g.fillText(tt.toFixed(1)+'s',(k%cols)*tw+4,Math.floor(k/cols)*th+16);}
return [Math.round(d),vw,vh];};
```
`await window.__sheet(i)` + screenshot, em `browser_batch` de 3 a 4 vídeos por vez. O índice `i` dos vídeos segue a ordem dos anúncios (conferir pela página/legenda). As legendas queimadas no vídeo dão a fala; sem legenda, anotar só o visual.

Para cada vídeo, registrar: formato (talking head, objeção e resposta, tipografia sobre foto, montagem, tela do produto, cartela de oferta), gancho dos 3 primeiros segundos, estrutura, CTA e duração.

## 3.1 Preço do concorrente (truque que funciona)

A vitrine do Hotmart (`hotmart.com/marketplace/produtos/<slug>-<ID>`)
**não** expõe preço no HTML, mas o checkout expõe: abrir
`https://pay.hotmart.com/<ID>` — o ID é o sufixo da URL da vitrine — e
procurar o padrão `R$ X ou em N x de R$ Y`. Dá para varrer dezenas de
produtos de uma vez. Order bump e garantia costumam estar numa etapa
renderizada por JavaScript, que a leitura simples **não** alcança: se o
relatório disser "sem bump", escrever que é "não apareceu no que foi
lido", nunca "não existe".

## 4. Fora da Meta (quando o nicho pedir)

- YouTube: títulos e miniaturas dos vídeos mais vistos do termo no último ano (`get_page_text` na busca).
- Instagram: perfis que aparecem como anunciantes recorrentes; os reels fixados.
- Comentários dos anúncios: as objeções reais do público.

## 5. Saída (sempre neste formato)

Salvar em `reports/mercado/<produto>-AAAA-MM-DD.md`:
1. **Volume:** quantos anúncios ativos e quem anuncia mais.
2. **Vencedores:** os 5 a 10 anúncios mais fortes, com data de início, nº de cópias, formato e gancho.
3. **Padrões que se repetem:** ganchos, promessas, provas, ofertas, formatos visuais.
4. **O que está saturado:** ganchos que três ou mais concorrentes usam e devemos evitar.
5. **Espaço livre:** o que ninguém fala e o nosso produto tem (diferencial real, verificado).
6. **Ângulos sugeridos:** 5 a 10 ângulos de copy para o IDM, cada um com 1 gancho de exemplo.

Regras de copy da casa continuam valendo: sem gíria, o sujeito é o IDM (exceto NPS e roteiros do próprio Rodrygo), sem prometer resultado que o produto não entrega, sem "válido por X dias".
