# Arma el HTML de "Ligas de Empresas" desde datos-empresas.py y lo imprime a PDF con Chrome.
# Uso: python3 hacer-pdf.py [salida.pdf]
import html, os, runpy, subprocess, sys
aqui = os.path.dirname(os.path.abspath(__file__))
d = runpy.run_path(os.path.join(aqui, 'datos-empresas.py'))
salida = sys.argv[1] if len(sys.argv) > 1 else os.path.join(aqui, 'Ligas-empresas-EZER.pdf')
e = html.escape
ETIQUETA = {'tu': '<span class="tag">TE TOCA</span>', 'admin': '<span class="tag admin">SOLO ADMINISTRACIÓN</span>', 'empresa': ''}

def tarjeta(t, desc, url, tipo):
    return f'<a class="card {tipo}" href="{e(url)}"><span class="txt"><b>{e(t)}</b><small>{e(desc)}</small></span>{ETIQUETA[tipo]}<span class="arrow">→</span></a>'

def seccion(titulo, sub, color, items, linea=True):
    cards = ''.join(tarjeta(*i) for i in items)
    return f'<section class="etapa{" sin" if not linea else ""}" style="--c:{color}"><h2>{e(titulo)}</h2><p class="sub">{e(sub)}</p>{cards}</section>'

cuerpo = ''.join(seccion(*s) for s in d['SECCIONES'])
panel = seccion('Panel · ver todo de un vistazo', 'Entra con la misma cuenta de /admin. Se actualiza solo cada minuto.', '#1A2E6C', d['PANEL_LIGAS'], False)
guias = seccion('Guías', 'Para repasar el camino completo.', '#5B6584', [(t, s, u, 'empresa') for t, s, u in d['GUIAS']], False)

doc = f'''<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Ligas de Empresas</title>
<link href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600&family=Nunito+Sans:wght@400;600;700;800&display=swap" rel="stylesheet">
<style>
@page {{ size: Letter; margin: 0.45in 0.5in; }}
* {{ box-sizing: border-box; }}
body {{ margin: 0; font-family: 'Nunito Sans', sans-serif; color: #16244F; font-size: 12.5pt; -webkit-print-color-adjust: exact; print-color-adjust: exact; }}
h1 {{ font-family: Fredoka, sans-serif; font-weight: 600; color: #1A2E6C; font-size: 26pt; margin: 0 0 6px; }}
.intro {{ color: #3D4766; line-height: 1.5; margin: 0 0 18px; }}
.intro b {{ color: #E8401C; }}
.etapa {{ position: relative; padding-left: 34px; margin-bottom: 14px; break-inside: auto; }}
.etapa::before {{ content: ''; position: absolute; left: 7px; top: 22px; bottom: -14px; width: 6px; border-radius: 3px; background: var(--c); }}
.etapa::after {{ content: ''; position: absolute; left: 0; top: 4px; width: 20px; height: 20px; border-radius: 50%; border: 5px solid var(--c); background: #fff; }}
.etapa.sin::before {{ display: none; }}
h2 {{ font-family: Fredoka, sans-serif; font-weight: 600; font-size: 16pt; margin: 0; break-after: avoid; }}
.sub {{ margin: 0 0 8px; color: #5B6584; font-size: 11pt; break-after: avoid; }}
.card {{ display: flex; align-items: center; gap: 12px; text-decoration: none; color: inherit; background: #fff; border: 2px solid #DCE1EE; border-radius: 10px; padding: 8px 14px; margin-bottom: 7px; break-inside: avoid; }}
.card.tu {{ border-color: #E8401C; }}
.card.admin {{ border-color: #1A2E6C; border-style: dashed; }}
.txt {{ flex: 1; display: flex; flex-direction: column; }}
.txt b {{ font-weight: 800; font-size: 12.5pt; }}
.txt small {{ color: #5B6584; font-size: 10.5pt; }}
.tag {{ background: #E8401C; color: #fff; border-radius: 99px; padding: 2px 10px; font-size: 8.5pt; font-weight: 800; letter-spacing: .03em; white-space: nowrap; }}
.tag.admin {{ background: #1A2E6C; }}
.arrow {{ color: var(--c); font-size: 15pt; font-weight: 700; }}
.nota {{ background: #F6F7FB; border-radius: 10px; padding: 10px 14px; color: #3D4766; font-size: 11pt; margin: 4px 0 14px; break-inside: avoid; }}
.pie {{ color: #5B6584; font-size: 9pt; margin-top: 8px; }}
</style></head><body>
<h1>Todas las ligas del flujo de Empresas</h1>
<p class="intro">En el orden del camino, de la llegada de la empresa hasta el cierre. <b>Las de borde naranja las usas tú.</b> Las de borde gris las recibe la empresa, por si necesitas reenviarlas.</p>
{cuerpo}
<p class="nota">Las páginas de Airtable piden entrar con tu cuenta de EZER. Si una liga no abre o algo no cuadra, avisa a sistemas.</p>
{panel}
{guias}
<p class="pie">Actualizado el 16 de diciembre de 2026.</p>
</body></html>'''
ruta_html = os.path.join(aqui, 'Ligas-empresas-EZER.html')
open(ruta_html, 'w').write(doc)
chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
subprocess.run([chrome, '--headless=new', '--disable-gpu', '--no-pdf-header-footer', '--virtual-time-budget=8000',
                f'--print-to-pdf={salida}', 'file://' + ruta_html], check=True, capture_output=True)
print(salida)
