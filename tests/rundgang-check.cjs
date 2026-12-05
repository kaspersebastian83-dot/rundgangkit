// RundgangKit – Prüfung im echten Browser mit erfundenen Daten: node tests/rundgang-check.cjs
// Braucht Playwright (NODE_PATH auf ein node_modules mit „playwright“). Legt im privaten Dateisystem des Browsers (OPFS) einen
// Archivordner mit erfundenen Projekten und gezeichneten 360°-Bildern an, merkt ihn wie die Projektzentrale in IndexedDB
// „mosaik-suite“ und öffnet RundgangKit mit #projekt=… . Bildschirmfotos landen in tests/out/.
// Alle Anfragen außer an den eigenen Testserver werden blockiert und gezählt (die App muss ohne Internet laufen).
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path'),{chromium}=require('playwright');
const root=path.join(__dirname,'..'),out=path.join(__dirname,'out');fs.mkdirSync(out,{recursive:true});
const PROJ='26.0700 Teststr. Testdorf Dr.Ka',LEER='26.0701 Ohnefotos Dr.Ka',ALT='25.0100 Altbau Dr.Ka';
const schritt=t=>console.log('✓ '+t);
(async()=>{
  const server=http.createServer((req,res)=>{const f=path.join(root,decodeURIComponent(new URL(req.url,'http://x').pathname).replace(/^\/+/,'')||'index.html');
    if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);res.end();return;}res.writeHead(200,{'content-type':f.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream'});res.end(fs.readFileSync(f));});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));const basis=`http://127.0.0.1:${server.address().port}`,url=basis+'/index.html';
  const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const ctx=await browser.newContext({viewport:{width:1400,height:860}}),fehler=[],fremd=[];
  await ctx.route('**/*',r=>{const u=r.request().url();if(u.startsWith(basis)||u.startsWith('blob:')||u.startsWith('data:'))return r.continue();fremd.push(u);return r.abort();});
  // wie GlasKit: das Lesen von „archiv“ liefert den Testordner aus dem OPFS
  await ctx.addInitScript(()=>{const get=IDBObjectStore.prototype.get;window.__idb=[];
    IDBObjectStore.prototype.get=function(k){window.__idb.push(`${this.transaction.db.name}/${this.name}/${k}`);if(k!=='archiv')return get.call(this,k);
      const q={result:undefined,error:null,onsuccess:null,onerror:null};
      navigator.storage.getDirectory().then(r=>r.getDirectoryHandle('Mosaik Archivordner')).then(h=>{q.result=h;q.onsuccess&&q.onsuccess();},()=>{q.result=undefined;q.onsuccess&&q.onsuccess();});return q;};});
  const neueSeite=async()=>{const p=await ctx.newPage();p.on('pageerror',e=>fehler.push(e.message));p.on('console',m=>{if(m.type()==='error')fehler.push('console: '+m.text());});return p;};
  let page=await neueSeite();
  const shot=async(n,p=page)=>{await p.waitForTimeout(500);await p.screenshot({path:path.join(out,n+'.png')});};
  await page.goto(url);
  assert.equal(await page.locator('#version').textContent(),'v'+await page.evaluate(()=>VERSION));
  assert.ok(await page.evaluate(()=>WEBGL),'WebGL fehlt im Test-Chrome');
  assert.ok(await page.evaluate(()=>typeof pannellum==='object'&&typeof pannellum.viewer==='function'),'Pannellum nicht geladen');
  schritt('Seite lädt, Pannellum eingebettet, WebGL da');

  // Archiv anlegen (nur ASCII-Dateinamen: die Test-Chromes können im OPFS keine Umlaute)
  await page.evaluate(async([PROJ,LEER,ALT])=>{
    const r=await navigator.storage.getDirectory();for await(const [n] of r.entries())await r.removeEntry(n,{recursive:true});
    const archiv=await r.getDirectoryHandle('Mosaik Archivordner',{create:true}),schreibe=async(d,n,t)=>{const w=await (await d.getFileHandle(n,{create:true})).createWritable();await w.write(t);await w.close();};
    const bild=(w,h,farbe,text)=>{const c=new OffscreenCanvas(w,h),x=c.getContext('2d');const g=x.createLinearGradient(0,0,w,0);g.addColorStop(0,farbe);g.addColorStop(1,'#223');x.fillStyle=g;x.fillRect(0,0,w,h);
      x.fillStyle='#fff';x.font=`bold ${Math.round(h/10)}px sans-serif`;for(let i=0;i<4;i++)x.fillText(text,i*w/4+20,h/2);x.fillStyle='#7a4';x.fillRect(w/2-60,h*.35,120,h*.3);return c.convertToBlob({type:'image/jpeg',quality:.8});};
    const pj=await archiv.getDirectoryHandle(PROJ,{create:true}),sp=await pj.getDirectoryHandle('_Spektron',{create:true});
    await schreibe(sp,'_Projekt.json',JSON.stringify({nr:'26.0700'}));
    const f360=await (await pj.getDirectoryHandle('Fotos',{create:true})).getDirectoryHandle('360',{create:true});
    await schreibe(f360,'Kueche.jpg',await bild(6000,3000,'#c96','KUECHE'));
    const unter=await f360.getDirectoryHandle('Termin 2',{create:true});
    await schreibe(unter,'Flur.jpg',await bild(4096,2048,'#69c','FLUR'));
    await schreibe(f360,'Handyfoto.jpg',await bild(3000,2000,'#999','FLACH'));
    await schreibe(f360,'VID_001.insp','keine echte Kameradatei');
    await archiv.getDirectoryHandle(LEER,{create:true}).then(d=>d.getDirectoryHandle('_Spektron',{create:true}));
    await archiv.getDirectoryHandle(ALT,{create:true});
  },[PROJ,LEER,ALT]);
  const lies=async(p,pfad)=>p.evaluate(async([PROJ,pfad])=>{let d=await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner');d=await d.getDirectoryHandle(PROJ);
    const t=pfad.split('/');for(const n of t.slice(0,-1))d=await d.getDirectoryHandle(n);const f=await (await d.getFileHandle(t.at(-1))).getFile();
    if(/\.jpe?g$/.test(pfad)){const b=await createImageBitmap(f);const r={w:b.width,h:b.height,size:f.size,mod:f.lastModified};b.close();return r;}return{text:await f.text(),mod:f.lastModified};},[PROJ,pfad]);

  // 1) Aus der Projektzentrale öffnen → Fotos werden gefunden, verkleinert, gespeichert
  await page.goto(url+'#projekt='+encodeURIComponent(PROJ));
  await page.waitForFunction(()=>S.rg&&S.rg.raeume.length===3&&!document.getElementById('arbeit').classList.contains('auf')&&S.gespeichertUm,null,{timeout:60000});
  await page.waitForFunction(()=>S.viewer&&S.viewer.isLoaded&&S.viewer.isLoaded(),null,{timeout:30000});
  assert.equal(await page.locator('#pName').textContent(),PROJ);
  assert.equal(await page.getAttribute('#lnkRueck','href'),`../rueckmeldung/?app=rundgangkit&version=${await page.evaluate(()=>VERSION)}&projekt=26.0700`);
  assert.equal(await page.textContent('#lnkRueck'),'💬 Rückmeldung ↗');
  const rg=JSON.parse((await lies(page,'_Spektron/RundgangKit/_Rundgang.json')).text);
  assert.equal(rg.format,'spektron-rundgang');assert.equal(rg.projekt,'26.0700');
  assert.deepEqual(rg.raeume.map(r=>[r.id,r.datei,r.titel]),[['r1','Handyfoto.jpg','Handyfoto'],['r2','Kueche.jpg','Kueche'],['r3','Termin 2/Flur.jpg','Flur']]);
  assert.equal(rg.raeume[0].kein360,true);assert.equal(rg.raeume[0].kopie,undefined);
  assert.equal(rg.start,'r1');   // erster Raum – aber ohne Bild; gezeigt wird der erste sichtbare
  assert.equal(await page.evaluate(()=>S.aktuell),'r2');
  const k2=await lies(page,'_Spektron/RundgangKit/Bilder/r2.jpg'),k3=await lies(page,'_Spektron/RundgangKit/Bilder/r3.jpg'),v2=await lies(page,'_Spektron/RundgangKit/Vorschau/r2.jpg');
  assert.deepEqual([k2.w,k2.h],[4096,2048]);assert.deepEqual([k3.w,k3.h],[4096,2048]);assert.deepEqual([v2.w,v2.h],[480,240]);
  const o=await lies(page,'Fotos/360/Kueche.jpg');assert.deepEqual([o.w,o.h],[6000,3000],'Original verändert');
  assert.equal(await page.evaluate(()=>S.insp),1);
  const gelb=await page.locator('#seite .gelb').allTextContents();
  assert.ok(gelb.some(t=>/kein 360°-Foto.*Handyfoto/.test(t)),gelb.join('|'));assert.ok(gelb.some(t=>/Kameraformat/.test(t)));
  assert.ok(gelb.some(t=>/Noch keine Durchgänge/.test(t)));
  assert.match(await page.locator('#pInfo').textContent(),/2 Räume im Rundgang · 1 weitere/);
  assert.ok((await page.evaluate(()=>window.__idb)).includes('mosaik-suite/kv/archiv'));
  await shot('1-projekt-offen');
  schritt('Projekt aus der Projektzentrale: 3 Fotos erkannt, 6000er verkleinert auf 4096 × 2048, flaches Foto gemeldet, .insp gemeldet, Original unverändert');

  // 2) Bearbeiten: Durchgang setzen (Klick ins Bild), Raum umbenennen, Startblick
  await page.click('#mBearbeiten');
  await page.waitForFunction(()=>S.viewer&&S.viewer.isLoaded());
  await page.selectOption('#zielWahl','r3');
  assert.match(await page.locator('#hinweis').textContent(),/Klick jetzt im Bild auf die Tür zu „Flur“/);
  const box=await page.locator('#pano').boundingBox();
  await page.mouse.click(box.x+box.width*0.5,box.y+box.height*0.55);
  await page.waitForFunction(()=>S.rg.raeume[1].durchgaenge.length===1);
  const d=await page.evaluate(()=>S.rg.raeume[1].durchgaenge[0]);
  assert.equal(d.ziel,'r3');assert.equal(d.id,'d1');assert.ok(Math.abs(d.yaw)<15&&d.pitch<0&&d.pitch>-20,JSON.stringify(d));
  await page.fill('#raumName','Kueche EG');await page.locator('#raumName').dispatchEvent('change');
  await page.evaluate(()=>S.viewer.setYaw(42,false));await page.click('#bBlick');
  await page.waitForFunction(()=>document.getElementById('stand').textContent.startsWith('Gespeichert'));
  await page.waitForTimeout(900);
  let gespeichert=JSON.parse((await lies(page,'_Spektron/RundgangKit/_Rundgang.json')).text);
  assert.equal(gespeichert.raeume[1].titel,'Kueche EG');assert.equal(Math.round(gespeichert.raeume[1].blick.yaw),42);
  assert.deepEqual(gespeichert.raeume[1].durchgaenge,[d]);assert.equal(gespeichert.zaehler.durchgang,1);
  assert.ok(JSON.parse((await lies(page,'_Spektron/RundgangKit/_Rundgang.vorher.json')).text).format==='spektron-rundgang');
  await page.waitForSelector('.durchgang');
  await shot('2-bearbeiten');
  // Durchgang zurück, dann Klick auf den Durchgang im Bearbeiten-Modus → Menü statt Raumwechsel
  await page.evaluate(()=>S.viewer.loadScene('r3'));await page.waitForFunction(()=>S.aktuell==='r3'&&S.viewer.isLoaded());
  await page.selectOption('#zielWahl','r2');await page.mouse.click(box.x+box.width*0.3,box.y+box.height*0.5);
  await page.waitForFunction(()=>S.rg.raeume[2].durchgaenge.length===1&&S.rg.raeume[2].durchgaenge[0].id==='d2');
  await page.waitForSelector('.durchgang');await page.locator('.durchgang').first().click({force:true});
  await page.waitForSelector('#menue.auf');assert.match(await page.locator('#menue').textContent(),/Durchgang nach „Kueche EG“.*Hingehen.*Löschen/);
  assert.equal(await page.evaluate(()=>S.aktuell),'r3');
  await page.keyboard.press('Escape');
  schritt('Bearbeiten: Durchgänge per Klick gesetzt (hin und zurück), Name und Startblick gespeichert, Sicherung „vorher“ da, Klick auf Durchgang öffnet Menü');

  // 3) Ansehen: Klick auf den Durchgang wechselt den Raum, Startblick des Ziels
  await page.click('#mAnsehen');await page.waitForFunction(()=>S.viewer.isLoaded());
  await page.waitForSelector('.durchgang');
  await page.evaluate(()=>{const d=S.rg.raeume[2].durchgaenge[0];S.viewer.lookAt(d.pitch,d.yaw,100,false);});await page.waitForTimeout(300);
  await page.locator('.durchgang').first().click({force:true});
  await page.waitForFunction(()=>S.aktuell==='r2'&&S.viewer.isLoaded());
  await page.waitForTimeout(700);
  assert.ok(Math.abs(await page.evaluate(()=>S.viewer.getYaw())-42)<1,'Startblick nicht übernommen');
  await shot('3-ansehen');
  schritt('Ansehen: Durchgang führt in den anderen Raum, Startblick wird benutzt');

  // 4) Neu laden: nichts wird neu verkleinert, alles noch da
  await page.close();page=await neueSeite();
  await page.goto(url+'#projekt='+encodeURIComponent(PROJ));
  await page.waitForFunction(()=>S.rg&&S.rg.raeume.length===3&&S.viewer&&S.viewer.isLoaded(),null,{timeout:30000});
  assert.equal((await lies(page,'_Spektron/RundgangKit/Bilder/r2.jpg')).mod,k2.mod,'Arbeitskopie wurde unnötig neu gemacht');
  assert.equal(await page.evaluate(()=>S.rg.raeume[1].titel),'Kueche EG');
  assert.equal(await page.evaluate(()=>S.rg.raeume[2].durchgaenge.length),1);
  schritt('Neu geladen: Rundgang wie gespeichert, keine Arbeitskopie neu gemacht');

  // 5) Neues Foto über „360°-Fotos hinzufügen …“ (Datei wird kopiert, nie überschrieben) und gelöschtes Original
  await page.evaluate(async()=>{const c=new OffscreenCanvas(5000,2500),x=c.getContext('2d');x.fillStyle='#4a8';x.fillRect(0,0,5000,2500);
    const b=await c.convertToBlob({type:'image/jpeg'});await fotosHinzufuegen([new File([b],'Bad.jpg',{type:'image/jpeg'}),new File([b],'Notiz.txt')]);});
  await page.waitForFunction(()=>S.rg.raeume.length===4&&S.viewer&&S.viewer.isLoaded(),null,{timeout:30000});
  assert.equal(await page.evaluate(()=>S.rg.raeume[3].id+' '+S.rg.raeume[3].datei),'r4 Bad.jpg');
  assert.deepEqual(await lies(page,'Fotos/360/Bad.jpg').then(b=>[b.w,b.h]),[5000,2500]);
  assert.ok((await page.locator('#seite .gelb').allTextContents()).some(t=>/Notiz\.txt“ ist kein JPG/.test(t)));
  schritt('„360°-Fotos hinzufügen …“: JPG nach Fotos\\360 kopiert und als Raum r4 aufgenommen, Nicht-JPG gemeldet');

  // 6) Schutz vor Überschreiben: Datei wird woanders gespeichert → keine stille Überschreibung
  await page.waitForTimeout(300);
  await page.evaluate(async PROJ=>{const d=await (await (await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner')).getDirectoryHandle(PROJ)).getDirectoryHandle('_Spektron')).getDirectoryHandle('RundgangKit');
    const f=await (await d.getFileHandle('_Rundgang.json')).getFile();const o=JSON.parse(await f.text());o.raeume[1].titel='Von anderem PC';await new Promise(r=>setTimeout(r,20));
    const w=await (await d.getFileHandle('_Rundgang.json')).createWritable();await w.write(JSON.stringify(o));await w.close();},PROJ);
  await page.click('#mBearbeiten');await page.waitForSelector('#raumName');
  await page.fill('#raumName','Meine Aenderung');await page.locator('#raumName').dispatchEvent('change');
  await page.waitForFunction(()=>!document.getElementById('start').classList.contains('weg'),null,{timeout:5000});
  assert.match(await page.locator('#sTitel').textContent(),/inzwischen woanders geändert/);
  assert.equal(JSON.parse((await lies(page,'_Spektron/RundgangKit/_Rundgang.json')).text).raeume[1].titel,'Von anderem PC');
  await page.click('#sKnoepfe .btn.primary');
  await page.waitForFunction(()=>S.rg&&S.rg.raeume[1].titel==='Von anderem PC'&&S.viewer&&S.viewer.isLoaded(),null,{timeout:30000});
  await page.click('#mAnsehen');
  schritt('Gleichzeitig woanders gespeichert: nichts überschrieben, Hinweis und „Projekt neu laden“');

  // 7) Als Datei weitergeben: eine HTML-Datei, läuft ohne Spektron und ohne Netz, Durchgänge funktionieren
  const html=await page.evaluate(async()=>await (await weitergabeBauen()).text());
  assert.ok(html.length>200000&&html.includes('Pannellum 2.5.6'));
  assert.ok(!/src=["']https?:/i.test(html),'Weitergabe lädt etwas aus dem Netz');   // nur der „Über Pannellum“-Link zeigt auf pannellum.org
  fs.writeFileSync(path.join(out,'weitergabe.html'),html);
  const p2=await neueSeite();await p2.goto(basis+'/tests/out/weitergabe.html');
  await p2.waitForFunction(()=>typeof v==='object'&&v.isLoaded&&v.isLoaded(),null,{timeout:30000});
  assert.equal(await p2.evaluate(()=>v.getScene()),'r2');
  assert.deepEqual(await p2.locator('#raeume button').allTextContents(),['Von anderem PC','Flur','Bad']);
  await p2.evaluate(()=>{const d=D.raeume.find(r=>r.id==='r2').durchgaenge[0];v.lookAt(d.pitch,d.yaw,100,false);});await p2.waitForTimeout(300);
  await p2.locator('.durchgang').first().click({force:true});
  await p2.waitForFunction(()=>v.getScene()==='r3');
  await shot('7-weitergabe',p2);
  // am Handy (schmal, Touch)
  const handy=await browser.newContext({viewport:{width:390,height:780},isMobile:true,hasTouch:true});await handy.route('**/*',r=>{const u=r.request().url();if(u.startsWith(basis)||u.startsWith('data:')||u.startsWith('blob:'))return r.continue();fremd.push(u);return r.abort();});
  const p3=await handy.newPage();p3.on('pageerror',e=>fehler.push('handy: '+e.message));await p3.goto(basis+'/tests/out/weitergabe.html');
  await p3.waitForFunction(()=>typeof v==='object'&&v.isLoaded&&v.isLoaded(),null,{timeout:30000});await shot('7-weitergabe-handy',p3);await handy.close();
  schritt(`Als Datei weitergeben: eine HTML-Datei (${Math.round(html.length/1048576*10)/10} MB), läuft eigenständig, auch schmal/Touch, Durchgang wechselt den Raum`);

  // 8) Andere Ordner: Projekt ohne Fotos, Projekt vor Spektron
  await page.goto(url+'#projekt='+encodeURIComponent(LEER));
  await page.waitForFunction(()=>/noch keinen Ordner „Fotos\\360“/.test(document.getElementById('sText').textContent));
  assert.deepEqual(await page.locator('#sKnoepfe .btn').allTextContents(),['360°-Fotos hinzufügen …','Neu einlesen','Projektordner öffnen']);
  await shot('8-leer');
  await page.goto(url+'#projekt='+encodeURIComponent(ALT));
  await page.waitForFunction(()=>/Zeit vor Spektron/.test(document.getElementById('sText').textContent));
  assert.equal(await page.evaluate(async()=>{let n=0;for await(const _ of (await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner')).getDirectoryHandle('25.0100 Altbau Dr.Ka')).values())n++;return n;}),0,'Altprojekt wurde verändert');
  schritt('Projekt ohne Fotos: Anleitung + Knöpfe; Projekt vor Spektron: Hinweis, nichts angelegt');

  // 9) Beispiel ohne Projekt
  await page.goto(url);await page.click('text=Beispiel ansehen');
  await page.waitForFunction(()=>S.demo&&S.viewer&&S.viewer.isLoaded());
  assert.equal(await page.locator('#stand').textContent(),'Beispiel – Änderungen werden nicht gespeichert.');
  await shot('9-beispiel');
  schritt('Beispiel-Rundgang ohne Projekt');

  assert.deepEqual(fremd,[],'Anfragen ins Netz: '+fremd.join(', '));
  assert.deepEqual(fehler,[],'Fehler im Browser:\n'+fehler.join('\n'));
  schritt('Keine Anfrage ins Internet, keine Fehler im Browser');
  await browser.close();server.close();console.log('Alle Prüfungen grün.');
})().catch(e=>{console.error(e);process.exit(1);});
