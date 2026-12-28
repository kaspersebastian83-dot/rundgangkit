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
  await ctx.addInitScript(()=>{
    window.mitExif=async(blob,zeit)=>{const z=new TextEncoder().encode(zeit+'\0'),t=new Uint8Array(8+18+4+18+4+z.length),d=new DataView(t.buffer);
      t.set([0x4D,0x4D,0,42]);d.setUint32(4,8);d.setUint16(8,1);d.setUint16(10,0x8769);d.setUint16(12,4);d.setUint32(14,1);d.setUint32(18,30);d.setUint32(22,0);
      d.setUint16(30,1);d.setUint16(32,0x9003);d.setUint16(34,2);d.setUint32(36,z.length);d.setUint32(40,52);d.setUint32(44,0);t.set(z,52);
      const app=new Uint8Array(4+6+t.length),a=new DataView(app.buffer);a.setUint16(0,0xFFE1);a.setUint16(2,2+6+t.length);app.set([0x45,0x78,0x69,0x66,0,0],4);app.set(t,10);
      const j=new Uint8Array(await blob.arrayBuffer());return new Blob([j.slice(0,2),app,j.slice(2)],{type:'image/jpeg'});};
  });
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
    // Kamera-Zeitstempel (EXIF DateTimeOriginal) wie bei echten Fotos einsetzen – Big-Endian-TIFF, IFD0 → Exif-IFD → 0x9003
    const pj=await archiv.getDirectoryHandle(PROJ,{create:true}),sp=await pj.getDirectoryHandle('_Spektron',{create:true});
    await schreibe(sp,'_Projekt.json',JSON.stringify({nr:'26.0700'}));
    const f360=await (await pj.getDirectoryHandle('Fotos',{create:true})).getDirectoryHandle('360',{create:true});
    await schreibe(f360,'Kueche.jpg',await mitExif(await bild(6000,3000,'#c96','KUECHE'),'2026:11:30 10:05:00'));
    const unter=await f360.getDirectoryHandle('Termin 2',{create:true});
    await schreibe(unter,'Flur.jpg',await mitExif(await bild(4096,2048,'#69c','FLUR'),'2026:11:30 10:10:00'));
    await schreibe(f360,'Handyfoto.jpg',await mitExif(await bild(3000,2000,'#999','FLACH'),'2026:11:30 10:00:00'));
    await schreibe(f360,'VID_001.insp','keine echte Kameradatei');
    // PlanKit-Datei (nur gelesen): zwei Blätter, im aktiven eine Probe und ein Brandherd (der zählt nicht als Probe)
    const planBild=async(w,h,t)=>{const c=new OffscreenCanvas(w,h),x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,w,h);x.strokeStyle='#333';x.lineWidth=10;x.strokeRect(20,20,w-40,h-40);
      x.beginPath();x.moveTo(w/2,20);x.lineTo(w/2,h-20);x.stroke();x.fillStyle='#555';x.font='40px sans-serif';x.fillText(t,40,70);
      const b=await c.convertToBlob({type:'image/png'});return await new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result);r.readAsDataURL(b);});};
    const pk=await sp.getDirectoryHandle('PlanKit',{create:true});
    await schreibe(pk,`Probenplan ${PROJ}.probenplan`,JSON.stringify({format:'probenplan',version:7,active:0,
      plan:{name:'EG',width:1000,height:600,data:await planBild(1000,600,'EG')},markers:[{id:'m1',kind:'sample',label:'P1',x:150,y:450},{id:'b1',kind:'fire',label:'B1',x:800,y:100}],
      sheets:[{id:'s0',name:'EG'},{id:'s1',name:'OG',plan:{name:'OG',width:800,height:800,data:await planBild(800,800,'OG')},markers:[]}]}));
    await archiv.getDirectoryHandle(LEER,{create:true}).then(d=>d.getDirectoryHandle('_Spektron',{create:true}));
    await archiv.getDirectoryHandle(ALT,{create:true});
  },[PROJ,LEER,ALT]);
  const lies=async(p,pfad,proj=PROJ)=>p.evaluate(async([PROJ,pfad])=>{let d=await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner');d=await d.getDirectoryHandle(PROJ);
    const t=pfad.split('/');for(const n of t.slice(0,-1))d=await d.getDirectoryHandle(n);const f=await (await d.getFileHandle(t.at(-1))).getFile();
    if(/\.jpe?g$/.test(pfad)){const b=await createImageBitmap(f);const r={w:b.width,h:b.height,size:f.size,mod:f.lastModified};b.close();return r;}return{text:await f.text(),mod:f.lastModified};},[proj,pfad]);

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
  assert.deepEqual(rg.raeume.map(r=>[r.original.aufnahme,r.original.zeitQuelle]),[['2026-11-30T10:00:00','kamera'],['2026-11-30T10:05:00','kamera'],['2026-11-30T10:10:00','kamera']]);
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
  assert.match(await page.locator('#altHinweis').textContent(),/3 Fotos liegen noch im früheren Ordner „Fotos\\360“/);
  await shot('1-projekt-offen');
  schritt('Projekt aus der Projektzentrale: 3 Fotos erkannt, 6000er verkleinert auf 4096 × 2048, flaches Foto gemeldet, .insp gemeldet, Original unverändert');

  // 1b) Fotos aus dem früheren Ordner „Fotos/360“ nach „Fotos/_360“ verschieben (FotoKit liest Unterordner mit „_“ nicht)
  await page.click('#bVerschieben');
  await page.waitForFunction(()=>S.altPfade.size===0&&S.originale.size===3&&S.viewer&&S.viewer.isLoaded(),null,{timeout:30000});
  assert.deepEqual(await lies(page,'Fotos/_360/Kueche.jpg').then(b=>[b.w,b.h,b.size]),[6000,3000,o.size]);
  assert.deepEqual(await lies(page,'Fotos/_360/Termin 2/Flur.jpg').then(b=>[b.w,b.h]),[4096,2048]);
  assert.equal((await lies(page,'Fotos/_360/VID_001.insp')).text,'keine echte Kameradatei');
  assert.equal(await page.evaluate(async PROJ=>{const f=await (await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner')).getDirectoryHandle(PROJ)).getDirectoryHandle('Fotos');
    const n=[];for await(const h of f.values())n.push(h.name);return n.sort().join(',');},PROJ),'_360','alter Ordner nicht aufgeräumt');
  assert.equal((await lies(page,'_Spektron/RundgangKit/Bilder/r2.jpg')).mod,k2.mod,'Arbeitskopie nach dem Verschieben neu gemacht');
  assert.equal(await page.locator('#altHinweis').count(),0);
  assert.deepEqual(await page.evaluate(()=>S.rg.raeume.map(r=>r.datei)),['Handyfoto.jpg','Kueche.jpg','Termin 2/Flur.jpg']);
  schritt('Früherer Ordner „Fotos\\360“: gelber Hinweis, „Verschieben“ bringt alles nach „Fotos\\_360“ (auch Unterordner), alter Ordner weg, nichts neu verkleinert');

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

  // 2b) Grundriss-Karte: Plan aus PlanKit, Standort und Blickrichtung per Klick, Raumwechsel über die Karte
  assert.equal(await page.isVisible('#karte'),true,'Karte fehlt');
  assert.deepEqual(await page.evaluate(()=>S.plan.geschosse.map(g=>[g.key,g.name,g.pw,g.ph,g.proben.length])),[['s0','EG',1000,600,1],['s1','OG',800,800,0]]);
  const imPlan=async(x,y)=>{const L=await page.evaluate(()=>S.karte.lage),b=await page.locator('#karteC').boundingBox();await page.mouse.click(b.x+L.ox+x*L.s,b.y+L.oy+y*L.s);};
  await page.evaluate(()=>S.viewer.loadScene('r2'));await page.waitForFunction(()=>S.aktuell==='r2'&&S.viewer.isLoaded());
  assert.match(await page.locator('#planStand').textContent(),/Noch nicht im Plan/);
  await page.click('#bStandort');
  assert.match(await page.locator('#hinweis').textContent(),/Klick im Plan.*„Kueche EG“/);
  await imPlan(300,300);
  await page.waitForFunction(()=>S.rg.raeume[1].plan&&S.karte.modus==='richtung');
  assert.equal(await page.isVisible('#fadenkreuz'),true);
  let pl=await page.evaluate(()=>S.rg.raeume[1].plan);
  assert.equal(pl.g,'s0');assert.ok(Math.abs(pl.x-300)<3&&Math.abs(pl.y-300)<3,JSON.stringify(pl));assert.deepEqual([pl.pw,pl.ph],[1000,600]);
  await page.evaluate(()=>S.viewer.setYaw(0,false));await page.waitForTimeout(100);
  await imPlan(300,100);    // das Kreuz (yaw 0) zeigt im Plan nach oben → nord = -90
  await page.waitForFunction(()=>Number.isFinite(S.rg.raeume[1].plan.nord)&&!S.karte.modus);
  pl=await page.evaluate(()=>S.rg.raeume[1].plan);assert.ok(Math.abs(pl.nord+90)<2,JSON.stringify(pl));
  assert.equal(await page.isVisible('#fadenkreuz'),false);
  assert.match(await page.locator('#planStand').textContent(),/Standort gesetzt \(EG\) · Blickrichtung ausgerichtet/);
  await page.evaluate(()=>S.viewer.setYaw(90,false));await page.waitForTimeout(300);   // Kegel zeigt jetzt nach rechts
  await shot('2b-karte-bearbeiten');
  // Flur: Standort setzen, Blickrichtung überspringen
  await page.evaluate(()=>S.viewer.loadScene('r3'));await page.waitForFunction(()=>S.aktuell==='r3'&&S.viewer.isLoaded());
  await page.click('#bStandort');await imPlan(700,300);
  await page.waitForFunction(()=>S.karte.modus==='richtung');await page.click('#hinweis button');
  assert.equal(await page.evaluate(()=>S.karte.modus),null);
  assert.equal(await page.evaluate(()=>'nord' in S.rg.raeume[2].plan),false);
  await page.waitForTimeout(900);
  const mitPlan=JSON.parse((await lies(page,'_Spektron/RundgangKit/_Rundgang.json')).text);
  assert.equal(mitPlan.raeume[1].plan.g,'s0');assert.equal(mitPlan.raeume[2].plan.g,'s0');
  assert.ok(!(await lies(page,`_Spektron/PlanKit/Probenplan ${PROJ}.probenplan`)).text.includes('Kueche'),'PlanKit-Datei verändert');
  // Ansehen: Klick auf den Punkt der Küche in der Karte wechselt den Raum
  await page.click('#mAnsehen');await page.waitForFunction(()=>S.viewer.isLoaded()&&!document.getElementById('karte').hidden);
  await imPlan(300,300);
  await page.waitForFunction(()=>S.aktuell==='r2'&&S.viewer.isLoaded());
  await page.click('#karteZu');assert.equal(await page.isVisible('#karte'),false);assert.equal(await page.isVisible('#karteAuf'),true);
  await page.click('#karteAuf');assert.equal(await page.isVisible('#karte'),true);
  await page.evaluate(()=>S.viewer.loadScene('r3'));await page.waitForFunction(()=>S.aktuell==='r3'&&S.viewer.isLoaded());
  // 2c) Notizen im Bild: setzen (Befund), ändern zu Messwert, verschieben, in der Liste zeigen
  await page.click('#mBearbeiten');await page.waitForFunction(()=>S.viewer.isLoaded()&&document.getElementById('bNotiz'));
  await page.evaluate(()=>S.viewer.lookAt(0,0,100,false));
  await page.click('#bNotiz');assert.match(await page.locator('#hinweis').textContent(),/Stelle, zu der die Notiz gehört/);
  const pb=await page.locator('#pano').boundingBox();
  await page.mouse.click(pb.x+pb.width*0.5,pb.y+pb.height*0.3);
  await page.waitForSelector('#menue.auf #nzText');assert.equal(await page.inputValue('#nzArt'),'befund');
  assert.equal(await page.isVisible('#nzWert'),false);
  await page.fill('#nzText','Russfahne an der Decke');await page.click('#nzOk');
  await page.waitForFunction(()=>(S.rg.raeume[2].notizen||[]).length===1&&document.querySelector('#pano .notiz-befund'));
  let nz=await page.evaluate(()=>S.rg.raeume[2].notizen[0]);
  assert.equal(nz.id,'n1');assert.equal(nz.text,'Russfahne an der Decke');assert.ok(nz.pitch>10&&Math.abs(nz.yaw)<5,JSON.stringify(nz));
  assert.equal(await page.locator('.nz span').first().textContent(),'Russfahne an der Decke');
  // zweite Notiz als Messwert
  await page.click('#bNotiz');await page.mouse.click(pb.x+pb.width*0.3,pb.y+pb.height*0.55);
  await page.waitForSelector('#menue.auf #nzText');await page.selectOption('#nzArt','messwert');
  assert.equal(await page.isVisible('#nzWert'),true);
  await page.fill('#nzText','Feuchte Wand');await page.fill('#nzWert','18');await page.fill('#nzEinheit','%');await page.click('#nzOk');
  await page.waitForFunction(()=>(S.rg.raeume[2].notizen||[]).length===2);
  assert.deepEqual(await page.locator('.nz span').allTextContents(),['Russfahne an der Decke','Feuchte Wand: 18 %']);
  // Klick auf die Notiz im Bild (Bearbeiten) → Menü → Verschieben
  await page.locator('#pano .notiz-befund').click({force:true});
  await page.waitForSelector('#menue.auf');assert.match(await page.locator('#menue').textContent(),/Befund: Russfahne.*Ändern.*Verschieben.*Löschen/);
  await page.click('#menue >> text=Verschieben');
  await page.mouse.click(pb.x+pb.width*0.7,pb.y+pb.height*0.3);
  await page.waitForFunction(()=>S.rg.raeume[2].notizen[0].yaw>10);
  await page.waitForTimeout(900);
  const mitNotiz=JSON.parse((await lies(page,'_Spektron/RundgangKit/_Rundgang.json')).text);
  assert.deepEqual(mitNotiz.raeume[2].notizen.map(n=>[n.id,n.art,n.text,n.wert,n.einheit]),[['n1','befund','Russfahne an der Decke',undefined,undefined],['n2','messwert','Feuchte Wand','18','%']]);
  assert.equal(mitNotiz.zaehler.notiz,2);
  // Ansehen: Notizen in der Spalte, Blase beim Darüberfahren
  await page.click('#mAnsehen');await page.waitForFunction(()=>S.viewer.isLoaded()&&document.querySelector('#pano .notiz-messwert'));
  assert.deepEqual(await page.locator('.nz span').allTextContents(),['Befund: Russfahne an der Decke','Messwert: Feuchte Wand: 18 %']);
  await page.locator('.nz').nth(1).click();await page.waitForTimeout(700);
  await page.locator('#pano .notiz-messwert .punkt').hover({force:true});
  assert.equal(await page.locator('#pano .notiz-messwert .blase').isVisible(),true);
  await shot('2c-notizen');
  schritt('Notizen im Bild: Befund und Messwert per Klick gesetzt, verschoben, gespeichert (Zähler n1, n2), im Ansehen als Liste und Blase');
  await page.click('#mBearbeiten');await page.waitForFunction(()=>S.viewer.isLoaded());
  // 2d) Schneller Aufbau: Sortieren nach Aufnahmezeit, Vorschlag aus dem Plan, Weg zurück mit einem Klick
  await page.evaluate(()=>{const a=S.rg.raeume;[a[0],a[2]]=[a[2],a[0]];seiteFuellen();});
  await page.click('#bZeit');await page.waitForFunction(()=>S.rg.raeume.map(r=>r.id).join()==='r1,r2,r3');
  assert.match(await page.locator('.raum[data-id=r2] .t span').textContent(),/30\.11\. 10:05/);
  assert.deepEqual(await page.evaluate(async()=>[
    (await aufnahmeZeit(new File([new Uint8Array([1,2])],'IMG_20261205_143012_00_001.jpg'))).zeit,
    (await aufnahmeZeit(new File([await mitExif(new Blob([new Uint8Array([0xFF,0xD8,0xFF,0xD9])]),'2026:12:01 08:15:30')],'x.jpg'))).zeit]),['2026-12-05T14:30:12','2026-12-01T08:15:30']);
  await page.evaluate(()=>{S.rg.raeume[2].durchgaenge=[];geaendert();S.viewer.loadScene('r2');});
  await page.waitForFunction(()=>S.aktuell==='r2'&&S.viewer.isLoaded()&&document.getElementById('zielWahl'));
  await page.selectOption('#zielWahl','r3');
  await page.waitForSelector('#pano .durchgang.vorschlag');assert.match(await page.locator('#hinweis').textContent(),/gestrichelten Vorschlag/);
  await page.click('#hinweis >> text=Vorschlag übernehmen');
  await page.waitForFunction(()=>S.rg.raeume[1].durchgaenge.length===2);
  const vd=await page.evaluate(()=>S.rg.raeume[1].durchgaenge[1]);assert.ok(Math.abs(vd.yaw-90)<3&&vd.ziel==='r3',JSON.stringify(vd));   // Flur liegt im Plan rechts, Blick (nord) zeigt nach oben
  await page.click('#meldeKnopf');
  await page.waitForFunction(()=>S.aktuell==='r3'&&S.setzen&&S.setzen.ziel==='r2'&&S.viewer.isLoaded());
  await page.mouse.click(pb.x+pb.width*0.3,pb.y+pb.height*0.5);
  await page.waitForFunction(()=>S.rg.raeume[2].durchgaenge.length===1&&S.rg.raeume[2].durchgaenge[0].ziel==='r2');
  await page.evaluate(()=>{S.rg.raeume[1].durchgaenge.pop();geaendert();});
  schritt('Schneller Aufbau: Kamera-Zeitstempel gelesen, „Nach Aufnahmezeit sortieren“, Pfeil-Vorschlag aus dem Plan (yaw 90), „Weg zurück setzen“ springt in den Zielraum und wartet auf den Klick');
  schritt('Grundriss-Karte: Plan aus PlanKit gelesen (2 Blätter, Brandherd keine Probe), Standort und Blickrichtung per Klick, „Überspringen“, Punkt in der Karte wechselt den Raum, PlanKit-Datei unverändert');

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
    x.fillStyle='#f00';x.fillRect(3750-150,1250-150,300,300);x.fillStyle='#00f';x.fillRect(2500-150,625-150,300,300);   // rot: yaw 90, blau: yaw 0 / 45° nach oben
    const b=await c.convertToBlob({type:'image/jpeg'});await fotosHinzufuegen([new File([b],'Bad.jpg',{type:'image/jpeg'}),new File([b],'Notiz.txt')]);});
  await page.waitForFunction(()=>S.rg.raeume.length===4&&S.viewer&&S.viewer.isLoaded(),null,{timeout:30000});
  assert.equal(await page.evaluate(()=>S.rg.raeume[3].id+' '+S.rg.raeume[3].datei),'r4 Bad.jpg');
  assert.deepEqual(await lies(page,'Fotos/_360/Bad.jpg').then(b=>[b.w,b.h]),[5000,2500]);
  assert.ok((await page.locator('#seite .gelb').allTextContents()).some(t=>/Notiz\.txt“ ist kein JPG/.test(t)));
  // 5b) Ansicht als Foto: rechnet aus dem Original genau das, was der Bildschirm zeigt
  const farbe=async(pfad)=>page.evaluate(async([PROJ,pfad])=>{let d=await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner');d=await d.getDirectoryHandle(PROJ);
    const t=pfad.split('/');for(const n of t.slice(0,-1))d=await d.getDirectoryHandle(n);const b=await createImageBitmap(await (await d.getFileHandle(t.at(-1))).getFile());
    const c=new OffscreenCanvas(b.width,b.height),x=c.getContext('2d');x.drawImage(b,0,0);const p=x.getImageData(b.width/2,b.height/2,1,1).data;return{w:b.width,h:b.height,rgb:[p[0],p[1],p[2]]};},[PROJ,pfad]);
  const mitte=async()=>{const b=await page.locator('#pano').boundingBox(),png=(await page.screenshot({clip:{x:b.x+b.width/2-2,y:b.y+b.height/2-2,width:4,height:4}})).toString('base64');
    return page.evaluate(async u=>{const i=new Image();i.src=u;await i.decode();const c=document.createElement('canvas');c.width=4;c.height=4;const x=c.getContext('2d');x.drawImage(i,0,0);const p=x.getImageData(2,2,1,1).data;return[p[0],p[1],p[2]];},'data:image/png;base64,'+png);};
  const rot=c=>c[0]>200&&c[1]<70&&c[2]<70,blau=c=>c[2]>200&&c[0]<70&&c[1]<70;
  await page.evaluate(()=>S.viewer.loadScene('r4'));await page.waitForFunction(()=>S.aktuell==='r4'&&S.viewer.isLoaded());
  await page.evaluate(()=>S.viewer.lookAt(0,90,90,false));await page.waitForTimeout(500);
  assert.ok(rot(await mitte()),'Bildschirm zeigt bei yaw 90 nicht die rote Marke: '+await mitte());
  await page.click('#bFoto');
  await page.waitForFunction(()=>S.letzteAnsicht==='Bad - Ansicht 1.jpg'&&!document.getElementById('arbeit').classList.contains('auf'),null,{timeout:30000});
  let a1=await farbe('Fotos/360 Ansichten/Bad - Ansicht 1.jpg');
  assert.deepEqual([a1.w,a1.h],[1600,1200]);assert.ok(rot(a1.rgb),'Ansicht yaw 90: '+a1.rgb);
  await page.evaluate(()=>S.viewer.lookAt(45,0,90,false));await page.waitForTimeout(500);
  assert.ok(blau(await mitte()),'Bildschirm zeigt bei pitch 45 nicht die blaue Marke');
  await page.click('#bFoto');
  await page.waitForFunction(()=>S.letzteAnsicht==='Bad - Ansicht 2.jpg'&&!document.getElementById('arbeit').classList.contains('auf'),null,{timeout:30000});
  assert.ok(blau((await farbe('Fotos/360 Ansichten/Bad - Ansicht 2.jpg')).rgb),'Ansicht pitch 45 nicht blau');
  assert.deepEqual(await lies(page,'Fotos/_360/Bad.jpg').then(b=>[b.w,b.h]),[5000,2500]);
  assert.match(await page.locator('#melden').textContent(),/Fotos\\360 Ansichten\\Bad - Ansicht 2\.jpg.*FotoKit/);
  await shot('5b-ansicht-foto');
  // 5c) „Wände senkrecht“: eine senkrechte Kante neben der Mitte bleibt bei 30° Neigung senkrecht (geneigt rechnen kippt sie)
  const kante=await page.evaluate(async()=>{const c=new OffscreenCanvas(4000,2000),x=c.getContext('2d');x.fillStyle='#bbb';x.fillRect(0,0,4000,2000);
    x.fillStyle='#000';x.fillRect(2222-4,0,8,2000);const q=await c.convertToBlob({type:'image/png'}),erg={};   // schwarze Kante bei yaw 20
    for(const sk of [true,false]){const b=await createImageBitmap(await ansichtRechnen(q,4000,0,30,100,1600,1200,null,sk)),o=new OffscreenCanvas(b.width,b.height),y=o.getContext('2d');y.drawImage(b,0,0);
      const lage=z=>{const d=y.getImageData(0,z,b.width,1).data;let m=0,mi=0;for(let i=0;i<b.width;i++){const v=255-d[i*4];if(v>m){m=v;mi=i;}}return mi;};erg[sk?'senkrecht':'geneigt']=[lage(80),lage(1120)];}
    return erg;});
  assert.ok(Math.abs(kante.senkrecht[0]-kante.senkrecht[1])<=3,'Wände senkrecht: Kante kippt '+JSON.stringify(kante));
  assert.ok(Math.abs(kante.geneigt[0]-kante.geneigt[1])>=20,'geneigt: Kante müsste kippen '+JSON.stringify(kante));
  // Bedienung: Haken „Wände senkrecht“ an (Vorgabe), Hochformat 1200 × 1600 mit gestricheltem Rahmen, Einstellung gemerkt
  assert.equal(await page.locator('#fotoSenkrecht').isChecked(),true);
  assert.equal(await page.locator('#fotoRahmen').isHidden(),true);
  await page.selectOption('#fotoFormat','hoch');assert.equal(await page.locator('#fotoRahmen').isVisible(),true);
  await page.evaluate(()=>S.viewer.lookAt(20,90,90,false));await page.waitForTimeout(500);
  await page.click('#bFoto');
  await page.waitForFunction(()=>S.letzteAnsicht==='Bad - Ansicht 3.jpg'&&!document.getElementById('arbeit').classList.contains('auf'),null,{timeout:30000});
  const a3=await farbe('Fotos/360 Ansichten/Bad - Ansicht 3.jpg');assert.deepEqual([a3.w,a3.h],[1200,1600]);
  await shot('5c-hochformat');
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('rundgangkit.ansichtFoto')).format),'hoch');
  // steiler Blick (60°): geneigt gerechnet, mit Hinweis
  await page.selectOption('#fotoFormat','quer');assert.equal(await page.locator('#fotoRahmen').isHidden(),true);
  await page.evaluate(()=>S.viewer.lookAt(60,0,90,false));await page.waitForTimeout(300);
  await page.click('#bFoto');
  await page.waitForFunction(()=>S.letzteAnsicht==='Bad - Ansicht 4.jpg'&&!document.getElementById('arbeit').classList.contains('auf'),null,{timeout:30000});
  assert.match(await page.locator('#melden').textContent(),/Steiler Blick/);
  schritt('„Wände senkrecht“ (Vorgabe an): senkrechte Kante bleibt bei 30° Neigung senkrecht, über 40° geneigt mit Hinweis; Hochformat 1200 × 1600 mit Rahmen, Einstellung gemerkt');
  // 5d) Rundumsicht als Foto: beginnt links mit dem jetzigen Blick (yaw 0 → Spalte 0 = yaw −45)
  await page.evaluate(()=>S.viewer.lookAt(0,0,90,false));await page.waitForTimeout(300);
  const farbeBei=async(pfad,x,y)=>page.evaluate(async([PROJ,pfad,x,y])=>{let d=await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner');d=await d.getDirectoryHandle(PROJ);
    const t=pfad.split('/');for(const n of t.slice(0,-1))d=await d.getDirectoryHandle(n);const b=await createImageBitmap(await (await d.getFileHandle(t.at(-1))).getFile());
    const c=new OffscreenCanvas(b.width,b.height),k=c.getContext('2d');k.drawImage(b,0,0);const p=k.getImageData(x,y,1,1).data;return{w:b.width,h:b.height,rgb:[p[0],p[1],p[2]]};},[PROJ,pfad,x,y]);
  await page.click('#bRundZyl');
  await page.waitForFunction(()=>S.letzteAnsicht==='Bad - Rundum 360 1.jpg'&&!document.getElementById('arbeit').classList.contains('auf'),null,{timeout:60000});
  // Zylinder 6000 × 2319: Horizont in Zeile 1364, yaw 90 bei x 2250 (rot), yaw 0 / 45° oben bei x 750, Zeile 409 (blau)
  let z=await farbeBei('Fotos/360 Ansichten/Bad - Rundum 360 1.jpg',2250,1364);assert.deepEqual([z.w,z.h],[6000,2319]);assert.ok(rot(z.rgb),'Zylinder yaw 90: '+z.rgb);
  assert.ok(blau((await farbeBei('Fotos/360 Ansichten/Bad - Rundum 360 1.jpg',750,409)).rgb),'Zylinder 45° oben nicht blau');
  await page.click('#bRundAbw');
  await page.waitForFunction(()=>S.letzteAnsicht==='Bad - Rundum Abwicklung 1.jpg'&&!document.getElementById('arbeit').classList.contains('auf'),null,{timeout:60000});
  // Abwicklung 6000 × 1500: 2. Teil (yaw 90) Mitte x 2250, Horizont Zeile 855 (rot); 1. Teil 45° oben bei x 750, Zeile 105 (blau)
  z=await farbeBei('Fotos/360 Ansichten/Bad - Rundum Abwicklung 1.jpg',2250,855);assert.deepEqual([z.w,z.h],[6000,1500]);assert.ok(rot(z.rgb),'Abwicklung yaw 90: '+z.rgb);
  assert.ok(blau((await farbeBei('Fotos/360 Ansichten/Bad - Rundum Abwicklung 1.jpg',750,105)).rgb),'Abwicklung 45° oben nicht blau');
  // Senkrechte bleiben senkrecht (Kante bei yaw 20 aus 5c): in beiden Arten oben und unten dieselbe Spalte
  const kante2=await page.evaluate(async()=>{const c=new OffscreenCanvas(4000,2000),x=c.getContext('2d');x.fillStyle='#bbb';x.fillRect(0,0,4000,2000);x.fillStyle='#000';x.fillRect(2222-4,0,8,2000);
    const q=await c.convertToBlob({type:'image/png'}),erg={};
    for(const art of ['zylinder','abwicklung']){const b=await createImageBitmap(await rundumRechnen(q,4000,0,art,null)),o=new OffscreenCanvas(b.width,b.height),y=o.getContext('2d');y.drawImage(b,0,0);
      const lage=z=>{const d=y.getImageData(0,z,1500,1).data;let m=0,mi=0;for(let i=0;i<1500;i++){const v=255-d[i*4];if(v>m){m=v;mi=i;}}return mi;};erg[art]=[lage(60),lage(b.height-60)];}
    return erg;});
  for(const [art,[o,u]] of Object.entries(kante2))assert.ok(Math.abs(o-u)<=3,art+': Kante kippt '+JSON.stringify(kante2));
  await shot('5d-rundum');
  // schmales Fenster: Leiste bricht um und bleibt ganz im Bildbereich (nichts abgeschnitten)
  await page.setViewportSize({width:800,height:860});await page.waitForTimeout(300);
  const leiste=await page.evaluate(()=>{const o=document.getElementById('fotoOpt').getBoundingClientRect(),b=document.getElementById('bild').getBoundingClientRect();return o.left>=b.left&&o.right<=b.right;});
  assert.ok(leiste,'Leiste unter „Ansicht als Foto“ ragt bei 800 px aus dem Bild');
  await page.setViewportSize({width:1400,height:860});await page.waitForTimeout(300);
  schritt('Rundumsicht als Foto: Zylinder 6000 × 2319 und Abwicklung 4 × 90° (6000 × 1500), beginnen mit dem jetzigen Blick, Senkrechte bleiben senkrecht, Leiste bricht im schmalen Fenster um, in „Fotos\\360 Ansichten“');
  schritt('Ansicht als Foto: 1600 × 1200 aus dem Original, zeigt genau die Bildmitte des Bildschirms (yaw 90 rot, 45° nach oben blau), fortlaufend nummeriert in „Fotos\\360 Ansichten“');
  schritt('„360°-Fotos hinzufügen …“: JPG nach Fotos\\_360 kopiert und als Raum r4 aufgenommen, Nicht-JPG gemeldet');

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

  // 6b) Sofort nach einer Änderung „Neu einlesen“: die Änderung ist gespeichert, auch bei Doppelklick
  await page.click('#mBearbeiten');await page.waitForSelector('#raumName');
  const vorName=await page.locator('#raumName').inputValue(),vorId=await page.evaluate(()=>S.aktuell);
  for(const [name,mal] of [['Kurz vorher umbenannt',1],['Und noch einmal',2],[vorName,1]]){
    await page.evaluate(id=>{if(S.aktuell!==id)zuRaum(id);},vorId);await page.waitForFunction(id=>S.aktuell===id&&S.viewer.isLoaded(),vorId,{timeout:15000});
    await page.fill('#raumName',name);
    await page.evaluate(mal=>{document.activeElement.blur();const b=[...document.querySelectorAll('#seite button')].find(b=>b.textContent==='Neu einlesen');for(let i=0;i<mal;i++)b.click();},mal);
    await page.waitForTimeout(500);
    await page.waitForFunction(()=>S.rg&&S.viewer&&S.viewer.isLoaded()&&!document.getElementById('arbeit').classList.contains('auf'),null,{timeout:30000});
    assert.equal(await page.evaluate(id=>S.rg.raeume.find(r=>r.id===id).titel,vorId),name,'Änderung kurz vor „Neu einlesen“ ging verloren');
    assert.equal(JSON.parse((await lies(page,'_Spektron/RundgangKit/_Rundgang.json')).text).raeume.find(r=>r.id===vorId).titel,name);
  }
  await page.click('#mAnsehen');
  schritt('„Neu einlesen“ direkt nach einer Änderung verliert nichts');

  // 6c) Während ein Projekt noch vorbereitet wird, ein anderes öffnen: nichts wird vermischt
  {const r=await page.evaluate(async()=>{
      const archiv=await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner'),namen=['99.0710 Erststr. Dr.Ka','99.0711 Zweitstr. Dr.Ka'],dirs=[];
      for(const [i,n] of namen.entries()){const d=await archiv.getDirectoryHandle(n,{create:true});dirs.push(d);await d.getDirectoryHandle('_Spektron',{create:true});
        const f=await (await d.getDirectoryHandle('Fotos',{create:true})).getDirectoryHandle('_360',{create:true});
        for(const t of i?['Zwei A']:['Eins A','Eins B','Eins C']){const c=new OffscreenCanvas(1000,500);c.getContext('2d').fillRect(0,0,1000,500);await schreibe(f,t+'.jpg',await c.convertToBlob({type:'image/jpeg'}));}}
      const echt=verkleinern;let warten;const angehalten=new Promise(ok=>warten=ok);let weiter;const tor=new Promise(ok=>weiter=ok);
      verkleinern=async f=>{if(f.name.startsWith('Eins')){warten();await tor;}return echt(f);};   // das erste Projekt hängt beim Vorbereiten
      const a=projektOeffnen(dirs[0]);await angehalten;const b=projektOeffnen(dirs[1]);await b;weiter();await a;verkleinern=echt;
      const titel=async d=>{try{const o=await (await d.getDirectoryHandle('_Spektron')).getDirectoryHandle('RundgangKit');return JSON.parse(await (await (await o.getFileHandle('_Rundgang.json')).getFile()).text()).raeume.map(r=>r.titel);}catch{return null;}};
      const erg={offen:S.name,raeume:S.rg.raeume.map(r=>r.titel),eins:await titel(dirs[0]),zwei:await titel(dirs[1]),arbeit:document.getElementById('arbeit').classList.contains('auf')};
      for(const n of namen)await archiv.removeEntry(n,{recursive:true});return erg;});
    assert.deepEqual(r,{offen:'99.0711 Zweitstr. Dr.Ka',raeume:['Zwei A'],eins:null,zwei:['Zwei A'],arbeit:false},'Räume zweier Projekte vermischt');}
  await page.goto(url+'?neu#projekt='+encodeURIComponent(PROJ));await page.waitForFunction(()=>S.rg&&S.viewer&&S.viewer.isLoaded()&&!document.getElementById('arbeit').classList.contains('auf'),null,{timeout:30000});
  schritt('Anderes Projekt öffnen, während das erste noch vorbereitet wird: keine Räume vermischt');

  // 7) Als Datei weitergeben: eine HTML-Datei, läuft ohne Spektron und ohne Netz, Durchgänge funktionieren
  const html=await page.evaluate(async()=>await (await weitergabeBauen()).text());
  assert.ok(html.length>200000&&html.includes('Pannellum 2.5.6'));
  assert.ok(!/src=["']https?:/i.test(html),'Weitergabe lädt etwas aus dem Netz');   // nur der „Über Pannellum“-Link zeigt auf pannellum.org
  fs.writeFileSync(path.join(out,'weitergabe.html'),html);
  assert.ok(html.includes('Feuchte Wand: 18 %'),'Notiz fehlt in der Weitergabe');
  const ohne=await page.evaluate(async()=>await (await weitergabeBauen({notizen:false})).text());
  assert.ok(!ohne.includes('Feuchte Wand')&&!ohne.includes('Russfahne'),'Notizen trotz „nicht mitgeben“ in der Datei');
  await page.click('#weitergeben');await page.waitForSelector('#wgDialog[open]');
  assert.equal(await page.isChecked('#wgNotizen'),true);await page.click('#wgDialog button[value=nein]');
  assert.equal(await page.locator('#wgDialog[open]').count(),0);
  const p2=await neueSeite();await p2.goto(basis+'/tests/out/weitergabe.html');
  await p2.waitForFunction(()=>typeof v==='object'&&v.isLoaded&&v.isLoaded(),null,{timeout:30000});
  assert.equal(await p2.evaluate(()=>v.getScene()),'r2');
  assert.deepEqual(await p2.locator('#raeume button').allTextContents(),['Von anderem PC','Flur','Bad']);
  await p2.evaluate(()=>{const d=D.raeume.find(r=>r.id==='r2').durchgaenge[0];v.lookAt(d.pitch,d.yaw,100,false);});await p2.waitForTimeout(300);
  await p2.locator('.durchgang').first().click({force:true});
  await p2.waitForFunction(()=>v.getScene()==='r3');
  assert.deepEqual(await p2.evaluate(()=>Object.keys(D.plaene)),['s0']);
  assert.deepEqual(await p2.evaluate(()=>D.raeume.filter(r=>r.plan).map(r=>r.id)),['r2','r3']);
  assert.ok(await p2.evaluate(()=>D.plaene.s0.bild.startsWith('data:image/jpeg')&&D.plaene.s0.proben.length===1));
  await p2.waitForFunction(()=>getComputedStyle(document.getElementById('karte')).display==='block'&&lage);
  const L2=await p2.evaluate(()=>{const r=D.raeume.find(r=>r.id==='r2');return{ox:lage.ox,oy:lage.oy,s:lage.s,x:r.plan.x,y:r.plan.y};}),kb=await p2.locator('#kc').boundingBox();
  assert.deepEqual(await p2.evaluate(()=>D.raeume.find(r=>r.id==='r3').notizen.map(n=>n.text)),['Russfahne an der Decke','Feuchte Wand: 18 %']);
  assert.equal(await p2.locator('.notiz').count(),2);
  await shot('7-weitergabe',p2);
  await p2.mouse.click(kb.x+L2.ox+L2.x*L2.s,kb.y+L2.oy+L2.y*L2.s);
  await p2.waitForFunction(()=>v.getScene()==='r2');
  // am Handy (schmal, Touch)
  const handy=await browser.newContext({viewport:{width:390,height:780},isMobile:true,hasTouch:true});await handy.route('**/*',r=>{const u=r.request().url();if(u.startsWith(basis)||u.startsWith('data:')||u.startsWith('blob:'))return r.continue();fremd.push(u);return r.abort();});
  const p3=await handy.newPage();p3.on('pageerror',e=>fehler.push('handy: '+e.message));await p3.goto(basis+'/tests/out/weitergabe.html');
  await p3.waitForFunction(()=>typeof v==='object'&&v.isLoaded&&v.isLoaded(),null,{timeout:30000});await shot('7-weitergabe-handy',p3);await handy.close();
  schritt(`Als Datei weitergeben: eine HTML-Datei (${Math.round(html.length/1048576*10)/10} MB), läuft eigenständig, auch schmal/Touch, Durchgang und Punkt in der Karte wechseln den Raum`);

  // 8) Andere Ordner: Projekt ohne Fotos, Projekt vor Spektron
  await page.goto(url+'#projekt='+encodeURIComponent(LEER));
  await page.waitForFunction(()=>/noch keinen Ordner „Fotos\\_360“/.test(document.getElementById('sText').textContent));
  assert.deepEqual(await page.locator('#sKnoepfe .btn').allTextContents(),['360°-Fotos hinzufügen …','Neu einlesen','Projektordner öffnen']);
  await shot('8-leer');
  await page.goto(url+'#projekt='+encodeURIComponent(ALT));
  await page.waitForFunction(()=>/Zeit vor Spektron/.test(document.getElementById('sText').textContent));
  assert.equal(await page.evaluate(async()=>{let n=0;for await(const _ of (await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner')).getDirectoryHandle('25.0100 Altbau Dr.Ka')).values())n++;return n;}),0,'Altprojekt wurde verändert');
  schritt('Projekt ohne Fotos: Anleitung + Knöpfe; Projekt vor Spektron: Hinweis, nichts angelegt');

  // 8b) Gleicher Name in „Fotos/360“ und „Fotos/_360“, gleiche Größe, anderer Inhalt: nichts geht verloren
  const ZWEI='26.0702 Zweiordner Dr.Ka';
  const datei=async(pfad)=>page.evaluate(async([P,pfad])=>{let d=await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner')).getDirectoryHandle(P);
    const t=pfad.split('/');try{for(const n of t.slice(0,-1))d=await d.getDirectoryHandle(n);const f=await (await d.getFileHandle(t.at(-1))).getFile();return new Uint8Array(await f.arrayBuffer()).slice(-4).join(',');}catch{return null;}},[ZWEI,pfad]);
  await page.evaluate(async P=>{const a=await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner');const pj=await a.getDirectoryHandle(P,{create:true});
    await pj.getDirectoryHandle('_Spektron',{create:true});const fo=await pj.getDirectoryHandle('Fotos',{create:true});
    const schreibe=async(d,n,b)=>{const w=await (await d.getFileHandle(n,{create:true})).createWritable();await w.write(b);await w.close();};
    const c=new OffscreenCanvas(2000,1000),x=c.getContext('2d');x.fillStyle='#888';x.fillRect(0,0,2000,1000);const b=new Uint8Array(await (await c.convertToBlob({type:'image/jpeg'})).arrayBuffer());
    const anders=b.slice();anders[anders.length-3]^=1;   // gleiche Größe, anderer Inhalt
    const alt=await fo.getDirectoryHandle('360',{create:true}),neu=await fo.getDirectoryHandle('_360',{create:true});
    await schreibe(alt,'A.jpg',b);await schreibe(neu,'A.jpg',anders);await schreibe(alt,'B.jpg',b);window.__a=b;window.__anders=anders;},ZWEI);
  await page.goto(url+'#projekt='+encodeURIComponent(ZWEI));
  await page.waitForFunction(()=>S.rg&&S.viewer&&S.viewer.isLoaded&&S.viewer.isLoaded()&&document.getElementById('bVerschieben'),null,{timeout:30000});
  const vorA=await datei('Fotos/360/A.jpg'),vorNeuA=await datei('Fotos/_360/A.jpg');assert.notEqual(vorA,vorNeuA);
  // Hinzufügen eines anderen „B.jpg“, während „Fotos/360/B.jpg“ noch da ist: darf es nicht verdecken
  await page.evaluate(async()=>{const c=new OffscreenCanvas(2000,1000),x=c.getContext('2d');x.fillStyle='#456';x.fillRect(0,0,2000,1000);
    await fotosHinzufuegen([new File([await c.convertToBlob({type:'image/jpeg'})],'B.jpg',{type:'image/jpeg'})]);});
  await page.waitForFunction(()=>S.originale&&[...S.originale.keys()].includes('B (2).jpg')&&S.altPfade.has('B.jpg')&&document.getElementById('bVerschieben'),null,{timeout:30000});
  await page.click('#bVerschieben');
  await page.waitForFunction(()=>/Nicht verschoben.*A\.jpg/.test(document.getElementById('melden').textContent),null,{timeout:30000});
  assert.equal(await datei('Fotos/360/A.jpg'),vorA,'altes A.jpg verloren');assert.equal(await datei('Fotos/_360/A.jpg'),vorNeuA);
  assert.equal(await datei('Fotos/360/B.jpg'),null);assert.equal(await datei('Fotos/_360/B.jpg'),vorA);assert.ok(await datei('Fotos/_360/B (2).jpg'));
  schritt('Gleicher Name in „Fotos\\360“ und „Fotos\\_360“ mit gleicher Größe: beide bleiben (Inhalt verglichen); ein neues Foto mit dem Namen eines Fotos im früheren Ordner bekommt „ (2)“');

  // 8c) Vorher/Nachher: zweiter Ortstermin im selben Raum
  const VN='26.0703 Vorhernachher Dr.Ka';
  await page.evaluate(async P=>{const a=await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner');const pj=await a.getDirectoryHandle(P,{create:true});
    await pj.getDirectoryHandle('_Spektron',{create:true});const f=await (await pj.getDirectoryHandle('Fotos',{create:true})).getDirectoryHandle('_360',{create:true});
    const t1=await f.getDirectoryHandle('Termin 1',{create:true}),t2=await f.getDirectoryHandle('Termin 2',{create:true});
    const schreibe=async(d,n,b)=>{const w=await (await d.getFileHandle(n,{create:true})).createWritable();await w.write(b);await w.close();};
    const bild=async(farbe,marke)=>{const c=new OffscreenCanvas(2048,1024),x=c.getContext('2d');x.fillStyle=farbe;x.fillRect(0,0,2048,1024);x.fillStyle='#f00';x.fillRect(marke*2048-40,472,80,80);return c.convertToBlob({type:'image/jpeg'});};
    await schreibe(t1,'Kueche.jpg',await mitExif(await bild('#963',.5),'2026:11:01 09:00:00'));
    await schreibe(t1,'Flur.jpg',await mitExif(await bild('#555',.5),'2026:11:01 09:05:00'));        // rote Marke bei yaw 0
    await schreibe(t2,'Flur saniert.jpg',await mitExif(await bild('#ddd',.75),'2026:12:04 10:00:00'));   // dieselbe Stelle liegt hier bei yaw 90
  },VN);
  await page.goto(url+'#projekt='+encodeURIComponent(VN));
  await page.waitForFunction(()=>S.rg&&S.rg.raeume.length===3&&S.viewer&&S.viewer.isLoaded&&S.viewer.isLoaded(),null,{timeout:30000});
  assert.deepEqual(await page.evaluate(()=>S.rg.raeume.map(r=>[r.id,r.titel])),[['r2','Kueche'],['r1','Flur'],['r3','Flur saniert']]);
  await page.evaluate(()=>{S.rg.raeume[0].durchgaenge=[{id:'d1',ziel:'r1',yaw:0,pitch:-3}];S.rg.raeume[1].durchgaenge=[{id:'d2',ziel:'r2',yaw:180,pitch:-3}];S.rg.zaehler.durchgang=2;geaendert();});
  await page.waitForFunction(()=>S.viewer&&S.viewer.isLoaded());   // erst fertig laden lassen – sonst meldet Pannellum beim Neuaufbau einen Fehler
  await page.click('#mBearbeiten');await page.evaluate(()=>S.viewer.loadScene('r3'));await page.waitForFunction(()=>S.aktuell==='r3'&&S.viewer.isLoaded()&&document.getElementById('vorherWahl'));
  await page.selectOption('#vorherWahl','r1');
  await page.waitForFunction(()=>S.rg.raeume[2].vorher&&document.getElementById('meldeKnopf'));
  assert.deepEqual(await page.evaluate(()=>sichtbar().map(r=>r.id)),['r2','r3'],'früherer Stand noch im Rundgang');
  await page.click('#meldeKnopf');await page.waitForSelector('#vergleich .vgA .pnlm-render-container');
  assert.match(await page.locator('#vergleich .vgLeiste').textContent(),/dieselbe Stelle/);
  await page.waitForFunction(()=>S.vergleich.va.isLoaded()&&S.vergleich.vb.isLoaded(),null,{timeout:20000});
  await page.evaluate(()=>{S.vergleich.va.setYaw(0,false);S.vergleich.vb.setYaw(90,false);});   // beide zeigen auf die rote Marke
  await page.click('#vgUebernehmen');
  await page.waitForFunction(()=>S.rg.raeume[2].vorher.ausgerichtet&&!document.getElementById('vergleich'));
  const r3=await page.evaluate(()=>S.rg.raeume[2]);
  assert.ok(Math.abs(r3.vorher.versatz+90)<1,JSON.stringify(r3.vorher));
  assert.deepEqual(r3.durchgaenge.map(d=>[d.id,d.ziel,Math.round(d.yaw)]),[['d3','r2',-90]]);   // Tür zur Küche: im alten Foto yaw 180, im neuen 180-(-90)... = -90
  // Ausrichtung korrigieren: übernommene Durchgänge drehen mit (Versatz -60 → Tür bei 180+60 = -120), dann zurück auf -90
  const neuAusrichten=async(yb)=>{await page.evaluate(()=>vergleichZeigen(true));await page.waitForFunction(()=>S.vergleich&&S.vergleich.va.isLoaded()&&S.vergleich.vb.isLoaded(),null,{timeout:20000});
    await page.evaluate(yb=>{S.vergleich.va.setYaw(0,false);S.vergleich.vb.setYaw(yb,false);},yb);await page.click('#vgUebernehmen');await page.waitForFunction(()=>!document.getElementById('vergleich')&&S.viewer.isLoaded());};
  await neuAusrichten(60);
  assert.deepEqual(await page.evaluate(()=>S.rg.raeume[2].durchgaenge.map(d=>[d.id,Math.round(d.yaw)])),[['d3',-120]]);
  await neuAusrichten(90);
  assert.deepEqual(await page.evaluate(()=>S.rg.raeume[2].durchgaenge.map(d=>[d.id,Math.round(d.yaw)])),[['d3',-90]]);
  // Ansehen: Pfeil aus der Küche führt jetzt in den neuen Stand; Vergleich dreht gemeinsam
  await page.click('#mAnsehen');await page.evaluate(()=>S.viewer.loadScene('r2'));await page.waitForFunction(()=>S.aktuell==='r2'&&S.viewer.isLoaded());
  assert.equal(await page.locator('#pano .durchgang .schild').first().textContent(),'Flur saniert');
  await page.locator('#pano .durchgang').first().waitFor({state:'visible'});await page.locator('#pano .durchgang').first().click({force:true});await page.waitForFunction(()=>S.aktuell==='r3'&&S.viewer.isLoaded());
  assert.equal(await page.isVisible('#bVergleich'),true);
  await page.evaluate(()=>S.viewer.lookAt(0,90,90,false));
  await page.click('#bVergleich');await page.waitForFunction(()=>S.vergleich&&S.vergleich.va.isLoaded()&&S.vergleich.vb.isLoaded(),null,{timeout:20000});
  await page.waitForTimeout(300);
  assert.ok(Math.abs(await page.evaluate(()=>S.vergleich.va.getYaw()))<1,'Vorher-Bild nicht mitgedreht');
  await page.evaluate(()=>S.vergleich.vb.setYaw(120,false));await page.waitForTimeout(300);
  assert.ok(Math.abs(await page.evaluate(()=>S.vergleich.va.getYaw())-30)<1,'Vorher-Bild folgt nicht');
  await shot('8c-vorher-nachher');
  await page.click('#vgSchieber');assert.equal(await page.evaluate(()=>document.getElementById('vergleich').classList.contains('schieber')),true);
  await page.waitForTimeout(300);await shot('8c-schieber');
  await page.click('#vgZu');assert.equal(await page.locator('#vergleich').count(),0);
  assert.ok(Math.abs(await page.evaluate(()=>S.viewer.getYaw())-120)<1,'Blick nach dem Vergleich nicht übernommen');
  // Raumwechsel bei offenem Vergleich: der neue Raum öffnet mit seinem eigenen Startblick
  await page.click('#bVergleich');await page.waitForFunction(()=>S.vergleich&&S.vergleich.vb.isLoaded(),null,{timeout:20000});
  await page.evaluate(()=>{S.rg.raeume[0].blick={yaw:33,pitch:0,hfov:100};viewerNeu();});await page.waitForFunction(()=>S.viewer.isLoaded()&&S.aktuell==='r3');
  await page.click('#bVergleich');await page.waitForFunction(()=>S.vergleich&&S.vergleich.vb.isLoaded(),null,{timeout:20000});
  await page.evaluate(()=>S.vergleich.vb.setYaw(-150,false));
  await page.evaluate(()=>S.viewer.loadScene('r2'));await page.waitForFunction(()=>S.aktuell==='r2'&&S.viewer.isLoaded()&&!S.vergleich);
  assert.ok(Math.abs(await page.evaluate(()=>S.viewer.getYaw())-33)<1,'Startblick des neuen Raums überschrieben: '+await page.evaluate(()=>S.viewer.getYaw()));
  await page.evaluate(()=>S.viewer.loadScene('r3'));await page.waitForFunction(()=>S.aktuell==='r3'&&S.viewer.isLoaded());
  // Weitergabe: Vergleich steckt mit drin
  const vnHtml=await page.evaluate(async()=>await (await weitergabeBauen()).text());fs.writeFileSync(path.join(out,'weitergabe-vn.html'),vnHtml);
  const p4=await neueSeite();await p4.goto(basis+'/tests/out/weitergabe-vn.html');
  await p4.waitForFunction(()=>typeof v==='object'&&v.isLoaded&&v.isLoaded(),null,{timeout:30000});
  assert.deepEqual(await p4.locator('#raeume button').allTextContents(),['Kueche','Flur saniert']);
  await p4.evaluate(()=>v.loadScene('r3'));await p4.waitForFunction(()=>v.getScene()==='r3'&&v.isLoaded()&&getComputedStyle(document.getElementById('vgKnopf')).display==='block');
  await p4.click('#vgKnopf');await p4.waitForFunction(()=>vgO&&vgO.va.isLoaded&&vgO.va.isLoaded());
  await p4.evaluate(()=>vgO.vb.setYaw(90,false));await p4.waitForTimeout(300);
  assert.ok(Math.abs(await p4.evaluate(()=>vgO.va.getYaw()))<1);
  await shot('8c-weitergabe',p4);await p4.close();
  schritt('Vorher/Nachher: früherer Stand zugeordnet und aus dem Rundgang genommen, Ausrichtung per Klick (Versatz -90), Durchgänge übernommen und umgeleitet, Bilder drehen gemeinsam (nebeneinander und Schieber), auch in der weitergegebenen Datei');

  // 8d) Proben aus PlanKit im Bild – Lage aus dem Plan (mit Maßstab), Farbe nach Laborergebnis, Korrekturen je Raum, Weitergabe nur auf Wunsch
  const PB='26.0704 Probenbild Dr.Ka';
  await page.evaluate(async P=>{const a=await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner');const pj=await a.getDirectoryHandle(P,{create:true});
    const sp=await pj.getDirectoryHandle('_Spektron',{create:true});const f=await (await pj.getDirectoryHandle('Fotos',{create:true})).getDirectoryHandle('_360',{create:true});
    const schreibe=async(d,n,b)=>{const w=await (await d.getFileHandle(n,{create:true})).createWritable();await w.write(b);await w.close();};
    const bild=async farbe=>{const c=new OffscreenCanvas(2048,1024),x=c.getContext('2d');x.fillStyle=farbe;x.fillRect(0,0,2048,1024);x.fillStyle='#fff';x.fillRect(0,500,2048,24);return c.convertToBlob({type:'image/jpeg'});};
    await schreibe(f,'Wohnzimmer.jpg',await mitExif(await bild('#8a7'),'2026:12:01 09:00:00'));
    await schreibe(f,'Bad.jpg',await mitExif(await bild('#78a'),'2026:12:01 09:05:00'));
    await schreibe(sp,'_Projekt.json',JSON.stringify({nr:'26.0704',nutzung:'Wohnen'}));
    const c=new OffscreenCanvas(1000,600),x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,1000,600);x.strokeRect(20,20,960,560);
    const png=await new Promise(async ok=>{const r=new FileReader();r.onload=()=>ok(r.result);r.readAsDataURL(await c.convertToBlob({type:'image/png'}));});
    const pk=await sp.getDirectoryHandle('PlanKit',{create:true});
    await schreibe(pk,`Probenplan ${P}.probenplan`,JSON.stringify({format:'probenplan',version:7,active:0,plan:{name:'EG',width:1000,height:600,data:png,calibration:{units:100,meters:1}},markers:[
      {id:'s1',kind:'sample',label:'P1',x:500,y:300,surface:'floor',lab:{art:'PAK',werte:[{p:'Summe 16 EPA-PAK',r:'48',u:'µg/m²'}]}},
      {id:'s2',kind:'sample',label:'P2',x:300,y:100,surface:'ceiling',lab:{art:'Chlorid',werte:[{p:'Chlorid',r:'7,5',u:'µg/cm²'}]}},
      {id:'s3',kind:'sample',label:'P3',x:900,y:300,surface:'wall'},
      {id:'s4',kind:'sample',label:'P4',x:560,y:300,surface:'floor'},
      {id:'b1',kind:'fire',label:'B1',x:320,y:320}]}));
  },PB);
  await page.goto(url+'#projekt='+encodeURIComponent(PB));
  await page.waitForFunction(()=>S.rg&&S.rg.raeume.length===2&&S.plan&&S.viewer&&S.viewer.isLoaded&&S.viewer.isLoaded(),null,{timeout:30000});
  const [WZ,BAD]=await page.evaluate(()=>['Wohnzimmer','Bad'].map(t=>S.rg.raeume.find(r=>r.titel===t).id));
  await page.evaluate(([a,b])=>{raum(a).plan={g:'p',x:300,y:300,pw:1000,ph:600,nord:0};raum(b).plan={g:'p',x:800,y:300,pw:1000,ph:600,nord:0};S.aktuell=a;geaendert();},[WZ,BAD]);
  await page.waitForFunction(a=>S.aktuell===a&&S.viewer.isLoaded()&&document.querySelectorAll('#pano .probe').length===2,WZ);
  const pLage=await page.evaluate(id=>probenIn(raum(id)).hier.map(l=>[l.p.id,Math.round(l.yaw),Math.round(l.pitch*10)/10,l.p.b.farbe]),WZ);
  assert.deepEqual(pLage,[['s1',0,-38.7,'#e0453a'],['s2',-90,26.6,'#f0a030']]);   // 2 m entfernt: Boden atan(1,6/2), Decke atan(1,0/2); PAK 48 µg/m² über Referenz (Wohnen), Chlorid 7,5 im Bereich
  assert.deepEqual(await page.evaluate(id=>probenIn(raum(id)).hier.map(l=>[l.p.id,Math.round(l.yaw),Math.round(l.pitch*10)/10,l.p.b.stufe]),BAD),[['s3',0,-16.7,'noch kein Laborergebnis'],['s4',-180,-33.7,'noch kein Laborergebnis']]);
  // Bearbeiten: Liste, Kamerahöhe, Verschieben, Ausblenden, „auch hier zeigen“
  await page.click('#mBearbeiten');await page.waitForSelector('#probenStand');
  assert.match(await page.locator('#probenStand').textContent(),/2 Proben in diesem Bild/);
  assert.equal(await page.locator('.pb[data-id="s4"] button').textContent(),'auch hier zeigen');
  await page.fill('#kamHoehe','1.2');await page.locator('#kamHoehe').dispatchEvent('change');
  await page.waitForFunction(()=>S.rg.kamerahoehe===1.2&&S.viewer.isLoaded());
  assert.equal(await page.evaluate(id=>Math.round(probenIn(raum(id)).hier[0].pitch*10)/10,WZ),-31);
  await page.evaluate(()=>S.viewer.lookAt(-10,45,90,false));await page.waitForTimeout(200);
  await page.locator('#pano .probe[data-id="s1"]').click({force:true});
  await page.waitForSelector('#menue.auf');assert.match(await page.locator('#menue').textContent(),/Probe P1 · PAK: 48 µg\/m².*Verschieben.*ausblenden/);
  await page.click('#menue >> text=Verschieben');
  assert.match(await page.locator('#hinweis').textContent(),/Stelle, an der die Probe genommen wurde/);
  const pbx=await page.locator('#pano').boundingBox();await page.mouse.click(pbx.x+pbx.width/2,pbx.y+pbx.height/2);
  await page.waitForFunction(id=>raum(id).proben&&raum(id).proben.s1&&S.viewer.isLoaded(),WZ);
  let pFest=await page.evaluate(id=>raum(id).proben.s1,WZ);assert.ok(Math.abs(pFest.yaw-45)<2&&Math.abs(pFest.pitch+10)<2,JSON.stringify(pFest));
  assert.match(await page.locator('.pb[data-id="s1"]').textContent(),/von Hand/);
  await page.evaluate(()=>S.viewer.lookAt(20,-90,90,false));await page.waitForSelector('#pano .probe[data-id="s2"]');await page.locator('#pano .probe[data-id="s2"]').click({force:true});
  await page.click('#menue >> text=In diesem Raum ausblenden');
  await page.waitForFunction(id=>raum(id).proben.s2&&raum(id).proben.s2.aus&&S.viewer.isLoaded()&&document.querySelectorAll('#pano .probe').length===1,WZ);
  await page.click('.pb[data-id="s2"] >> text=wieder zeigen');await page.waitForFunction(id=>!raum(id).proben.s2&&S.viewer.isLoaded(),WZ);
  await page.click('.pb[data-id="s4"] >> text=auch hier zeigen');await page.waitForFunction(id=>raum(id).proben.s4&&raum(id).proben.s4.zeigen&&S.viewer.isLoaded()&&document.querySelectorAll('#pano .probe').length===3,WZ);
  // „auch hier gezeigt“, dann ausgeblendet: „wieder zeigen“ bringt sie hierher zurück (nicht in den näheren Raum)
  await page.evaluate(()=>S.viewer.lookAt(-20,0,90,false));await page.waitForTimeout(200);
  await page.locator('#pano .probe[data-id="s4"]').click({force:true});await page.click('#menue >> text=In diesem Raum ausblenden');
  await page.waitForFunction(id=>raum(id).proben.s4.aus&&raum(id).proben.s4.zeigen&&S.viewer.isLoaded(),WZ);
  await page.click('.pb[data-id="s4"] >> text=wieder zeigen');
  await page.waitForFunction(id=>JSON.stringify(raum(id).proben.s4)==='{"zeigen":true}'&&S.viewer.isLoaded()&&document.querySelectorAll('#pano .probe').length===3,WZ);
  // Standort aus dem Plan nehmen: Proben verschwinden sofort aus dem Bild; wieder setzen bringt sie zurück
  await page.click('#bPlanWeg');await page.waitForFunction(()=>S.viewer.isLoaded()&&!document.querySelector('#pano .probe'));
  await page.evaluate(id=>{raum(id).plan={g:'p',x:300,y:300,pw:1000,ph:600,nord:0};geaendert();},WZ);await page.waitForFunction(()=>S.viewer.isLoaded()&&document.querySelectorAll('#pano .probe').length===3);
  // Asbestgehalt „0 %“ ist kein Nachweis, „0,5 %“ schon
  assert.deepEqual(await page.evaluate(()=>[['0','%'],['0,5','%'],['< 0,1','%']].map(([r,u])=>bewerte({lab:{art:'Asbest',werte:[{p:'Asbestgehalt',r,u}]}}).stufe)),['kein Asbest nachgewiesen','Asbest nachgewiesen','kein Asbest nachgewiesen']);
  await page.click('.pb[data-id="s1"]');await page.waitForTimeout(800);   // Zeile anklicken zeigt die Probe
  await page.locator('#pano .probe[data-id="s1"]').click({force:true});await page.click('#menue >> text=Lage wieder aus dem Plan');
  await page.waitForFunction(id=>!raum(id).proben.s1&&S.viewer.isLoaded(),WZ);
  await page.waitForTimeout(900);
  const pGesp=JSON.parse((await lies(page,'_Spektron/RundgangKit/_Rundgang.json',PB)).text);
  assert.equal(pGesp.kamerahoehe,1.2);assert.deepEqual(pGesp.raeume.find(r=>r.id===WZ).proben,{s4:{zeigen:true}});
  // Ansehen: Proben-Liste, Blase mit Ergebnis, abschaltbar
  await page.click('#mAnsehen');await page.waitForFunction(()=>S.viewer.isLoaded()&&document.getElementById('probenAn'));
  assert.equal(await page.locator('.pb').count(),3);
  await page.evaluate(()=>S.viewer.lookAt(-30,0,100,false));await page.waitForTimeout(300);
  await page.locator('#pano .probe[data-id="s1"]').click({force:true});
  assert.match(await page.locator('#pano .probe.offen .blase').textContent(),/Aufsicht.*Σ16 EPA-PAK: 48 µg\/m².*Referenzwert erreicht/s);
  await shot('8d-proben');
  await page.uncheck('#probenAn');await page.waitForFunction(()=>S.viewer.isLoaded()&&!document.querySelector('#pano .probe'));
  await page.check('#probenAn');await page.waitForFunction(()=>S.viewer.isLoaded()&&document.querySelectorAll('#pano .probe').length===3);
  // Weitergabe: Haken „Proben“ steht auf AUS (F5); nur mit Haken stecken Ergebnisse in der Datei
  await page.click('#weitergeben');await page.waitForSelector('#wgDialog[open]');
  assert.equal(await page.isVisible('#wgProbenZeile'),true);assert.equal(await page.isVisible('#wgNotizenZeile'),false);
  assert.equal(await page.isChecked('#wgProben'),false);
  await page.click('#wgDialog >> text=Abbrechen');
  const pOhne=await page.evaluate(async()=>await (await weitergabeBauen({})).text());
  assert.ok(!pOhne.includes('Referenzwert erreicht')&&!pOhne.includes('"proben":[{"label"'),'Proben ohne Haken in der Datei');
  const pMit=await page.evaluate(async()=>await (await weitergabeBauen({proben:true})).text());fs.writeFileSync(path.join(out,'weitergabe-proben.html'),pMit);
  const p5=await neueSeite();await p5.goto(basis+'/tests/out/weitergabe-proben.html');
  await p5.waitForFunction(()=>typeof v==='object'&&v.isLoaded&&v.isLoaded()&&document.querySelectorAll('.probe').length===3,null,{timeout:30000});
  await p5.evaluate(()=>v.lookAt(-30,0,100,false));await p5.waitForTimeout(300);
  await p5.locator('.probe').first().click({force:true});
  assert.match(await p5.locator('.probe.offen .blase').textContent(),/Probe P1 · PAK.*48 µg\/m²/s);
  await shot('8d-weitergabe',p5);await p5.close();
  assert.ok(!(await lies(page,`_Spektron/PlanKit/Probenplan ${PB}.probenplan`,PB)).text.includes('zeigen'),'PlanKit-Datei verändert');
  schritt('Proben aus PlanKit im Bild: Lage aus Plan und Maßstab (Boden/Decke/Wand, Kamerahöhe änderbar), Farbe nach Laborergebnis (Nutzung „Wohnen“), ohne Ergebnis grau, je Raum verschieben/ausblenden/„auch hier zeigen“, Weitergabe nur mit Haken (Vorgabe aus)');

  // 8e) Info-Karten mit Fotos/Video, Verpixeln, Logo am Boden (0.6.0)
  const KB='26.0705 Kartenbild Dr.Ka';
  const videoOk=await page.evaluate(async P=>{const a=await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner');const pj=await a.getDirectoryHandle(P,{create:true});
    await pj.getDirectoryHandle('_Spektron',{create:true});const fo=await pj.getDirectoryHandle('Fotos',{create:true}),f=await fo.getDirectoryHandle('_360',{create:true});
    const schreibe=async(d,n,b)=>{const w=await (await d.getFileHandle(n,{create:true})).createWritable();await w.write(b);await w.close();};
    // 360°-Bild mit Streifen in der Mitte (yaw 0, pitch 0): verpixelt werden sie grau
    const c=new OffscreenCanvas(2048,1024),x=c.getContext('2d');x.fillStyle='#7a8';x.fillRect(0,0,2048,1024);
    for(let u=824;u<1224;u+=8){x.fillStyle='#000';x.fillRect(u,412,4,200);x.fillStyle='#fff';x.fillRect(u+4,412,4,200);}
    await schreibe(f,'Raum.jpg',await c.convertToBlob({type:'image/jpeg',quality:.95}));
    const foto=async(w,h,farbe)=>{const k=new OffscreenCanvas(w,h),y=k.getContext('2d');y.fillStyle=farbe;y.fillRect(0,0,w,h);return k.convertToBlob({type:'image/jpeg'});};
    await schreibe(fo,'Steckdose.jpg',await foto(800,600,'#c33'));
    await schreibe(await fo.getDirectoryHandle('Termin 1',{create:true}),'Detail.jpg',await foto(400,300,'#33c'));
    await schreibe(await fo.getDirectoryHandle('_aussortiert',{create:true}),'weg.jpg',await foto(100,100,'#000'));
    // kurzes echtes Video (WebM) aus einem Canvas
    let video=null;
    try{const vc=document.createElement('canvas');vc.width=160;vc.height=120;const vx=vc.getContext('2d');const st=vc.captureStream(10),rec=new MediaRecorder(st,{mimeType:'video/webm'}),teile=[];
      rec.ondataavailable=e=>teile.push(e.data);let i=0;const t=setInterval(()=>{vx.fillStyle=i++%2?'#f80':'#08f';vx.fillRect(0,0,160,120);},50);
      rec.start();await new Promise(ok=>setTimeout(ok,700));rec.stop();await new Promise(ok=>rec.onstop=ok);clearInterval(t);video=new Blob(teile,{type:'video/webm'});}catch(e){}
    await schreibe(fo,'Brand.webm',video||new Blob(['kein Video'],{type:'video/webm'}));
    return !!video&&video.size>0;
  },KB);
  await page.goto(url+'#projekt='+encodeURIComponent(KB));
  await page.waitForFunction(()=>S.rg&&S.rg.raeume.length===1&&S.viewer&&S.viewer.isLoaded&&S.viewer.isLoaded(),null,{timeout:30000});
  const KR=await page.evaluate(()=>S.rg.raeume[0].id);
  // Karte anlegen
  await page.click('#mBearbeiten');await page.waitForFunction(()=>S.viewer.isLoaded()&&document.getElementById('bNotiz'));
  await page.evaluate(()=>S.viewer.lookAt(0,40,100,false));await page.waitForTimeout(200);
  await page.click('#bNotiz');const pz=await page.locator('#pano').boundingBox();await page.mouse.click(pz.x+pz.width/2,pz.y+pz.height/2);
  await page.waitForSelector('#menue.auf #nzArt');await page.selectOption('#nzArt','karte');
  assert.equal(await page.isVisible('#nzTitel'),true);assert.equal(await page.isVisible('#nzWert'),false);
  await page.waitForFunction(()=>document.querySelectorAll('#nzMedienWahl option').length>1);
  const wahl=await page.locator('#nzMedienWahl option').evaluateAll(o=>o.map(x=>x.value).filter(Boolean));
  assert.deepEqual(wahl,['Brand.webm','Steckdose.jpg','Termin 1/Detail.jpg'],'Auswahl: '+wahl);   // ohne _360 und _aussortiert
  await page.fill('#nzTitel','Steckdose Arbeitsplatte');
  for(const v of ['Steckdose.jpg','Brand.webm','Termin 1/Detail.jpg'])await page.selectOption('#nzMedienWahl',v);
  assert.equal(await page.locator('#nzMedien .mz').count(),3);
  await page.fill('#nzText','Verschmorte Doppelsteckdose.');await page.click('#nzOk');
  await page.waitForFunction(id=>{const n=(raum(id).notizen||[])[0];return n&&n.art==='karte'&&S.viewer.isLoaded();},KR);
  assert.deepEqual(await page.evaluate(id=>{const n=raum(id).notizen[0];return [n.titel,n.text,n.medien.map(m=>m.typ+':'+m.pfad).join('|')];},KR),['Steckdose Arbeitsplatte','Verschmorte Doppelsteckdose.','foto:Steckdose.jpg|video:Brand.webm|foto:Termin 1/Detail.jpg']);
  // Ansehen: Klick öffnet das Fenster, blättern, Esc schließt
  await page.click('#mAnsehen');await page.waitForFunction(()=>S.viewer.isLoaded()&&document.querySelector('#pano .notiz-karte'));
  await page.locator('#pano .notiz-karte').click({force:true});
  await page.waitForFunction(()=>{const i=document.querySelector('#bild .kf img');return i&&i.naturalWidth===800;});
  assert.match(await page.locator('#bild .kf .kfText').textContent(),/Steckdose Arbeitsplatte.*Verschmorte/);
  assert.equal(await page.locator('#bild .kf .kfZahl').textContent(),'1 / 3');
  await shot('8e-karte');
  await page.click('#bild .kf [aria-label="Nächstes"]');assert.equal(await page.locator('#bild .kf video').count(),1);
  await page.click('#bild .kf [aria-label="Nächstes"]');await page.waitForFunction(()=>{const i=document.querySelector('#bild .kf img');return i&&i.naturalWidth===400;});
  await page.keyboard.press('Escape');assert.equal(await page.locator('#bild .kf').count(),0);
  // Verpixeln: Stelle in der Bildmitte
  const streifen=async(src)=>page.evaluate(async src=>{const b=await (await fetch(src)).blob(),bm=await createImageBitmap(b),c=new OffscreenCanvas(bm.width,bm.height),x=c.getContext('2d');x.drawImage(bm,0,0);
    const d=x.getImageData(Math.round(bm.width/2)-40,Math.round(bm.height/2),80,1).data;let lo=255,hi=0;for(let i=0;i<d.length;i+=4){lo=Math.min(lo,d[i]);hi=Math.max(hi,d[i]);}return hi-lo;},src);
  assert.ok(await streifen(await page.evaluate(id=>S.urls.get(id),KR))>150,'Testbild hat keine Streifen');
  await page.click('#mBearbeiten');await page.waitForFunction(()=>S.viewer.isLoaded()&&document.getElementById('bPix'));
  await page.evaluate(()=>S.viewer.lookAt(0,0,100,false));await page.waitForTimeout(200);
  await page.click('#bPix');assert.match(await page.locator('#hinweis').textContent(),/Gesicht, Kennzeichen/);
  await page.mouse.click(pz.x+pz.width/2,pz.y+pz.height/2);
  await page.waitForFunction(id=>(raum(id).verpixeln||[]).length===1,KR);
  const pv=await page.evaluate(id=>raum(id).verpixeln[0],KR);assert.ok(Math.abs(pv.yaw)<2&&Math.abs(pv.pitch)<2&&pv.groesse===8,JSON.stringify(pv));
  await page.evaluate(()=>texturenAuffrischen());await page.waitForFunction(id=>S.textur.get(id)&&S.textur.get(id).url&&S.viewer.isLoaded(),KR);
  assert.ok(await streifen(await page.evaluate(id=>S.textur.get(id).url,KR))<60,'nicht verpixelt');
  assert.equal(await page.evaluate(id=>S.viewer.getConfig().panorama===S.textur.get(id).url,KR),true,'Anzeige zeigt nicht das verpixelte Bild');
  assert.equal(await page.locator('#pano .pixmarke').count(),1);
  await page.click('.nz[data-id="v1"] button[title="Größer"]');await page.waitForFunction(id=>raum(id).verpixeln[0].groesse===10,KR);
  // Solange das verpixelte Bild fehlt (z. B. gleich nach dem Öffnen), zeigt die Anzeige nie das unbearbeitete Bild
  assert.equal(await page.evaluate(id=>{const r=raum(id),t=S.textur.get(id);S.textur.delete(id);const u=texturUrl(r);S.textur.set(id,t);return u!==S.urls.get(id)&&u.startsWith('data:image/jpeg');},KR),true,'unverpixeltes Bild als Ersatz');
  // Nahe am Pol (Decke): die ganze Kugelkappe wird verpixelt, nicht nur ein Streifen
  const polRest=await page.evaluate(()=>{const w=1024,h=512,img=new ImageData(w,h);for(let i=0;i<img.data.length;i+=4){img.data[i]=(i*7919)%251;img.data[i+1]=(i*104729)%241;img.data[i+2]=(i*1299709)%239;img.data[i+3]=255;}
    const vor=new Uint8ClampedArray(img.data),G=Math.PI/180,p={yaw:40,pitch:85,groesse:30};bildPatchen(img,{verpixeln:[p]},null);
    let innen=0,gleich=0;for(let v=0;v<h;v++)for(let u=0;u<w;u++){const lat=(90-(v+.5)/h*180)*G,lon=((u+.5)/w-.5)*2*Math.PI;
      if(Math.sin(lat)*Math.sin(p.pitch*G)+Math.cos(lat)*Math.cos(p.pitch*G)*Math.cos(lon-p.yaw*G)<Math.cos(p.groesse*G))continue;innen++;const i=(v*w+u)*4;if(img.data[i]===vor[i]&&img.data[i+1]===vor[i+1])gleich++;}
    return gleich/innen;});
  assert.ok(polRest<.02,'am Pol unverpixelte Bildpunkte: '+polRest);
  // Logo am Boden
  await page.check('#logoAn');await page.waitForFunction(()=>S.rg.logo&&S.rg.logo.an&&document.getElementById('logoGroesse'));
  await page.evaluate(()=>texturenAuffrischen());await page.waitForFunction(id=>{const t=S.textur.get(id);return t&&t.url&&t.key.endsWith('|24')&&S.viewer.isLoaded();},KR);
  const boden=await page.evaluate(async id=>{const bm=await createImageBitmap(S.textur.get(id).blob),c=new OffscreenCanvas(bm.width,bm.height),x=c.getContext('2d');x.drawImage(bm,0,0);
    const v=Math.round((90+72)/180*bm.height),p=x.getImageData(Math.round(bm.width*.25),v,1,1).data,q=x.getImageData(Math.round(bm.width*.25),Math.round(bm.height*.6),1,1).data;return [...p.slice(0,3),...q.slice(0,3)];},KR);
  assert.ok(boden.slice(0,3).every(c=>c>230),'Logo-Scheibe nicht weiß: '+boden);assert.ok(boden[4]>120&&boden[3]<160,'Bild über dem Logo verändert: '+boden);
  await page.evaluate(()=>S.viewer.lookAt(-90,0,110,false));await page.waitForTimeout(300);await shot('8e-logo');
  // Ansicht als Foto: auch verpixelt
  await page.evaluate(()=>S.viewer.lookAt(0,0,60,false));await page.waitForTimeout(200);
  await page.evaluate(()=>{S.letzteAnsicht=null;});await page.click('#bFoto');await page.waitForFunction(()=>S.letzteAnsicht&&!document.getElementById('arbeit').classList.contains('auf'),null,{timeout:30000});
  const ansicht=await page.evaluate(async([P,n])=>{let d=await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner');d=await (await (await d.getDirectoryHandle(P)).getDirectoryHandle('Fotos')).getDirectoryHandle('360 Ansichten');
    const bm=await createImageBitmap(await (await d.getFileHandle(n)).getFile()),c=new OffscreenCanvas(bm.width,bm.height),x=c.getContext('2d');x.drawImage(bm,0,0);
    const q=x.getImageData(bm.width/2-50,bm.height/2,100,1).data;let lo=255,hi=0;for(let i=0;i<q.length;i+=4){lo=Math.min(lo,q[i]);hi=Math.max(hi,q[i]);}return hi-lo;},[KB,await page.evaluate(()=>S.letzteAnsicht)]);
  assert.ok(ansicht<60,'Ansicht als Foto nicht verpixelt: '+ansicht);
  // Gespeichert: Format 2, Karte, Stelle, Logo
  await page.waitForTimeout(900);
  const kg=JSON.parse((await lies(page,'_Spektron/RundgangKit/_Rundgang.json',KB)).text);
  assert.equal(kg.version,2);assert.deepEqual(kg.logo,{an:true,groesse:24});assert.equal(kg.raeume[0].verpixeln[0].groesse,10);assert.equal(kg.raeume[0].notizen[0].medien.length,3);
  // Weitergabe: Karte mit Fotos und Video, Bild verpixelt mit Logo
  const kHtml=await page.evaluate(async()=>{const b=await weitergabeBauen({});return {t:await b.text(),h:b.hinweise};});
  assert.deepEqual(kHtml.h,[]);assert.ok(kHtml.t.includes('data:video/webm'),'Video fehlt in der Datei');
  fs.writeFileSync(path.join(out,'weitergabe-karte.html'),kHtml.t);
  const p6=await neueSeite();await p6.goto(basis+'/tests/out/weitergabe-karte.html');
  await p6.waitForFunction(()=>typeof v==='object'&&v.isLoaded&&v.isLoaded()&&document.querySelector('.notiz-karte'),null,{timeout:30000});
  await p6.evaluate(()=>v.lookAt(0,40,100,false));await p6.waitForTimeout(300);
  await p6.locator('.notiz-karte').click({force:true});await p6.waitForFunction(()=>{const i=document.querySelector('.kf img');return i&&i.naturalWidth===800;});
  await p6.click('.kf [aria-label="Nächstes"]');assert.equal(await p6.locator('.kf video').count(),1);
  await p6.keyboard.press('Escape');assert.equal(await p6.locator('.kf').count(),0);
  const exStreifen=await p6.evaluate(async()=>{const bm=await createImageBitmap(await (await fetch(D.raeume[0].bild)).blob()),c=new OffscreenCanvas(bm.width,bm.height),x=c.getContext('2d');x.drawImage(bm,0,0);
    const d=x.getImageData(bm.width/2-40,bm.height/2,80,1).data;let lo=255,hi=0;for(let i=0;i<d.length;i+=4){lo=Math.min(lo,d[i]);hi=Math.max(hi,d[i]);}return hi-lo;});
  assert.ok(exStreifen<110,'Weitergabe nicht verpixelt: '+exStreifen); // unverpixelt ~255; JPEG-Ränder der Blöcke heben den Wert etwas
  await p6.close();
  // Original und Arbeitskopie bleiben unverändert
  assert.ok(await streifen(await page.evaluate(id=>S.urls.get(id),KR))>150,'Arbeitskopie verändert');
  schritt(`Info-Karte mit 2 Fotos und Video${videoOk?'':' (Testvideo nur Platzhalter)'} (Auswahl aus „Fotos“ ohne _360/_aussortiert), Fenster mit Blättern, Verpixeln (Rundgang, Ansicht als Foto, Weitergabe), Spektron-Logo am Boden, Format 2 gespeichert`);

  // 8f) Fotos direkt öffnen – ohne Projekt, nichts wird gespeichert
  {
  const archivVorher=await page.evaluate(async()=>{const a=await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner');const l=[];for await(const k of a.keys())l.push(k);return l.sort().join('|');});
  const jpg=await page.evaluate(async()=>{const mach=async(w,h,farbe,text)=>{const c=new OffscreenCanvas(w,h),x=c.getContext('2d');x.fillStyle=farbe;x.fillRect(0,0,w,h);x.fillStyle='#000';x.font='60px sans-serif';x.fillText(text,w/2-100,h/2);
      const b=await c.convertToBlob({type:'image/jpeg',quality:.9});return b;};
    const b64=async b=>{const u=new Uint8Array(await b.arrayBuffer());let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s);};
    return {flur:await b64(await mitExif(await mach(2048,1024,'#cde','Flur'),'2026:12:08 10:05:00')),kueche:await b64(await mitExif(await mach(2048,1024,'#edc','Kueche'),'2026:12:08 10:01:00')),
      bad:await b64(await mach(2048,1024,'#dec','Bad')),flach:await b64(await mach(800,600,'#ccc','flach')),detail:await b64(await mach(640,480,'#c33','Detail'))};});
  const F=(name,k,mime='image/jpeg')=>({name,mimeType:mime,buffer:Buffer.from(jpg[k],'base64')});
  await page.goto(url);await page.waitForSelector('#sDirekt');
  {const [fc]=await Promise.all([page.waitForEvent('filechooser'),page.click('#sDirekt')]);
    await fc.setFiles([F('Flur.jpg','flur'),F('Küche.jpg','kueche'),F('Grundriss.jpg','flach'),{name:'IMG_1.insp',mimeType:'application/octet-stream',buffer:Buffer.from('xx')}]);}
  await page.waitForFunction(()=>S.lose&&S.rg&&S.rg.raeume.length===2&&S.viewer&&S.viewer.isLoaded(),null,{timeout:30000});
  assert.deepEqual(await page.evaluate(()=>S.rg.raeume.map(r=>r.titel)),['Küche','Flur'],'nach Aufnahmezeit');
  assert.equal(await page.evaluate(()=>S.rg.start),await page.evaluate(()=>S.rg.raeume[0].id));
  assert.match(await page.locator('#pName').textContent(),/^Rundgang vom \d\d\.\d\d\.\d{4}$/);
  assert.match(await page.locator('#stand').textContent(),/Änderungen nur in diesem Fenster/);
  const gelbe=await page.locator('#seite .gelb').allTextContents();
  assert.ok(gelbe.some(t=>/Grundriss\.jpg.*kein 360°-Foto/.test(t))&&gelbe.some(t=>/IMG_1\.insp.*Kameraformat/.test(t)),'Hinweise: '+gelbe);
  // dazunehmen (Knopf), doppelt gewähltes Foto wird erkannt
  {const [fc]=await Promise.all([page.waitForEvent('filechooser'),page.click('#bDirektDazu')]);await fc.setFiles([F('Bad.jpg','bad'),F('Flur.jpg','flur')]);}
  await page.waitForFunction(()=>S.rg.raeume.length===3&&S.aktuell===S.rg.raeume[2].id&&S.viewer.isLoaded());
  assert.equal(await page.evaluate(()=>S.rg.raeume[2].titel),'Bad');
  // hineinziehen nimmt dazu
  await page.evaluate(async b=>{const bin=Uint8Array.from(atob(b),c=>c.charCodeAt(0)),dt=new DataTransfer();dt.items.add(new File([bin],'Keller.jpg',{type:'image/jpeg'}));
    dispatchEvent(new DragEvent('drop',{dataTransfer:dt,cancelable:true}));},jpg.bad); // gleicher Inhalt, anderer Name
  await page.waitForFunction(()=>S.rg.raeume.length===4&&S.rg.raeume[3].titel==='Keller');
  // Bearbeiten: kein Plan-Abschnitt, Durchgang, Verpixeln und Info-Karte mit Foto vom Gerät
  await page.click('#mBearbeiten');await page.waitForSelector('#bDirektDazu');
  assert.equal(await page.locator('#seite h3',{hasText:'Ort im Plan'}).count(),0);
  await page.click('#bNotiz');{const pz=await page.locator('#pano').boundingBox();await page.mouse.click(pz.x+pz.width/2,pz.y+pz.height/2);}
  await page.waitForSelector('#menue.auf #nzArt');await page.selectOption('#nzArt','karte');await page.fill('#nzTitel','Detail');
  {const [fc]=await Promise.all([page.waitForEvent('filechooser'),page.click('#nzMedienDirekt')]);await fc.setFiles([F('Detail.jpg','detail')]);}
  assert.equal(await page.locator('#nzMedien .mz').count(),1);await page.click('#nzOk');
  await page.waitForFunction(()=>(raum(S.aktuell).notizen||[]).some(n=>n.art==='karte'&&n.medien.length===1));
  // Ansicht als Foto: Download aus dem Original (volle Größe)
  {const [dl]=await Promise.all([page.waitForEvent('download'),page.click('#bFoto')]);assert.ok(dl);}
  // Weitergabe: alle vier Räume, Karte mit Foto, Titel
  const wg=await page.evaluate(async()=>{const b=await weitergabeBauen({});const t=await b.text();return {n:(t.match(/"bild":"data:image\/jpeg/g)||[]).length,karte:/"karte":\{"titel":"Detail"[^}]*"medien":\[\{"typ":"foto"/.test(t),titel:/Rundgang vom/.test(t),h:b.hinweise};});
  assert.equal(wg.n,4);assert.ok(wg.karte,'Karte fehlt in der Datei');assert.ok(wg.titel);assert.deepEqual(wg.h,[]);
  // Schließen warnt, im Archiv ist nichts entstanden
  assert.equal(await page.evaluate(()=>{const e=new Event('beforeunload',{cancelable:true});dispatchEvent(e);return e.defaultPrevented;}),true);
  assert.equal(await page.evaluate(async()=>{const a=await (await navigator.storage.getDirectory()).getDirectoryHandle('Mosaik Archivordner');const l=[];for await(const k of a.keys())l.push(k);return l.sort().join('|');}),archivVorher);
  await shot('8f-direkt');
  await page.click('#ordner');await page.waitForSelector('#meldeKnopf');assert.match(await page.locator('#melden').textContent(),/sind dann weg/);assert.equal(await page.evaluate(()=>S.lose&&S.rg.raeume.length),4);
  // gleicher Name ohne Endung, andere Größe: zweiter Name bekommt „ (2)“ (früher Endlosschleife)
  await page.evaluate(async([a,b])=>{const f=(x,n)=>new File([Uint8Array.from(atob(x),c=>c.charCodeAt(0))],n,{type:'image/jpeg'});await direktOeffnen([f(a,'Pano'),f(b,'Pano')],true);},[jpg.bad,jpg.flur]);
  assert.deepEqual(await page.evaluate(()=>S.rg.raeume.slice(-2).map(r=>r.datei).sort()),['Pano','Pano (2)']);
  // 8g) Arbeitsstand speichern und wieder öffnen
  await page.evaluate(()=>{const [a,b]=S.rg.raeume;a.durchgaenge.push({id:'d'+(++S.rg.zaehler.durchgang),ziel:b.id,yaw:10,pitch:-3});(a.verpixeln=[]).push({id:'v'+(++S.rg.zaehler.pix),yaw:0,pitch:0,groesse:8});a.titel='Küche hinten';geaendert();});
  const vorher=await page.evaluate(()=>JSON.stringify(S.rg.raeume.map(r=>[r.id,r.titel,r.durchgaenge,r.verpixeln||[],(r.notizen||[]).map(n=>[n.art,n.titel,(n.medien||[]).length])])));
  await page.evaluate(()=>{window.showSaveFilePicker=undefined;});
  const [dlS]=await Promise.all([page.waitForEvent('download'),page.click('#bArbeitsstand')]);
  const standPfad=path.join(out,'arbeitsstand.json');await dlS.saveAs(standPfad);
  await page.waitForFunction(()=>/Arbeitsstand gespeichert um/.test(document.getElementById('stand').textContent));
  assert.equal(await page.evaluate(()=>{const e=new Event('beforeunload',{cancelable:true});dispatchEvent(e);return e.defaultPrevented;}),false,'nach dem Speichern keine Warnung');
  const st=JSON.parse(fs.readFileSync(standPfad,'utf8'));assert.equal(st.format,'spektron-rundgang-arbeitsstand');assert.equal(Object.keys(st.bilder).length,6);assert.equal(Object.keys(st.medien).length,1);
  page.on('dialog',d=>d.accept());
  await page.goto(url);await page.waitForSelector('#sDirekt');
  {const [fc]=await Promise.all([page.waitForEvent('filechooser'),page.click('#sDirekt')]);await fc.setFiles(standPfad);}
  await page.waitForFunction(()=>S.lose&&S.rg&&S.rg.raeume.length===6&&S.urls.size===6&&S.viewer&&S.viewer.isLoaded(),null,{timeout:30000});
  assert.equal(await page.evaluate(()=>JSON.stringify(S.rg.raeume.map(r=>[r.id,r.titel,r.durchgaenge,r.verpixeln||[],(r.notizen||[]).map(n=>[n.art,n.titel,(n.medien||[]).length])]))),vorher);
  assert.equal(await page.evaluate(()=>S.name),st.name);assert.equal(await page.evaluate(()=>S.medienUrls.size),1);
  assert.equal(await page.evaluate(()=>{const e=new Event('beforeunload',{cancelable:true});dispatchEvent(e);return e.defaultPrevented;}),false);
  // weiterarbeiten: neues Foto dazu, Zähler laufen weiter
  {const [fc]=await Promise.all([page.waitForEvent('filechooser'),page.click('#bDirektDazu')]);await fc.setFiles([F('Garage.jpg','bad')]);}
  await page.waitForFunction(()=>S.rg.raeume.length===7);assert.equal(await page.evaluate(()=>S.rg.raeume[6].id),'r7');
  // kaputte Datei: Hinweis, nichts geht verloren
  {const [fc]=await Promise.all([page.waitForEvent('filechooser'),page.click('#bDirektDazu')]);await fc.setFiles([{name:'kaputt.json',mimeType:'application/json',buffer:Buffer.from('{"format":"anders"}')}]);}
  await page.waitForFunction(()=>/kaputt\.json.*lässt sich nicht öffnen/.test(document.getElementById('melden').textContent));assert.equal(await page.evaluate(()=>S.rg.raeume.length),7);
  // gültige Hülle, aber kaputte Bilder: offener Rundgang bleibt, kein Warten
  {const k=JSON.parse(fs.readFileSync(standPfad,'utf8'));for(const id in k.bilder)k.bilder[id]='data:image/jpeg;base64,%%%';k.medien={'Direkt/x.jpg':'data:image/jpeg;base64,%%%'};
    const [fc]=await Promise.all([page.waitForEvent('filechooser'),page.click('#bDirektDazu')]);await fc.setFiles([{name:'halb.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(k))}]);}
  await page.waitForFunction(()=>/halb\.json.*kein lesbares Bild/.test(document.getElementById('melden').textContent));
  assert.equal(await page.evaluate(()=>S.rg.raeume.length+':'+S.urls.size+':'+document.getElementById('arbeit').classList.contains('auf')),'7:7:false');
  // Änderung während des Speicherns bleibt „nicht gespeichert“
  await page.evaluate(async()=>{let fertig;window.showSaveFilePicker=async()=>({createWritable:async()=>({write:async()=>{raum(S.aktuell).titel+=' x';speichern();},close:async()=>{}})});await arbeitsstandSpeichern();window.showSaveFilePicker=undefined;});
  assert.equal(await page.evaluate(()=>S.loseGeaendert),true,'Änderung beim Speichern ging als gespeichert durch');
  // ungespeicherte Änderungen: gespeicherten Rundgang öffnen fragt erst, offener Rundgang bleibt bis zum Knopf
  {const [fc]=await Promise.all([page.waitForEvent('filechooser'),page.click('#bDirektDazu')]);await fc.setFiles(standPfad);}
  await page.waitForSelector('#meldeKnopf');assert.match(await page.locator('#melden').textContent(),/wird dabei ersetzt/);
  assert.equal(await page.evaluate(()=>S.rg.raeume.length),7);
  await page.click('#meldeKnopf');await page.waitForFunction(()=>S.rg.raeume.length===6&&S.viewer&&S.viewer.isLoaded()&&!S.loseGeaendert,null,{timeout:30000});
  // 8h) Pfad zum Durchklicken: „Weiter“ am Bildrand, Blick zur Tür, Zoom, nächster Raum – auch in der Weitergabe
  await page.click('#mAnsehen');
  const pf=await page.evaluate(()=>sichtbar().map(r=>r.id));
  await page.evaluate(id=>S.viewer.loadScene(id),pf[0]);await page.waitForFunction(id=>S.viewer.getScene()===id&&S.viewer.isLoaded(),pf[0]);
  await page.waitForFunction(n=>{const z=document.querySelector('#bild .pfadzahl');return z&&z.textContent==='1 / '+n;},pf.length);
  assert.equal(await page.isVisible('#bild .pfadk.zurueck'),false);
  assert.equal(await page.evaluate(()=>S.viewer.getContainer().contains(document.querySelector('.pfadk.weiter'))&&S.viewer.getContainer().contains(document.querySelector('.pfadzahl'))),true,'Pfad-Knöpfe müssen im Viewer liegen (Vollbild)');
  assert.match(await page.locator('#bild .pfadk.weiter').textContent(),new RegExp('Weiter.*'+await page.evaluate(id=>raum(id).titel,pf[1])));
  await page.evaluate(()=>{window.__blicke=[];const lk=S.viewer.lookAt.bind(S.viewer);S.viewer.lookAt=function(p,y,h,...r){__blicke.push([Math.round(p),Math.round(y),Math.round(h)]);return lk(p,y,h,...r);};});
  await page.click('#bild .pfadk.weiter');
  await page.waitForFunction(id=>S.viewer.getScene()===id&&S.viewer.isLoaded(),pf[1],{timeout:8000});
  const blicke=await page.evaluate(()=>__blicke);assert.deepEqual(blicke[0].slice(0,2),[-3,10],'Blick zur Tür: '+JSON.stringify(blicke));assert.equal(blicke[1][2],40,'Zoom');
  await page.waitForFunction(n=>document.querySelector('#bild .pfadzahl').textContent==='2 / '+n,pf.length);
  await page.click('#bild .pfadk.zurueck');await page.waitForFunction(id=>S.viewer.getScene()===id&&S.viewer.isLoaded(),pf[0],{timeout:8000});
  await shot('8h-pfad');
  // abschaltbar
  await page.click('#mBearbeiten');await page.waitForSelector('#pfadAn');await page.uncheck('#pfadAn');await page.click('#mAnsehen');
  await page.waitForFunction(()=>S.viewer&&S.viewer.isLoaded());assert.equal(await page.locator('#bild .pfadk').count(),0);
  await page.click('#mBearbeiten');await page.check('#pfadAn');await page.click('#mAnsehen');await page.waitForSelector('#bild .pfadk.weiter',{state:'visible'});
  // Weitergabe
  {const t=await page.evaluate(async()=>await (await weitergabeBauen({})).text());fs.writeFileSync(path.join(out,'weitergabe-pfad.html'),t);
    const p8=await neueSeite();await p8.goto(basis+'/tests/out/weitergabe-pfad.html');
    await p8.waitForFunction(()=>typeof v==='object'&&v.isLoaded&&v.isLoaded()&&document.querySelector('.pfadk.weiter'),null,{timeout:30000});
    assert.equal(await p8.evaluate(()=>v.getContainer().contains(document.querySelector('.pfadk.weiter'))),true,'Weitergabe: Pfad-Knöpfe im Viewer');
    const erst=await p8.evaluate(()=>v.getScene());await p8.click('.pfadk.weiter');await p8.waitForFunction(a=>v.getScene()!==a&&v.isLoaded(),erst,{timeout:8000});
    assert.equal(await p8.locator('.pfadzahl').textContent(),'2 / '+pf.length);await p8.screenshot({path:path.join(out,'8h-weitergabe.png')});await p8.close();}
  schritt('Pfad zum Durchklicken: „Weiter“/„Zurück“ am Bildrand in der Reihenfolge der Räume, Blick zur Tür und Zoom, dann nächster Raum; abschaltbar; auch in der weitergegebenen Datei');
  schritt('Arbeitsstand ohne Projekt: speichern als eine Datei (Bilder, Durchgänge, Verpixeln, Karte mit Foto), wieder öffnen und weitermachen; kaputte Datei nur Hinweis');
  schritt('Fotos direkt öffnen ohne Projekt: Knopf und Hineinziehen, Sortierung nach Aufnahmezeit, Hinweise zu flachem Foto und .insp, Doppelte erkannt, Info-Karte mit Foto vom Gerät, Ansicht als Download, Weitergabe; nichts gespeichert, Warnung beim Schließen');
  }

  // 9) Beispiel ohne Projekt
  await page.goto(url);await page.click('text=Beispiel ansehen');
  await page.waitForFunction(()=>S.demo&&S.viewer&&S.viewer.isLoaded());
  assert.equal(await page.locator('#stand').textContent(),'Beispiel – Änderungen werden nicht gespeichert.');
  assert.equal(await page.isVisible('#karte'),true);
  await page.evaluate(()=>{const c=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){window.__dl=this.download;return c.call(this);};});
  await Promise.all([page.waitForEvent('download'),page.click('#bFoto')]);   // der Test-Chrome meldet Namen mit Umlaut nur als „download“
  assert.equal(await page.evaluate(()=>window.__dl),'Küche (Beispiel) - Ansicht 1.jpg');
  await shot('9-beispiel');
  schritt('Beispiel-Rundgang ohne Projekt, mit Karte; Ansicht als Foto wird dort heruntergeladen');

  assert.deepEqual(fremd,[],'Anfragen ins Netz: '+fremd.join(', '));
  assert.deepEqual(fehler,[],'Fehler im Browser:\n'+fehler.join('\n'));
  schritt('Keine Anfrage ins Internet, keine Fehler im Browser');
  await browser.close();server.close();console.log('Alle Prüfungen grün.');
})().catch(e=>{console.error(e);process.exit(1);});
