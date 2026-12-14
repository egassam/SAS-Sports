// Push alerts for favorites (user, November 8, 2026: "Let's do push alerts
// next"). Checks the Web Push encryption against a vector made by http_ece
// (an independent RFC 8291 implementation), the VAPID signature, which alerts
// are due, and the whole run in the Worker: subscribe, a favorite's game goes
// live (one alert), stays live (none), ends (the final), a dropped
// subscription is deleted, and scopes stay apart.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import nodeCrypto from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {createSourceFetch,SOURCE_TTL} from '../src/source-fetch.mjs';
import {rosterSocialInstagrams} from '../src/roster-socials.js';
import {schoolModuleDeps} from './school-module-deps.mjs';
import {b64url,fromB64url,encryptPayload,vapidSigningKey,vapidHeader,validSubscription,cleanFavorites,dueAlerts,alertMessage,pushEventKey} from '../src/push-alerts.mjs';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');

// ---- Encryption: the same bytes http_ece makes for the same keys and salt.
{
  const v=JSON.parse(read('./fixtures/push-vector.json'));
  const pub=fromB64url(v.as_public);
  const privateKey=await crypto.subtle.importKey('jwk',{kty:'EC',crv:'P-256',x:b64url(pub.slice(1,33)),y:b64url(pub.slice(33)),d:v.as_private,ext:true},{name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);
  const publicKey=await crypto.subtle.importKey('raw',pub,{name:'ECDH',namedCurve:'P-256'},true,[]);
  const out=await encryptPayload(v.message,{p256dh:v.ua_public,auth:v.auth},{salt:fromB64url(v.salt),serverKeys:{publicKey,privateKey}});
  assert.equal(b64url(out),v.expected,'aes128gcm output matches http_ece');
}
// The phone's side, to read what the Worker sends.
function decrypt(body,ua,auth){
  const h=(k,d)=>nodeCrypto.createHmac('sha256',k).update(d).digest();
  const salt=body.subarray(0,16),idlen=body[20],as=body.subarray(21,21+idlen),cipher=body.subarray(21+idlen);
  const prkKey=h(auth,ua.computeSecret(as));
  const ikm=h(prkKey,Buffer.concat([Buffer.from('WebPush: info\0'),ua.getPublicKey(),as,Buffer.from([1])]));
  const prk=h(salt,ikm);
  const cek=h(prk,Buffer.concat([Buffer.from('Content-Encoding: aes128gcm\0'),Buffer.from([1])])).subarray(0,16);
  const nonce=h(prk,Buffer.concat([Buffer.from('Content-Encoding: nonce\0'),Buffer.from([1])])).subarray(0,12);
  const d=nodeCrypto.createDecipheriv('aes-128-gcm',cek,nonce);d.setAuthTag(cipher.subarray(-16));
  const plain=Buffer.concat([d.update(cipher.subarray(0,-16)),d.final()]);
  assert.equal(plain.at(-1),2,'last-record delimiter');
  return JSON.parse(plain.subarray(0,-1).toString());
}

// ---- VAPID
const vapid=nodeCrypto.createECDH('prime256v1');vapid.generateKeys();
const VAPID_PUBLIC_KEY=b64url(vapid.getPublicKey()),VAPID_PRIVATE_KEY=b64url(vapid.getPrivateKey());
{
  const key=await vapidSigningKey(VAPID_PUBLIC_KEY,VAPID_PRIVATE_KEY);
  const header=await vapidHeader('https://fcm.googleapis.com/fcm/send/x',{publicKey:VAPID_PUBLIC_KEY,signingKey:key,subject:'https://sas.example/bot',now:Date.UTC(2026,10,8)});
  const [,t,k]=header.match(/^vapid t=([^,]+), k=(.+)$/);
  assert.equal(k,VAPID_PUBLIC_KEY);
  const [a,b,s]=t.split('.');
  assert.deepEqual(JSON.parse(Buffer.from(b,'base64url')),{aud:'https://fcm.googleapis.com',exp:Date.UTC(2026,10,8)/1000+43200,sub:'https://sas.example/bot'});
  const verify=await crypto.subtle.importKey('raw',fromB64url(VAPID_PUBLIC_KEY),{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
  assert.ok(await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},verify,fromB64url(s),new TextEncoder().encode(`${a}.${b}`)),'ES256 signature verifies');
}

// ---- The key check (reported by /api/push/config, never the key itself)
{
  const {vapidKeyCheck}=await import('../src/push-alerts.mjs');
  assert.deepEqual(await vapidKeyCheck(VAPID_PUBLIC_KEY,VAPID_PRIVATE_KEY),{ok:true});
  assert.deepEqual(await vapidKeyCheck(VAPID_PUBLIC_KEY,` ${VAPID_PRIVATE_KEY}\n`),{ok:true},'spaces and a newline are trimmed');
  // As pasted: quotes, a label, a line break inside the key.
  for(const pasted of [`"${VAPID_PRIVATE_KEY}"`,`'${VAPID_PRIVATE_KEY}'`,`VAPID_PRIVATE_KEY=${VAPID_PRIVATE_KEY}`,`VAPID_PRIVATE_KEY: "${VAPID_PRIVATE_KEY}"`,`${VAPID_PRIVATE_KEY.slice(0,20)}\n${VAPID_PRIVATE_KEY.slice(20)}`])
    assert.deepEqual(await vapidKeyCheck(VAPID_PUBLIC_KEY,pasted),{ok:true},`key found in ${JSON.stringify(pasted.replace(VAPID_PRIVATE_KEY,'<key>'))}`);
  assert.match((await vapidKeyCheck(VAPID_PUBLIC_KEY,VAPID_PUBLIC_KEY)).problem,/87 characters \(87 key characters\) \(that is the public key length\)/,'the public key pasted as the secret is reported');
  assert.equal((await vapidKeyCheck(VAPID_PUBLIC_KEY,'"/tmp/x/key.txt"')).problem,'VAPID_PRIVATE_KEY has no 43-character key in it; saved value: 16 characters (10 key characters, 2 quotes, 4 path or URL characters)');
  const other=nodeCrypto.createECDH('prime256v1');other.generateKeys();
  const mismatch=await vapidKeyCheck(VAPID_PUBLIC_KEY,b64url(other.getPrivateKey()));
  assert.equal(mismatch.ok,false,'a private key from another pair is reported');
}

// ---- Pure rules
const ua=nodeCrypto.createECDH('prime256v1');ua.generateKeys();
const auth=nodeCrypto.randomBytes(16);
const subscription={endpoint:'https://push.example/send/phone-1',keys:{p256dh:b64url(ua.getPublicKey()),auth:b64url(auth)}};
assert.ok(validSubscription(subscription));
assert.equal(validSubscription({...subscription,endpoint:'http://push.example/x'}),null,'https only');
assert.equal(validSubscription({...subscription,keys:{...subscription.keys,auth:'AAAA'}}),null,'16-byte auth');
assert.deepEqual(cleanFavorites(['kstate','kstate','Bad Id',7,'x'],id=>id!=='x'),['kstate']);
{
  const live={espn_event_id:'1',school_id:'kstate',status:'Live'},final={...live,status:'Final'};
  assert.deepEqual(dueAlerts([live],new Map()).alerts.map(a=>a.kind),['start']);
  assert.deepEqual(dueAlerts([live],new Map([['1|kstate','live']])).alerts,[],'once per game');
  assert.deepEqual(dueAlerts([final],new Map([['1|kstate','live']])).alerts.map(a=>a.kind),['final']);
  const quiet=dueAlerts([final],new Map());
  assert.deepEqual([quiet.alerts.length,quiet.rows[0].state],[0,'final'],'a final never seen live is recorded, not sent');
  assert.deepEqual(dueAlerts([final],new Map([['1|kstate','final']])).alerts,[]);
  const m=alertMessage({kind:'final',game:{...final,short_name:'K-State',sport:'Football',opponent:'Baylor',school_score:'31',opponent_score:'24'}});
  assert.deepEqual(m,{title:'Final: K-State Football',body:'K-State 31, Baylor 24 (W)',url:'/?school=kstate',tag:pushEventKey(final)});
  assert.equal(alertMessage({kind:'start',game:{...live,short_name:'K-State',sport:'Football',relation:'at',opponent:'Baylor',headline:'1st 12:00'}}).title,'K-State Football is live');
}

// ---- The Worker: fake D1 (SQLite), fake caches, ESPN's Nov 8 NBA board.
function fakeD1(){
  const sqlite=new DatabaseSync(':memory:');
  const statement=(sql,args=[])=>({
    bind:(...a)=>statement(sql,a),
    async first(){return sqlite.prepare(sql).get(...args)??null},
    async all(){return{results:sqlite.prepare(sql).all(...args)}},
    async run(){sqlite.prepare(sql).run(...args);return{}},
    exec(){if(/^\s*SELECT/i.test(sql))return{results:sqlite.prepare(sql).all(...args)};sqlite.prepare(sql).run(...args);return{}}
  });
  return{sqlite,prepare:sql=>statement(sql),async batch(list){sqlite.exec('BEGIN');try{const out=list.map(s=>s.exec());sqlite.exec('COMMIT');return out}catch(e){sqlite.exec('ROLLBACK');throw e}}};
}
const store=new Map();
globalThis.caches={default:{async match(r){return store.get(typeof r==='string'?r:r.url)?.clone()},async put(r,res){store.set(typeof r==='string'?r:r.url,res)},async delete(r){return store.delete(typeof r==='string'?r:r.url)}}};
const board=JSON.parse(gunzipSync(readFileSync(new URL('./fixtures/pro-sports/nba-board-20261108.json.gz',import.meta.url))).toString('utf8'));
const boardReads=[],sent=[];let pushStatus=201;
const fetch=async(input,init={})=>{
  const url=String(input?.url||input);
  if(url.startsWith('https://push.example/')){sent.push({url,init});return new Response(null,{status:pushStatus})}
  if(url.includes('/basketball/nba/scoreboard')){boardReads.push(url);return new Response(JSON.stringify(board),{status:200,headers:{'content-type':'application/json'}})}
  if(url.includes('site.api.espn.com'))boardReads.push(url);
  return new Response('',{status:404});
};
const source=read('../src/index.js').replace(/^import .*;\n/gm,'').replace('export default{','const handler={');
const schools=JSON.parse(read('../src/schools.json')),sponsoredSports=JSON.parse(read('../src/sponsored-sports.json')),teamThemes=JSON.parse(read('../src/team-themes.json'));
const deps={...schoolModuleDeps,createSourceFetch,SOURCE_TTL,schools,sponsoredSports,teamThemes,rosterSocialInstagrams,extractText:async()=>({text:''}),fetch};
const worker=Function(...Object.keys(deps),source+';return {handler,runPushAlerts,PRODUCTION_HOST,PUSH_CRON,feedCacheKey}')(...Object.values(deps));
const db=fakeD1();
const env={CATALOG_DB:db,VAPID_PUBLIC_KEY,VAPID_PRIVATE_KEY,SOURCE_FETCH_KEY:'secret'};
const host=worker.PRODUCTION_HOST,ctx={waitUntil(){}};
const call=(path,body,{method='POST',headers={},on=env,at=host}={})=>worker.handler.fetch(new Request(`https://${at}${path}`,{method,headers:{'content-type':'application/json',...headers},...(method==='POST'?{body:JSON.stringify(body)}:{})}),on,ctx);

assert.deepEqual(await (await call('/api/push/config',null,{method:'GET',on:{}})).json(),{enabled:false,public_key:null,covers:'College, pro, middle and high school teams: when a game starts and its final score'},'off without keys');
assert.equal((await call('/api/push/subscribe',{subscription,favorites:['chicago-bulls']},{on:{}})).status,503);
assert.equal((await (await call('/api/push/config',null,{method:'GET'})).json()).public_key,VAPID_PUBLIC_KEY);
{
  const bad=await (await call('/api/push/config',null,{method:'GET',on:{...env,VAPID_PRIVATE_KEY:'"oops"'}})).json();
  assert.deepEqual([bad.enabled,bad.public_key],[false,null]);
  assert.match(bad.key_problem,/VAPID_PRIVATE_KEY/);
  assert.ok(!JSON.stringify(bad).includes('oops'),'the secret is never echoed');
}
assert.equal((await call('/api/push/subscribe',{subscription:{endpoint:'nope'},favorites:[]})).status,400);
const subscribed=await (await call('/api/push/subscribe',{subscription,favorites:['chicago-bulls','philadelphia-76ers','manhattan-ks','no-such-team']})).json();
assert.deepEqual(subscribed,{subscribed:true,favorites:['chicago-bulls','philadelphia-76ers','manhattan-ks'],covered:['chicago-bulls','philadelphia-76ers','manhattan-ks']});
assert.equal((await call('/api/push/run',{})).status,401,'the run needs the source key');

// No subscriptions on a host: nothing is read.
assert.deepEqual(await worker.runPushAlerts(env,{origin:'https://other.example',now:new Date('2026-11-08T21:00:00Z')}),{scope:'other.example',subscriptions:0,boards:0,games:0,alerts:0,sent:0});
assert.equal(boardReads.length,0);

const now=new Date('2026-11-08T21:00:00Z');
let run=await worker.runPushAlerts(env,{now});
assert.equal(run.boards,1,'only the NBA board (the favorites\' league) is read');
assert.deepEqual(boardReads.filter(url=>!url.endsWith('/robots.txt')).map(url=>new URL(url).pathname),['/apis/site/v2/sports/basketball/nba/scoreboard'],'one board read (plus the source fetcher\'s robots.txt check)');
assert.deepEqual(run.alerts.map(a=>`${a.kind} ${a.school_id}`).sort(),['start chicago-bulls','start philadelphia-76ers'],'both sides of 76ers at Bulls are favorites');
assert.equal(sent.length,2);
for(const message of sent){
  assert.equal(message.init.method,'POST');
  assert.equal(message.init.headers['Content-Encoding'],'aes128gcm');
  assert.match(message.init.headers.Authorization,/^vapid t=[\w-]+\.[\w-]+\.[\w-]+, k=/);
  const body=decrypt(Buffer.from(message.init.body),ua,auth);
  assert.match(body.title,/ is live$/);
  assert.match(body.url,/^\/\?school=(chicago-bulls|philadelphia-76ers)$/);
}
run=await worker.runPushAlerts(env,{now});
assert.deepEqual([run.alerts.length,sent.length],[0,2],'no second start alert');

// The game ends: the final, with its score.
const game=board.events.find(e=>e.id==='401909945'),status=game.competitions[0].status;
status.type={...status.type,state:'post',completed:true,name:'STATUS_FINAL',detail:'Final',shortDetail:'Final',description:'Final'};
store.clear();
run=await worker.runPushAlerts(env,{now:new Date('2026-11-08T22:40:00Z')});
assert.deepEqual(run.alerts.map(a=>`${a.kind} ${a.school_id}`).sort(),['final chicago-bulls','final philadelphia-76ers']);
const finals=sent.slice(2).map(m=>decrypt(Buffer.from(m.init.body),ua,auth));
const phi=finals.find(m=>m.url.includes('76ers')),chi=finals.find(m=>m.url.includes('bulls'));
assert.match(phi.title,/^Final: /);assert.match(phi.body,/118, .* 116 \(W\)$/);
assert.match(chi.body,/116, .* 118 \(L\)$/);
run=await worker.runPushAlerts(env,{now:new Date('2026-11-08T22:42:00Z')});
assert.equal(run.alerts.length,0,'one final per game');

// A high school favorite (item 6, Nov 19): every 10 minutes its saved
// feed is read; a game seen pending today alerts when its final score is
// posted, once.
{
  const hsCopy=(status,extra={})=>{
    const e={id:'hs-'+status,school_id:'manhattan-ks',school:'Manhattan High School',sport:'Football',event_type:'GAME',status,title:'Manhattan at Derby',opponent:'Derby',start_time:'2026-11-20T19:00:00.000Z',...extra};
    const groups=[{school_id:'manhattan-ks',school:'Manhattan High School',sport:'Football',live:[],upcoming:status==='Final'?[]:[e],results:status==='Final'?[e]:[],other:[]}];
    store.set(worker.feedCacheKey(new URL(`https://${host}/live/feed/grouped?school=manhattan-ks&sport=Football`),'manhattan-ks','Football').url,new Response(JSON.stringify(groups),{headers:{'content-type':'application/json','x-sas-fetched-at':new Date().toISOString()}}));
  };
  const before=sent.length;
  hsCopy('Today');
  run=await worker.runPushAlerts(env,{now:new Date('2026-11-21T01:00:00Z')});
  assert.deepEqual([run.high_school_games,run.alerts.length],[1,0],'Nov 20, 7 PM Central: the game is seen, nothing sent');
  run=await worker.runPushAlerts(env,{now:new Date('2026-11-21T01:04:00Z')});
  assert.equal(run.high_school_games,0,'high school feeds are read every 10 minutes');
  hsCopy('Final',{school_score:'28',opponent_score:'21',headline:'W, 28-21'});
  run=await worker.runPushAlerts(env,{now:new Date('2026-11-21T03:10:00Z')});
  assert.deepEqual(run.alerts.map(a=>`${a.kind} ${a.school_id}`),['final manhattan-ks']);
  const m=decrypt(Buffer.from(sent.at(-1).init.body),ua,auth);
  assert.deepEqual([m.title,m.body,m.url],['Final: Manhattan Football','Manhattan 28, Derby 21 (W)','/?school=manhattan-ks']);
  assert.equal(sent.length,before+1);
  run=await worker.runPushAlerts(env,{now:new Date('2026-11-21T03:20:00Z')});
  assert.equal(run.alerts.length,0,'one final per game');
  store.clear();
  db.sqlite.prepare('UPDATE push_subscriptions SET last_sent=NULL').run();
}

// The test alert, then a phone that dropped the subscription (410) is deleted.
const test=await (await call('/api/push/test',{endpoint:subscription.endpoint})).json();
assert.deepEqual(test,{sent:true,status:201});
assert.equal(decrypt(Buffer.from(sent.at(-1).init.body),ua,auth).title,'No SAS Sports alerts are on');
assert.equal((await call('/api/push/test',{endpoint:subscription.endpoint})).status,429,'one test every 30 seconds');
// Feedback alerts for the owner (user, November 23, 2026: "I want to be
// notified when I get feedback").
{
  const owner=(body,o)=>call('/api/push/owner',{endpoint:subscription.endpoint,...body},o);
  assert.equal((await owner({code:'x'},{on:{...env,SOURCE_FETCH_KEY:undefined}})).status,503,'no owner code set up');
  assert.equal((await owner({code:'wrong'})).status,401);
  assert.equal((await call('/api/push/owner',{endpoint:'https://push.example/other',code:'secret'})).status,404,'a phone without alerts');
  const before=sent.length;
  assert.deepEqual(await (await owner({code:'secret'})).json(),{owner:true,sent:true},'the source key works as the owner code');
  assert.equal(decrypt(Buffer.from(sent.at(-1).init.body),ua,auth).title,'Feedback alerts are on');
  assert.deepEqual(await (await owner({code:'mine-only'},{on:{...env,OWNER_CODE:'mine-only'}})).json(),{owner:true,sent:true},'OWNER_CODE, when set');
  assert.equal((await owner({code:'secret'},{on:{...env,OWNER_CODE:'mine-only'}})).status,401,'OWNER_CODE replaces the source key');
  // A note sends one alert to the owner's phone, with the start of the message.
  const n=sent.length;
  const note=await call('/api/feedback',{kind:'missing',team:'Wamego',message:'Please add Wamego tennis and golf. '+'x'.repeat(300)},{headers:{origin:`https://${host}`}});
  assert.equal(note.status,200);
  assert.equal(sent.length,n+1,'one alert per note');
  const alert=decrypt(Buffer.from(sent.at(-1).init.body),ua,auth);
  assert.equal(alert.title,'New feedback · Missing team');
  assert.match(alert.body,/^Wamego: Please add Wamego tennis and golf\. x+…$/);
  assert.ok(alert.body.length<=170);
  assert.equal(alert.url,'/?feedback=1');
  // Only the owner's phone reads the notes.
  const list=await (await call('/api/push/feedback',{endpoint:subscription.endpoint})).json();
  assert.equal(list.feedback.length,1);assert.equal(list.feedback[0].team,'Wamego');
  assert.equal((await call('/api/push/feedback',{endpoint:'https://push.example/other'})).status,403);
  // Usage totals: the owner's phone only.
  assert.equal((await call('/api/push/stats',{endpoint:'https://push.example/other'})).status,403);
  const stats=await (await call('/api/push/stats',{endpoint:subscription.endpoint})).json();
  assert.equal(stats.alerts_on,1);assert.deepEqual(stats.app,{today:0,week:0,month:0,installed_month:0});assert.equal(stats.days.length,14);
  // A failed alert never loses the note.
  pushStatus=500;
  assert.equal((await call('/api/feedback',{message:'Second note'},{headers:{origin:`https://${host}`}})).status,200);
  assert.equal(db.sqlite.prepare('SELECT COUNT(*) AS n FROM feedback').get().n,2);
  pushStatus=201;
  // Guessing is limited (a preview's tries are its own).
  const preview='branch-sas-sports.example';
  for(let i=0;i<10;i++)assert.equal((await owner({code:'guess'+i},{at:preview})).status,401);
  assert.equal((await owner({code:'secret'},{at:preview})).status,429,'ten wrong codes an hour');
  assert.equal((await owner({code:'wrong'})).status,401,'production still answers');
  // No owner: a note sends nothing.
  db.sqlite.prepare('DELETE FROM push_owners').run();
  const m=sent.length;await call('/api/feedback',{message:'Third note'},{headers:{origin:`https://${host}`}});
  assert.equal(sent.length,m,'no owner, no alert');
  db.sqlite.prepare('UPDATE push_subscriptions SET last_sent=NULL').run();
}
db.sqlite.prepare("UPDATE push_subscriptions SET last_sent=NULL").run();
pushStatus=410;
assert.equal((await call('/api/push/test',{endpoint:subscription.endpoint})).status,410);
assert.equal(db.sqlite.prepare('SELECT COUNT(*) AS n FROM push_subscriptions').get().n,0,'dropped subscription deleted');

// Unsubscribe; a preview's subscription is its own scope.
pushStatus=201;
await call('/api/push/subscribe',{subscription,favorites:['chicago-bulls']},{at:'branch-sas-sports.example'});
assert.equal(db.sqlite.prepare('SELECT scope FROM push_subscriptions').get().scope,'branch-sas-sports.example');
assert.equal((await worker.runPushAlerts(env,{now})).subscriptions,0,'production does not send to a preview\'s subscriptions');
db.sqlite.prepare("INSERT INTO push_owners (scope,endpoint,added) VALUES ('branch-sas-sports.example',?, 'now')").run(subscription.endpoint);
await call('/api/push/unsubscribe',{endpoint:subscription.endpoint},{at:'branch-sas-sports.example'});
assert.equal(db.sqlite.prepare('SELECT COUNT(*) AS n FROM push_owners').get().n,0,'turning alerts off ends feedback alerts');
assert.equal(db.sqlite.prepare('SELECT COUNT(*) AS n FROM push_subscriptions').get().n,0);

// The page and the service worker.
const html=read('../public/index.html'),sw=read('../public/sw.js');
assert.match(html,/id="alertsButton"[^>]*hidden/,'Alerts button starts hidden (shown only when alerts are set up)');
assert.match(html,/dispatchEvent\(new Event\('sas-favorites-changed'\)\)/,'favorites changes are sent again');
assert.match(sw,/addEventListener\('push'/);assert.match(sw,/addEventListener\('notificationclick'/);
assert.equal(worker.PUSH_CRON,'*/2 * * * *');
assert.match(html,/const logo=document\.querySelector\('\.brandbar \.brand'\);let taps=\[\],ownerTap=null;\n  logo\?\.addEventListener\('pointerup'/,'five taps on the logo are counted from the start (not after the alerts set-up, which can stall on an iPhone)');
assert.ok(html.indexOf("logo?.addEventListener('pointerup'")<html.indexOf("await (await fetch('/api/push/config'"),'the tap counter starts before any await');
assert.ok(!/\bprompt\(/.test(html),'the owner code is typed in the page (no prompt(), which iPhone home screen apps may not show)');
assert.match(html,/\.brandbar \.brand\{touch-action:manipulation/,'quick taps on the logo are not taken as double-tap zoom');
assert.match(html,/get\('feedback'\)==='1'\)showFeedback\(\)/,'the alert opens the notes');
assert.match(html,/<button type="button" class="ghost owner-strip" id="ownerStrip" hidden><\/button>/,'the owner strip starts hidden (only the owner phone shows it)');
assert.match(html,/if\(sub&&isOwner\(\)\)refreshOwnerStrip\(sub\)/,'the owner phone shows today\'s numbers without the five taps');
console.log('push-alerts: encryption, VAPID, rules and the Worker run OK');
