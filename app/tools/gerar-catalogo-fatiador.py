# Gera app/src/base/fatiador-catalogo.js (v5.24, aba Receitas de impressao).
# Uso: python3 app/tools/gerar-catalogo-fatiador.py app/src/base/fatiador-catalogo.js <pasta do OrcaSlicer clonado> <Metadata/project_settings.config de um .3mf da Kobra X>
# Do OrcaSlicer usa: src/libslic3r/PrintConfig.cpp (nomes e opcoes), src/slic3r/GUI/Tab.cpp (abas e grupos),
# localization/i18n/pt_BR (traducao) e resources/profiles/Anycubic/process (perfis da Kobra X).
# Do .3mf (salvo pelo Anycubic Slicer Next) usa os valores de fabrica do proprio fatiador da Anycubic.
import re, json, sys, os, glob
O=sys.argv[2] if len(sys.argv)>2 else '/tmp/orca'
PJ=sys.argv[3] if len(sys.argv)>3 else '/tmp/cfgx/Metadata/project_settings.config'
src=open(O+'/src/libslic3r/PrintConfig.cpp',encoding='utf8').read()
src=re.sub(r'#if 0.*?#endif','',src,flags=re.S)
tab=open(O+'/src/slic3r/GUI/Tab.cpp',encoding='utf8').read()
po=open(O+'/localization/i18n/pt_BR/OrcaSlicer_pt_BR.po',encoding='utf8').read()
# --- po
tr={}
for m in re.finditer(r'^msgid ((?:"(?:[^"\\]|\\.)*"[ \t]*\n?)+)msgstr ((?:"(?:[^"\\]|\\.)*"[ \t]*\n?)+)',po,re.M):
    def j(s): return ''.join(re.findall(r'"((?:[^"\\]|\\.)*)"',s)).replace('\\"','"').replace('\\n','\n')
    a,b=j(m.group(1)),j(m.group(2))
    if a and b: tr.setdefault(a,b)
T=lambda s: tr.get(s,s)
def strs(s): return ''.join(re.findall(r'"((?:[^"\\]|\\.)*)"',s)).replace('\\"','"').replace("\\'","'")
# --- defs
defs={}
blocks=re.split(r'def\s*=\s*this->add\w*\(',src)
for b in blocks[1:]:
    m=re.match(r'"([a-zA-Z0-9_]+)",\s*(co\w+)',b)
    if not m: continue
    k,ty=m.group(1),m.group(2)
    b=b.split('\n    }\n')[0]
    lab=re.search(r'def->label\s*=\s*L\(((?:\s*"(?:[^"\\]|\\.)*")+)\s*\)',b)
    if not lab: continue
    lab=strs(lab.group(1))
    full=re.search(r'def->full_label\s*=\s*L\(((?:\s*"(?:[^"\\]|\\.)*")+)\s*\)',b)
    cat=re.search(r'def->category\s*=\s*L\("([^"]*)"\)',b)
    side=re.search(r'def->sidetext\s*=\s*L?\(?"([^"]*)"',b)
    tip=re.search(r'def->tooltip\s*=\s*L\(((?:\s*"(?:[^"\\]|\\.)*")+)\s*\)',b)
    ev=re.findall(r'def->enum_values\.push_back\("([^"]*)"\)',b)
    el=[strs(x) for x in re.findall(r'def->enum_labels\.push_back\(L?\(?((?:\s*"(?:[^"\\]|\\.)*")+)',b)]
    fl=strs(full.group(1)) if full else ''
    d={'l':T(fl or lab),'en':fl or lab,'t':ty}
    if side: d['u']=T(side.group(1))
    if ev and len(el)==len(ev): d['e']=[[v,T(x)] for v,x in zip(ev,el)]
    elif ev: d['e']=[[v,v] for v in ev]
    if tip:
        tt=T(strs(tip.group(1)))
        d['h']=tt.replace('\\n',' ').replace('\n',' ')[:240]
    defs[k]=d
# --- tabs
def pages(fn,end):
    a=tab.index('void %s::build()'%fn); bb=tab.index(end,a); s=tab[a:bb]
    out=[];pg=None;gr=None
    for line in s.split('\n'):
        if line.strip().startswith('//'): continue
        m=re.search(r'add_options_page\(L\("([^"]+)"\)',line)
        if m: pg={'n':T(m.group(1)),'en':m.group(1),'g':[]};out.append(pg);continue
        m=re.search(r'new_optgroup\(L\("([^"]+)"\)',line)
        if m and pg is not None:
            gr={'n':T(m.group(1)),'en':m.group(1),'k':[]}
            if not re.search(r'G-code|Plugin|Notes|Post-processing|Speed definition',m.group(1)): pg['g'].append(gr)
            continue
        for m in re.finditer(r'(?:append_single_option_line|get_option|append_option_line)\(\s*"([a-zA-Z0-9_]+)',line):
            k=m.group(1)
            if gr is not None and k in defs and k not in gr['k']: gr['k'].append(k)
    out=[p for p in out if p['en'] not in ('Dependencies','Notes')]
    for p in out: p['g']=[g for g in p['g'] if g['k']]
    return [p for p in out if p['g']]
    
P=pages('TabPrint','void TabPrint::reload_config')
F=pages('TabFilament','void TabFilament::toggle_options')
for p in F: p['fil']=1
# --- values
pj=json.load(open(PJ))
prof=O+'/resources/profiles/Anycubic/process/'
hq=json.load(open(prof+'0.16mm High Quality @Anycubic Kobra X 0.4 nozzle.json'))
changed=pj['different_settings_to_system'][0].split(';')
def v1(x):
    if isinstance(x,list): return x[0] if x else ''
    return x
used=set(k for p in P+F for g in p['g'] for k in g['k'])
base={}
for k in used:
    if k in changed and k in hq: base[k]=v1(hq[k])
    elif k in pj: base[k]=v1(pj[k])
    elif k in hq: base[k]=v1(hq[k])
profs={}
for f in sorted(glob.glob(prof+'*Kobra X 0.4 nozzle.json')):
    j=json.load(open(f)); n=j['name'].replace(' @Anycubic Kobra X','')
    profs[n]={k:v1(j[k]) for k in used if k in j and str(v1(j[k]))!=str(v1(hq.get(k)))}
out={'pages':P+F,'defs':{k:defs[k] for k in used},'base':base,'profs':profs,'baseProf':'0.16mm High Quality','filName':v1(pj.get('filament_settings_id'))}
js='/* Catalogo do fatiador (Anycubic Slicer Next / OrcaSlicer): abas, nomes em portugues, opcoes e valores de fabrica da Kobra X.\n   Gerado por app/tools/gerar-catalogo-fatiador.py a partir do OrcaSlicer (traducao pt_BR) + um .3mf real do Anycubic Slicer Next 2.0. Nao editar a mao. */\nexport const FATIADOR = '+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';\n'
open(sys.argv[1],'w').write(js)
print(len(used),'ajustes',len(P),'abas impressao',len(F),'abas filamento',round(len(js)/1024),'KB', list(profs))
print([ (p['n'],len(p['g'])) for p in P+F])
for k in ['support_top_z_distance','support_type','enable_support','wall_loops','support_threshold_angle','ironing_type','nozzle_temperature']: print(k, defs.get(k), base.get(k))
