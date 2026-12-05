// Baut index.html aus src/app.html: bettet Pannellum (vendor/), spektron-ordner.js und das Logo ein.
// Aufruf: node tools/bauen.mjs        (mit --pruefen: nur vergleichen, Fehler wenn index.html nicht aktuell ist)
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..');
const lies=p=>fs.readFileSync(path.join(root,p),'utf8');
const js=lies('vendor/pannellum-2.5.6/pannellum.js'),css=lies('vendor/pannellum-2.5.6/pannellum.css'),so=lies('spektron-ordner.js'),logo=lies('tools/logo.svg').trim();
for(const [n,t] of [['pannellum.js',js],['pannellum.css',css],['spektron-ordner.js',so]])if(/<\/(script|style)/i.test(t))throw Error(n+' enthält </script oder </style> – so nicht einbettbar');
let html=lies('src/app.html');
const ersetze=(marke,text)=>{if(!html.includes(marke))throw Error('Marke fehlt: '+marke);html=html.split(marke).join(text);};
ersetze('/*@@PANNELLUM_CSS@@*/',css.trim());ersetze('/*@@PANNELLUM_JS@@*/',js.trim());ersetze('/*@@SPEKTRON_ORDNER@@*/',so.trim());ersetze('<!--@@LOGO@@-->',logo);
const ziel=path.join(root,'index.html');
if(process.argv.includes('--pruefen')){const alt=fs.existsSync(ziel)?fs.readFileSync(ziel,'utf8'):'';if(alt!==html){console.error('index.html ist nicht aktuell – bitte „node tools/bauen.mjs“ ausführen.');process.exit(1);}console.log('index.html ist aktuell.');}
else{fs.writeFileSync(ziel,html);console.log('index.html gebaut ('+Math.round(html.length/1024)+' KB).');}
