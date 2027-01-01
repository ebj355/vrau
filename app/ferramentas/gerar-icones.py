"""Desenha os ícones do app e a arte da Play Store a partir de compartilhado/marca/simbolo.svg (precisa do Chrome e do Playwright)."""
import os, re
from playwright.sync_api import sync_playwright
AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.join(AQUI, '..', '..'); SAIDA = os.path.join(AQUI, '..', 'assets', 'marca')
svg = open(os.path.join(RAIZ, 'compartilhado/marca/simbolo.svg'), encoding='utf8').read()
desenho = ''.join(re.findall(r'<(?:path|circle)[^>]*/>', svg))
assert desenho
def simbolo(px, traco='#fff', ponto='#FFB020', dx=0, dy=0): return f'<svg style="position:absolute;left:50%;top:50%;transform:translate(calc(-50% + {dx}px),calc(-50% + {dy}px))" width="{px}" height="{px}" viewBox="0 0 64 64">{desenho.replace("#0A6B4A", traco).replace("#FFB020", ponto)}</svg>'
fonte = 'file://' + os.path.abspath(os.path.join(AQUI, '..', 'node_modules/@expo-google-fonts/figtree/800ExtraBold/Figtree_800ExtraBold.ttf'))
img = lambda n, s: f'<img src="file://{os.path.abspath(os.path.join(RAIZ, "compartilhado/imagens", n + ".webp"))}" style="position:absolute;{s}">'
logo = re.sub(r'<metadata>.*?</metadata>|<!--.*?-->', '', open(os.path.join(RAIZ, 'compartilhado/marca/logo-negativo.svg'), encoding='utf8').read(), flags=re.S).replace('width="156" height="49"', 'width="270" height="85"')
bola = lambda n, t, x, y: f'<div style="position:absolute;left:{x}px;top:{y}px;width:{t}px;height:{t}px;border-radius:32%;background:#ffffff22"></div>' + img(n, f'left:{x+t*.16}px;top:{y+t*.16}px;width:{t*.68}px')
destaque = f'<div style="position:absolute;left:70px;top:112px">{logo}</div><div style="position:absolute;left:74px;top:240px;font:800 62px F;color:#fff;letter-spacing:-1.5px">Chegou, fechou.</div><div style="position:absolute;left:76px;top:330px;font:800 27px F;color:#CFE5DA">Trabalho de um dia, perto de você</div>' + bola('chef', 170, 640, 60) + bola('sino', 150, 830, 40) + bola('caixa', 160, 590, 260) + bola('moto', 190, 775, 220) + bola('prato', 110, 505, 60)
# nome, largura, altura, fundo, conteúdo. No ícone adaptável o desenho cabe no círculo central de 66%.
ARTES = [('icone.png', 1024, 1024, '#0A6B4A', simbolo(760, dx=0, dy=20)), ('icone-frente.png', 1024, 1024, None, simbolo(590, dx=-5, dy=23)), ('icone-mono.png', 1024, 1024, None, simbolo(590, '#fff', '#fff', dx=-5, dy=23)),
  ('notificacao.png', 96, 96, None, simbolo(84, '#fff', '#fff', dy=2)), ('abertura.png', 800, 800, None, simbolo(700, dy=18)), ('favicon.png', 64, 64, '#0A6B4A', simbolo(48, dy=1)), ('../../../docs/capturas/destaque-play.png', 1024, 500, '#0A6B4A', destaque)]
tmp = '/tmp/vrau-arte.html'
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'))
    for nome, w, h, fundo, corpo in ARTES:
        open(tmp, 'w', encoding='utf8').write(f'<meta charset="utf8"><style>@font-face{{font-family:F;src:url({fonte})}}*{{margin:0}}body{{width:{w}px;height:{h}px;position:relative;overflow:hidden;background:{fundo or "transparent"}}}</style>{corpo}')
        g = b.new_page(viewport={'width': w, 'height': h}); g.goto('file://' + tmp); g.wait_for_timeout(200); alvo = os.path.join(SAIDA, nome); os.makedirs(os.path.dirname(os.path.abspath(alvo)), exist_ok=True); g.screenshot(path=os.path.abspath(alvo), omit_background=fundo is None); g.close()
    b.close()
os.remove(tmp); print('Artes geradas.')
