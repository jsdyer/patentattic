"""Build indexable pages for the exact-number finder and historical examples."""
from datetime import date
from html import escape
import json
from pathlib import Path
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
BASE = 'https://coolcode.ca/patentattic/'
REGISTER = 'https://cipo-opic.ic.gc.ca/opic-cipo/cpd/eng/patent/'
ARCHIVE = 'https://www.canada.ca/en/library-archives/collection/research-help/science-technology/canadian-patents.html'


def anchor(label, url):
    return f'<a href="{escape(url, quote=True)}">{escape(label)}</a>'


def write_pages(dist):
    historic = json.loads((ROOT / 'data/stamps.json').read_text())
    if len({p['number'] for p in historic}) != len(historic):
        raise ValueError('Duplicate historical stamp')
    directory = dist / 'date-my-find'
    directory.mkdir(exist_ok=True)
    (directory / 'grants.json').write_text(json.dumps(historic, ensure_ascii=False))
    paths = ['', 'date-my-find/']

    def page(path, title, intro, body):
        depth = '../' * path.count('/')
        folder = dist / path
        folder.mkdir(exist_ok=True)
        html = f'''<!doctype html><html lang="en-CA"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{escape(title)} · Patent Attic</title><meta name="description" content="{escape(intro,quote=True)}"><link rel="canonical" href="{BASE}{path}"><link rel="stylesheet" href="{depth}style.css"><script defer src="/assets/tool-metrics.js" referrerpolicy="no-referrer"></script></head><body class="patentattic" data-tool-id="patentattic"><a class="skip" href="#main">Skip to content</a><header class="dark"><nav class="wrap">{anchor('CoolCode','https://coolcode.ca/')}{anchor('Patent Attic',depth)}</nav><div class="wrap hero"><div><h1>{escape(title)}</h1><p>{escape(intro)}</p></div></div></header><main class="wrap stamp-page" id="main">{body}</main><footer class="dark"><div class="wrap">{anchor('Patent Attic',depth)}{anchor('Report a correction','https://coolcode.ca/report/?tool=patentattic')}</div></footer></body></html>'''
        (folder / 'index.html').write_text(html)

    links = []
    for p in historic:
        date.fromisoformat(p['grant'])
        path = 'date-my-find/' + p['slug'] + '/'
        paths.append(path)
        ident = 'CA ' + p['number']
        label = p['title'] + ' · ' + ident
        links.append('<li>' + anchor(label, p['slug'] + '/') + ' · Canadian grant ' + escape(p['grant']) + '</li>')
        details = [('Canadian grant number', ident), ('Inventor(s)',p['inventors'])]
        if p.get('filing'):
            details.append(('Application filing year',p['filing']))
        details.append(('Canadian grant date',p['grant']))
        sources = [(f'Original CIPO register record for {ident}', REGISTER + p['number'] + '/summary.html')] + p['sources']
        body = '<section><h2>Read this stamp</h2><dl>' + ''.join('<dt>'+escape(k)+'</dt><dd>'+escape(v)+'</dd>' for k,v in details) + '</dl><p>'+escape(p['description'])+'</p><p>'+escape(p['datesNote'])+'</p></section>'
        body += '<section><h2>Source records</h2><ul>'+''.join('<li>'+anchor(label,url)+'</li>' for label,url in sources)+'</ul><p>'+anchor('Look up another stamped number','../')+'</p></section>'
        page(path,label,p['inventors']+' · Canadian patent granted '+p['grant']+'. Identify the document behind a number stamped on an object.',body)

    body = '''<section><h2>Find the document</h2><p>Choose the country printed with the number. Canadian records include selected historical grants, technology publications and the weekly pre-grant workbook. US utility grant numbers link to the official document.</p><form id="stamp" method="get"><label>Issuing country <select name="country"><option value="CA">Canada</option><option value="US">United States</option></select></label><label>Stamped number <input name="number" required maxlength="32" autocomplete="off" placeholder="CA 116,463"></label><button>Find exact number</button></form><div id="stamp-result" aria-live="polite"></div><noscript>The examples below include dates and original sources. The number finder requires JavaScript.</noscript></section>'''
    body += '<section><h2>Historical Canadian grants</h2><ul>'+''.join(links)+'</ul></section><section><h2>What can a patent date tell you?</h2><p>A filing records an application, publication makes a document public and a grant records the issuing office’s decision. The pre-grant workbook records final fee receipt. Look for a maker’s catalogue, dated sales record or other evidence to establish when an individual object was made.</p><p>'+anchor('Library and Archives Canada guide to Canadian patents, 1869–1919', ARCHIVE)+'</p></section><script type="module" src="./lookup.mjs"></script>'
    page('date-my-find/','Look up a stamped patent number','Identify the patent behind a marking, compare the available dates and open the original register entry.',body)
    sitemap = ET.Element('urlset',xmlns='http://www.sitemaps.org/schemas/sitemap/0.9')
    for path in paths:
        ET.SubElement(ET.SubElement(sitemap,'url'),'loc').text = BASE + path
    ET.ElementTree(sitemap).write(dist / 'sitemap.xml', encoding='utf-8', xml_declaration=True)
