# Setzt touch.html (Touch-Steuerung) ans Ende der Spielseiten in html/. Mehrfach ausführbar.
import pathlib,re,sys
here=pathlib.Path(__file__).parent
block='<!--TOUCH-START-->\n'+(here/'touch.html').read_text(encoding='utf-8')+'<!--TOUCH-END-->\n'
for name in sys.argv[1:] or ['index.html','altstadt.html','blaue-stunde.html']:
    p=here/'html'/name; s=p.read_text(encoding='utf-8')
    s=re.sub(r'<!--TOUCH-START-->.*?<!--TOUCH-END-->\n','',s,flags=re.S)
    p.write_text(s.rstrip('\n')+'\n'+block,encoding='utf-8'); print('ok',name)
