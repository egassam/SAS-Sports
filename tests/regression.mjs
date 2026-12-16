import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';

const worker=readFileSync(new URL('../src/index.js',import.meta.url),'utf8');
const kstateModule=readFileSync(new URL('../src/schools/kstate.mjs',import.meta.url),'utf8');
const kansasModule=readFileSync(new URL('../src/schools/kansas.mjs',import.meta.url),'utf8');
const floridaModule=readFileSync(new URL('../src/schools/florida.mjs',import.meta.url),'utf8');
const oklahomaStateModule=readFileSync(new URL('../src/schools/oklahoma-state.mjs',import.meta.url),'utf8');
const utahModule=readFileSync(new URL('../src/schools/utah.mjs',import.meta.url),'utf8');
const arizonaStateModule=readFileSync(new URL('../src/schools/arizona-state.mjs',import.meta.url),'utf8');
const byuModule=readFileSync(new URL('../src/schools/byu.mjs',import.meta.url),'utf8');
const ucfModule=readFileSync(new URL('../src/schools/ucf.mjs',import.meta.url),'utf8');
const arizonaModule=readFileSync(new URL('../src/schools/arizona.mjs',import.meta.url),'utf8');
const baylorModule=readFileSync(new URL('../src/schools/baylor.mjs',import.meta.url),'utf8');
const cincinnatiModule=readFileSync(new URL('../src/schools/cincinnati.mjs',import.meta.url),'utf8');
const coloradoModule=readFileSync(new URL('../src/schools/colorado.mjs',import.meta.url),'utf8');
// Every school module by its file name (= school id), so a new module is
// covered without editing this file.
const schoolModuleSource=Object.fromEntries(readdirSync(new URL('../src/schools/',import.meta.url)).filter(file=>file.endsWith('.mjs')).map(file=>[file.slice(0,-4),readFileSync(new URL(`../src/schools/${file}`,import.meta.url),'utf8')]));
// A school's routes and tags live in its module once it has one, otherwise in
// the Worker.
const ownerOf=id=>schoolModuleSource[id]||worker;
const page=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
const certification=JSON.parse(readFileSync(new URL('./certified-schools.json',import.meta.url),'utf8'));

function contains(source,pattern,message){
  assert.match(source,pattern,message);
}
function count(source,text){
  return source.split(text).length-1;
}

// Exact recap identity: opponent, sport and event date must all participate.
contains(worker,/function recapMatchesEvent\(/,'Exact recap matcher must exist');
contains(worker,/football-texas-tech-tops-acu-in-season-opener-33-10/,'Texas Tech–ACU must retain its verified official recap');
contains(worker,/womens-volleyball-tech-bounces-back-against-wolfpack/,'Texas Tech volleyball finals must retain verified official recaps');
// Florida–Florida State (Aug 23) now takes Florida's own story from the
// converted schedule (tests/florida-module.mjs), not Florida State's.
contains(worker,/eventDay>=today/,'Past-dated events must never remain in the upcoming schedule');
contains(worker,/storyPageContentBody/,'Next-generation official recap bodies must be supported');
contains(worker,/!text\.includes\(opponent\)&&!fuzzyOpponent/,'Opponent mismatch must reject a recap');
contains(worker,/sportName.*return false/,'Sport mismatch must reject a recap');
contains(worker,/urlDate.*published.*dateText/s,'Event date must be verified');
contains(worker,/adjacentPublication/,'Official recaps published the next day must still match the event');
contains(worker,/const direct=target\.recap_url\|\|recapIndex\.map/,'Exact schedule-card recaps must be tried first');

// The same generator must serve all sports, with meaningful sport-specific priorities.
contains(worker,/function highlightPriorities\(sport\)/,'Global sport-aware highlight rules must exist');
contains(worker,/COMBINED_TEAM_SPORTS=new Set\(\['Basketball','Swimming & Diving'\]\)/,'Split men’s and women’s winter feeds must be aggregated');
contains(worker,/function schoolCombinedSports\(school\)/,'School modules must be able to opt into split men’s and women’s feeds');
contains(kstateModule,/combinedSports:new Set\(\['Basketball','Golf'\]\)/,'K-State must combine both basketball and golf teams');
contains(worker,/team_label,title:`\$\{team_label\} · \$\{event.title\}`/,'Combined winter events must be clearly labeled by team');
contains(worker,/e\.team_label\|\|''/,'Men’s and women’s events must never overwrite one another');
for(const sport of ['football','volleyball','soccer','cross country','basketball','baseball','softball','track','swimming','wrestling','tennis','golf','rowing']){
  assert.ok(worker.includes(`includes('${sport}')`),`Missing highlight priorities for ${sport}`);
}
contains(worker,/Never write bare statements|Reject vague lines/,'Generic one-line highlights must be rejected');
contains(worker,/cleanItems\.length>=3/,'At least three complete highlights are required');

// Feed speed: recaps are lazy and known schools use only explicit official schedules.
contains(worker,/Array\.isArray\(known\)\?known:\[known\]/,'Known sport feeds must use explicit official schedule URLs');
contains(worker,/if\(events\.length&&aiTargetId\)/,'Recap enrichment must remain lazy');
contains(worker,/pathname\.replace\(\/\\\/schedule/,'Unlinked recaps must fall back to the official sport-news archive');
contains(worker,/datePath\?\.test\(link\)/,'News fallback must only inspect articles from the event date');
contains(worker,/const tryCandidates=async urls/,'All recap candidates must use the same exact-match verification');
contains(worker,/const embeddedNews=/,'Escaped WMT news-archive URLs must be discovered');
contains(worker,/const embeddedRelativeNews=/,'Escaped relative Sidearm news-archive URLs must be discovered');
contains(worker,/word\.startsWith\(token\.slice\(0,7\)\)/,'Official recap matching must tolerate adjectival opponent-name variants');
contains(worker,/const payloadRe=\/"content","/,'Embedded WMT article paragraphs must be extracted');
contains(worker,/payloadText\.length>=80/,'Embedded recap text must be substantial before use');
contains(worker,/Highlights are event-specific[\s\S]*no-store, no-cache, must-revalidate/,'Expanded highlights must be revalidated instead of served stale');
// ESPN's edge refuses user agents carrying a web address; scoreboard requests
// send the product name only, and school-site downloads keep the full identity.
contains(worker,/const SCOREBOARD_USER_AGENT=`Mozilla\/5\.0 \(compatible; SAS-Sports\/\$\{VERSION\}\)`;/,'Scoreboard requests must identify as SAS-Sports without a link');
contains(worker,/'User-Agent':SCOREBOARD_USER_AGENT,'Accept':'application\/json'/,'ESPN scoreboards must use the scoreboard user agent');
contains(worker,/'User-Agent':`Mozilla\/5\.0 \(compatible; SAS-Sports\/\$\{VERSION\}; \+\$\{BOT_INFO_URL\}\)`/,'School-site downloads keep the full identity with the info link');
contains(worker,/import sponsoredSports from '.\/sponsored-sports\.json'/,'Worker must use the authoritative sponsored-sports manifest');
contains(baylorModule,/'baylor\|Soccer':'https:\/\/baylorbears\.com\/sports\/womens-soccer\/schedule'/,'Baylor Soccer must use the populated women’s schedule route');
assert.equal(count(worker,'const unsupported=sponsoredSportError(school,sport);if(unsupported)return unsupported;'),5,'Feed, athlete, highlight, news and pros endpoints must all reject unsupported school-sport requests');
contains(worker,/eventType\(sport\)==='GAME'&&effective==='Final'&&!hasScore&&!hasOutcome/,'Games without a score or official outcome must not be classified as finals');
contains(worker,/eventDay>today[\s\S]*effective='Upcoming';schoolScore=null;oppScore=null;resultLabel=null/,'Future games must discard leaked scores and remain upcoming');

// The initial three-school rollout must keep explicit official sources for every
// home-screen sport. A missing route must fail the build before deployment.
const rolloutSchools=Object.fromEntries(certification.schools.map(school=>[school.id,school]));
assert.deepEqual(Object.keys(rolloutSchools).slice(0,9),['kstate','kansas','florida','arizona','arizona-state','oklahoma-state','texas-tech','baylor','byu'],'The required nine-school certification baseline changed unexpectedly');
for(const [school,definition] of Object.entries(rolloutSchools)){
  for(const sport of definition.critical_sports){
    assert.ok(
      definition.official_hosts.some(domain=>[`'${school}|${sport}':'https://${domain}/`,`'${school}|${sport}':'https://www.${domain}/`,`'${school}|${sport}':['https://${domain}/`,`'${school}|${sport}':['https://www.${domain}/`].some(route=>(schoolModuleSource[school]||worker).includes(route))),
      `Missing official ${school} ${sport} source`
    );
  }
}

// Current-season results only.
contains(worker,/filterActiveSeason/,'Active-season filter must exist');
contains(worker,/activeFallSeasonYear/,'Fall results must be constrained to the current season');
contains(worker,/ACADEMIC_YEAR_SPORTS/,'Winter and spring results must be constrained to the current academic year');
contains(worker,/eventYear===startYear&&month>=7/,'Academic-year filtering must exclude the previous spring during fall');
contains(worker,/eventYear===startYear\+1&&month<=6/,'Academic-year filtering must retain the following spring');
contains(worker,/function parseSidearmGameCards\(/,'Next-generation Sidearm game cards must be supported');
contains(worker,/function scheduleYearForDate\(/,'Academic schedule year ranges must be parsed');
contains(worker,/month>=7\?start:end/,'Fall cards must use the first schedule year and spring cards the second');
contains(worker,/Win\|Loss\|Tie\|Draw/,'Expanded SIDEARM result words must be accepted between the outcome marker and score');
contains(worker,/function parseWmtScheduleCards\(/,'WMT schedule cards must be supported');
contains(worker,/schedule-event-date__box/,'Current WMT Nuxt date cards must be supported');
contains(worker,/schedule-event-date__month/,'Split-month WMT date cards must be supported');
contains(worker,/schedule-event-date__day/,'Split-day WMT date cards must be supported');
contains(worker,/if\(!dateParts\.length\)/,'Split WMT dates must be used when the legacy date box is absent');
contains(worker,/const splitTimes=/,'Two-time-tag WMT date cards must be supported');
contains(worker,/dateParts\[0\]\.replace\(\/\^\(\?:Mon\|Tue\|Wed\|Thu\|Fri\|Sat\|Sun\)/,'WMT weekday-prefixed dates must be normalized before status classification');
contains(worker,/schedule-default-event__name/,'Default-event WMT opponent names must be supported');
contains(worker,/matchText\(name\)!==matchText\(school\.name\)/,'The selected school must not be mistaken for its opponent');
contains(worker,/schedule-event-item__opponent-name/,'Current WMT Nuxt opponent names must be supported');
contains(worker,/schedule-event-item-result__label/,'Current WMT Nuxt result labels must be supported');
contains(worker,/\\b\(\[WLTD\]\)\\b\\s\*,\?\\s\*\(\?:Win\|Loss/,'"L, Loss 26-23" (comma before the result word) must be read as a score');
contains(worker,/if\(outcome==='W'\)\[score\[2\],score\[3\]\]=\[hi,lo\];else if\(outcome==='L'\)\[score\[2\],score\[3\]\]=\[lo,hi\]/,'Winner-first WMT scores must be assigned to the right team by the W or L');
contains(worker,/seasonLoop:for\(const rosterUrl of rosterUrls\(school,sport\)\)/,'An empty new-season roster must fall back to last season (owner, 2026-12-16)');
contains(page,/Schedule and roster readiness are independent contracts/,'Athlete loading must remain independent of schedule-parser success');
contains(worker,/schedule-event-item--completed/,'WMT completed events must be recognized as results');
contains(worker,/No Team Scores\\b\|\\d\+\(\?:st\|nd\|rd\|th\)/,'WMT meet completion must require a published placement or result');
contains(worker,/\.test\(rawResult\|\|''\)/,'WMT time labels must not be treated as completed results');
contains(worker,/scheduledDay<now\)completed=true/,'Past WMT meets without placement text must still appear in Results');
contains(worker,/meaningfulResult\?rawResult:'Completed'/,'WMT time labels must never become final result text');
contains(worker,/hasScore=schoolScore!=null&&oppScore!=null/,'Any event carrying both team scores must be classified as final');
contains(worker,/hasOutcome=.*Win\|Loss\|Tie\|Draw/s,'A published W/L/T/D outcome must override an incorrect upcoming marker');
contains(worker,/effective=hasScore\|\|hasOutcome\?'Final':status/,'Completed result evidence must override publisher CSS status');
contains(worker,/key\.searchParams\.set\('feed_cache',VERSION\)/,'Feed cache must be versioned so corrected event status replaces stale cards');
contains(worker,/if\(cardRecap\)event\.recap_url=cardRecap/,'WMT schedule-card recap identity must be preserved');
contains(worker,/const recapIndex=target\.recap_url\?\{map:new Map\(\),candidates:\[\]\}/,'Direct schedule-card recaps must bypass expensive full-page rescans');
contains(worker,/\(\?:\(\?!<\\\/a>\)\[\\s\\S\]\)\*\?\\bRecap/,'Recap anchors must not cross a closing anchor boundary');
contains(worker,/delete target\.recap_url/,'Unverified recap URLs must be removed before rendering');
contains(worker,/opponentSchoolFor\(target,school\)/,'Official opponent recaps must be checked when the selected school omits its recap');
contains(worker,/directOpponent=index\.map\.get\(eventMergeKey\(mirror\)\)/,'Opponent recap lookup must mirror the exact teams and event date');
const recapAnchor=/<a\b[^>]*href=["']([^"']+)["'][^>]*>((?:(?!<\/a>)[\s\S])*?\bRecap\b(?:(?!<\/a>)[\s\S])*?)<\/a>/i;
const venueThenRecap='<a href="https://maps.google.com/venue">Venue</a><a href="/news/2026/09/03/game-recap"><span>Recap</span></a>';
assert.equal(venueThenRecap.match(recapAnchor)?.[1],'/news/2026/09/03/game-recap','Venue links must never be mislabeled as recaps');
contains(worker,/const scoreText=rawResult\|\|visibleText\(block\)/,'WMT scores split outside the result label must use the full event card');
contains(worker,/visibleText\(block\)\.match\(\/\\b\(\[WLTD\]\)/,'WMT final-score fallback must recover numeric scores from the full card');
contains(worker,/const opponent=opponentLink\|\|meetName/,'Sidearm meet names must be used when no opponent link exists');
contains(worker,/s-game-card-standard__header-game-post-score/,'SIDEARM compact meet finishes must be read from the post-score field');
contains(worker,/eventType\(sport\)===['"]MEET['"]&&result/,'Sidearm meet placement text must mark a completed meet final');
contains(worker,/No Team Scores/,'Next-generation SIDEARM meet placements must be captured as finals');
contains(worker,/function meetTeamResultRows\(/,'Meet team results must be normalized across publisher formats');
assert.ok(worker.includes(String.raw`text.matchAll(/\b(M|W)\s*:\s*`),'Compact M: 3rd | W: 5th team placements must be recognized globally');
assert.ok(worker.includes(String.raw`text.matchAll(/\b(M|W)\s*[-–—]\s*`),'Compact M-3rd/W-NTS team placements must be recognized globally');
assert.ok(worker.includes("Men(?:'s)?|Women(?:'s)?"),'Men and women team placements must be recognized from official result labels');
assert.ok(worker.includes('${school} team'),'Normalized meet placements must render as highlighted team-result rows');
contains(worker,/function parseTfrrsCrossCountryResults\(/,'Official TFRRS cross-country tables must be parsed');
contains(worker,/function parseCrossCountryPdfResults\(/,'Official cross-country PDF results must use the shared full-results parser');
contains(worker,/Extract the complete \$\{e\.school\} cross-country results/,'Official recap text must produce K-State-style detailed cross-country rows');
contains(worker,/target\.results=aiResult\.results/,'Verified recap result rows must replace summary-only meet rows');
contains(worker,/function recapAthleteResult\(/,'Recap places and times must be rebuilt from the named athlete statement');
contains(worker,/function parseCrossCountryRecapRows\(/,'Exact recap prose must be converted to K-State-style result rows');
contains(worker,/if\(!recapRows\.length&&aiResult\.results\?\.length\)/,'Deterministic recap rows must take priority over generated rows');
assert.ok(worker.indexOf('const article=(raw.match(/<article')<worker.indexOf('const payloadParts=[]'),'Exact recap article markup must be preferred over multi-story embedded payloads');
contains(worker,/seenParticipants\.has\(key\)/,'One recap must never emit conflicting rows for the same athlete');
assert.ok(worker.includes("event?.start_time||event?.display_time"),'PDF result matching must support publisher events without ISO timestamps');
contains(worker,/function fetchOfficialPdfText\(/,'Official document landing pages must resolve their PDF asset');
contains(worker,/\}else\{[\s\S]*const text=await fetchOfficialPdfText\(url\.href\)/,'Official document landing URLs must be parsed even when the requested URL does not end in .pdf');
contains(worker,/extractText\(bytes,\{mergePages:true\}\)/,'Official PDF result text must be extracted in the Worker');
contains(worker,/event\.result_url=absoluteUrl\(resultLink\[1\],sourceUrl\)/,'Official meet-result links must remain attached to their event');
contains(worker,/await attachOfficialMeetResults\(target\)/,'Expanded meet cards must load official full results');
contains(worker,/sport===['"]Cross Country['"].*Promise\.all.*attachOfficialMeetResults/s,'Cross-country result links must be enriched before the grouped feed is cached');
contains(worker,/meet_results_verified=true/,'Full meet results must be marked as verified');
contains(worker,/function discoverOfficialMeetResultUrl\(/,'Meet-result discovery must work independently of school');
contains(worker,/target\.result_url=target\.result_url\|\|discoverOfficialMeetResultUrl\(recapHtml,recapUrl\)/,'Recap-only official result links must feed the shared parser');
contains(worker,/if\(raw==null\)return['"]{2}/,'Missing HTML fragments must never become the literal word undefined');
contains(worker,/function parseSchemaEvents\(/,'Schema.org schedule events must be supported');
contains(worker,/function parseSidearmGameCenterCards\(/,'Next-generation SIDEARM game-center schedules must be supported');
contains(worker,/Legacy\/standard SIDEARM pages already have a cheaper exact parser/,'Next-generation card scanning must not duplicate standard SIDEARM work');
contains(worker,/Game-center cards display the opponent score before/,'Game-center score order must be normalized to the selected school');
contains(oklahomaStateModule,/'oklahoma-state\|Cross Country':\['https:\/\/okstate\.com\/sports\/mxct\/schedule',/,'Oklahoma State cross country must use its official MXCT schedule first');
contains(arizonaModule,/'arizona\|Swimming & Diving':\['https:\/\/arizonawildcats\.com\/sports\/mens-swimming-and-diving\/schedule','https:\/\/arizonawildcats\.com\/sports\/womens-swimming-and-diving\/schedule'\]/,'Arizona swimming must load both current official schedules');
contains(oklahomaStateModule,/'oklahoma-state\|Track & Field':'https:\/\/okstate\.com\/sports\/mxct\/schedule'/,'Oklahoma State track must use its official MXCT schedule');
contains(ucfModule,/'ucf\|Volleyball':'https:\/\/ucfknights\.com\/sports\/volleyball\/schedule'/,'UCF Volleyball must use its current official schedule route');
contains(coloradoModule,/'colorado\|Soccer':'https:\/\/cubuffs\.com\/sports\/womens-soccer\/schedule'/,'Colorado Soccer must use its populated women’s schedule');
contains(coloradoModule,/'colorado\|Volleyball':'https:\/\/cubuffs\.com\/sports\/womens-volleyball\/schedule'/,'Colorado Volleyball must use its populated women’s schedule');
contains(ownerOf('houston'),/'houston\|Soccer':'https:\/\/uhcougars\.com\/sports\/womens-soccer\/schedule'/,'Houston Soccer must use its official women’s schedule');
contains(ownerOf('houston'),/'houston\|Volleyball':'https:\/\/uhcougars\.com\/sports\/womens-volleyball\/schedule'/,'Houston Volleyball must use its official women’s schedule');
contains(ownerOf('iowa-state'),/'iowa-state\|Soccer':'https:\/\/cyclones\.com\/sports\/womens-soccer\/schedule'/,'Iowa State Soccer must use its populated women’s schedule');
contains(ownerOf('iowa-state'),/'iowa-state\|Volleyball':'https:\/\/cyclones\.com\/sports\/womens-volleyball\/schedule'/,'Iowa State Volleyball must use its populated women’s schedule');
contains(ownerOf('iowa-state'),/'iowa-state\|Swimming & Diving':'https:\/\/cyclones\.com\/sports\/womens-swimming-and-diving\/roster'/,'Iowa State swimming must use its current official roster');
contains(ownerOf('iowa-state'),/'iowa-state\|Tennis':'https:\/\/cyclones\.com\/sports\/womens-tennis\/roster'/,'Iowa State tennis must use its current official roster');
contains(ownerOf('tcu'),/'tcu\|Cross Country':'https:\/\/gofrogs\.com\/sports\/cross-country\/schedule'/,'TCU Cross Country must use its official schedule');
contains(ownerOf('tcu'),/'tcu\|Soccer':'https:\/\/gofrogs\.com\/sports\/womens-soccer\/schedule'/,'TCU Soccer must use its official women’s schedule');
contains(ownerOf('tcu'),/'tcu\|Volleyball':'https:\/\/gofrogs\.com\/sports\/womens-volleyball\/schedule'/,'TCU Volleyball must use its official women’s schedule');
contains(ownerOf('tcu'),/'tcu\|Football':'https:\/\/gofrogs\.com\/sports\/football\/schedule'/,'TCU Football must use its official schedule');
contains(utahModule,/'utah\|Cross Country':'https:\/\/utahutes\.com\/sports\/cross-country\/schedule'/,'Utah Cross Country must use its official schedule');
contains(utahModule,/'utah\|Soccer':'https:\/\/utahutes\.com\/sports\/womens-soccer\/schedule'/,'Utah Soccer must use its official schedule');
contains(ownerOf('west-virginia'),/'west-virginia\|Cross Country':'https:\/\/wvusports\.com\/sports\/womens-cross-country\/schedule'/,'West Virginia Cross Country must use its populated women’s schedule');
contains(ownerOf('west-virginia'),/'west-virginia\|Football':'https:\/\/wvusports\.com\/sports\/football\/schedule'/,'West Virginia Football must use its official schedule');
contains(worker,/const sourceAdapters=\[/,'Publisher adapter registry must exist');
contains(worker,/for\(const adapter of sourceAdapters\)eventLists\.push/,'Every matching source adapter must run instead of stopping on partial results');
contains(worker,/mergeEvents\(eventLists\)/,'Multi-platform parser output must be normalized and merged');
contains(worker,/e\.recap_result_count\?100:0/,'Exact recap results must outrank larger cumulative-PDF row sets');
contains(worker,/event\.recap_result_count>0&&event\.results\?\.length/,'Exact recap rows must not be overwritten by cumulative PDF enrichment');
contains(worker,/femaleProfiles>maleProfiles/,'Cross-country recap division must use official athlete profile gender evidence');
contains(worker,/const identityMatches=/,'Cross-country recap rows must prefer the nearest official athlete identity');
contains(worker,/wholeWordLastIndex\(lowerNameArea,last\)/,'Cross-country recap rows must resolve surname-only result references');
contains(worker,/const metadataNames=/,'Cross-country surname resolution must include official athlete metadata');
contains(worker,/wholeWordLastIndex/,'Cross-country surname matching must not match inside unrelated words');
contains(worker,/const athleteDivision=genderMap/,'Mixed cross-country recaps must group each athlete by official gender metadata');
contains(worker,/PL NAME\|Cowboy Preview/,'Cross-country recap parsing must reject table headers and meet titles as athletes');
contains(worker,/function parseCrossCountryFlatPdfResults/,'Event-result PDFs must be parsed as race tables');
contains(worker,/flat\.length>=2\?flat:parseCrossCountryPdfResults/,'Race-table PDF results must take priority over cumulative athlete blocks');
contains(worker,/function compactScheduleHtml\(/,'Large official schedule pages must have an isolated event-section compactor');
contains(worker,/const COMPACTED_HOSTS=new Set\(\);/,'No site is compacted: Colorado and Houston pages are read whole by their modules (the page data sits after the cards)');
contains(worker,/parseable=compactScheduleHtml\(html,finalUrl\)/,'Live parsing must use the bounded official schedule section');
contains(page,/no cached results are being shown as current/i,'UI must not substitute packaged results');
contains(worker,/FEED_FRESH_MS=25\*1000/,'Shared live-feed cache must refresh within the 30-second polling window');
contains(worker,/stale-refreshing/,'Stale verified feeds must remain visible while refreshing');
contains(worker,/stale-fallback/,'A temporary official-source failure must fall back to a verified feed');
contains(worker,/for\(const url of urls\)/,'Official fallback URLs must be tried sequentially');
contains(worker,/successful\.push\(item\);if\(!combined\)break/,'Single-team sports must stop after the first usable official schedule');
contains(worker,/if\(scheduleYearPage\.raw!==raw\)\{\s*const text=visibleText\(raw\)/,'The season heading must be read once per page, not once per card (large pages exceeded the Worker CPU limit, error 1102)');
contains(page,/refresh\.addEventListener\('click',\(\)=>loadFeed\(true\)\)/,'Manual refresh must explicitly bypass the fresh feed cache');
contains(page,/school\.addEventListener\('change'/,'School navigation must use the resilient feed cache');

// Featured athletes: verified Instagram links load after results and never delay scores.
contains(worker,/function verifiedInstagram\(raw\)/,'Athlete Instagram links must be verified');
contains(worker,/async function instagramProfileImage\(instagramUrl\)/,'Verified Instagram profile portraits must be available as an official-photo fallback');
contains(worker,/setTimeout\(\(\)=>controller\.abort\(\),2500\)/,'Instagram portrait fallback must not delay athlete switching indefinitely');
contains(worker,/if\(!athlete\.image_url\)athlete\.image_url=await instagramProfileImage\(athlete\.instagram_url\)/,'Instagram portraits may only replace missing official photos');
contains(worker,/return selected/,'Athletes without publisher portraits must remain eligible through the Instagram fallback');
contains(worker,/const officialProfiles=profiles/,'Official roster profiles must fill athlete cards when personal social links are unavailable');
contains(page,/social\?'Instagram':'Official profile'/,'Athlete cards must label official-profile fallbacks clearly');
contains(worker,/personInstagram/,'Identity-bound Schema.org Person social links must be supported');
contains(worker,/value\['@type'\].*person/i,'Only official Person identity records may supply embedded athlete Instagram links');
contains(worker,/ttumensgolf/,'Texas Tech golf team Instagram must never be used as an athlete account');
for(const verified of ['Chelsea Peterson','Mia Goettsche','Brynnli Tolbert'])contains(byuModule,new RegExp(`'byu\\|Soccer\\|${verified}'`),`Missing officially verified BYU Soccer Instagram for ${verified}`);
for(const verified of ['Petja Drame','Valeriia Krokhotina','Iva Sepa'])contains(ownerOf('houston'),new RegExp(`'houston\\|Tennis\\|${verified}'`),`Missing officially verified Houston Tennis Instagram for ${verified}`);
contains(worker,/texastechwgolf/,'Texas Tech women’s golf Instagram must never be used as an athlete account');
contains(worker,/BLOCKED_INSTAGRAM_HANDLES/,'Known school and team Instagram accounts must be rejected');
contains(worker,/sundevilathletics/,'Arizona State’s institutional Instagram must never be used as an athlete account');
contains(worker,/texastech_fb/,'Texas Tech’s institutional Instagram must never be used as an athlete account');
contains(worker,/replace\(\/\^@\/,''\)/,'Instagram handles must remove a publisher-provided leading @');
contains(worker,/const socialOwners=new Map\(\)/,'Duplicate Instagram destinations must be detected across athletes');
contains(worker,/for\(const athlete of owners\)athlete\.instagram_url=null/,'Shared team Instagram destinations must be rejected');
contains(worker,/VERIFIED_TEAM_TAG_INSTAGRAM/,'Official team-tag Instagram verification must be supported');
contains(worker,/verifiedInstagram\(html\)\|\|overrideFor\(profile\)/,'Team-tag verification must safely follow direct roster-page verification');
contains(worker,/function rosterProfiles\(raw,base\)/,'Roster profile parser must exist');
contains(worker,/KNOWN_ROSTER_URLS/,'School-specific roster routes must be supported');
contains(oklahomaStateModule,/'oklahoma-state\|Cross Country':'https:\/\/okstate\.com\/sports\/mxct\/roster'/,'Oklahoma State cross country must use its MXCT roster');
contains(worker,/jersey\\s\+number/,'Jersey-number labels must be rejected in favor of athlete names');
contains(worker,/roster\\\/\[\^"'\?#\]\+/,'Complete next-generation roster URLs must be captured before validation');
contains(worker,/\\\/\(\?:staff\|coaches\)\\\//,'Seasonal staff and coach profiles must be excluded from featured athletes');
contains(worker,/Capture the complete roster href first/,'Roster links must not be truncated before staff validation');
contains(worker,/roster\\\/\(\?:player/,'Only complete player-profile URLs may enter the featured athlete carousel');
contains(worker,/const selected=\[[\s\S]*\]\.slice\(0,3\)/,'Featured athletes must be limited to three');
contains(worker,/found\.filter\(a=>a\.instagram_url\)/,'Unverified social accounts must not enter the featured rotation');
contains(worker,/if\(tagged\.length>=3\)/,'Three identity-verified roster cards use the fast path; fewer send the search on to the profiles (user, October 7: three Instagram athletes per sport)');
assert.doesNotMatch(worker,/if\(tagged\.length>=2\)/,'Two verified roster cards must not end the search for a third');
contains(worker,/const found=tagged\.map/,'Roster-card identities count toward the three without refetching');
contains(worker,/[sS]ourceFetch\(athlete\.profile_url/,'Fast-path athletes must still load official profile portraits');
contains(worker,/Math\.min\(unread\.length,ATHLETE_PROFILE_BUDGET\)/,'Every team must receive a deterministic bounded verification scan');
contains(worker,/found\.filter\(a=>a\.instagram_url\)\.length<3/,'Roster scanning must continue until three verified athletes are found');
contains(worker,/Number\(Boolean\(overrideFor\(b\)\)\)-Number\(Boolean\(overrideFor\(a\)\)\)/,'Verified team-tag identities must be inspected first');
for(const verified of ['Emmah Jemutai','Mia Murray','Sophie Dawe','Oussama Allaoui','Keeghan Edwards','Claire Stegall']){
  assert.ok((worker+kansasModule+floridaModule).includes(`|${verified}'`),`Missing verified Instagram identity for ${verified}`);
}
for(const verified of ['Mallory Renfro','Maralgoo Chogsomjav','Varvara Bernovich']){
  assert.ok(kstateModule.includes(`'kstate|Tennis|${verified}'`),`Missing verified K-State Tennis Instagram for ${verified}`);
}
for(const verified of ['Lyla Louderbaugh','Ebba Nordstedt','Anna Wallin']){
  assert.ok(kansasModule.includes(`'kansas|Golf|${verified}'`),`Missing verified Kansas Golf Instagram for ${verified}`);
}
for(const verified of ['Denis Kipngetich','Brian Musau']){
  assert.ok(oklahomaStateModule.includes(`'oklahoma-state|Cross Country|${verified}'`),`Missing verified Oklahoma State Cross Country Instagram for ${verified}`);
}
contains(worker,/'Rowing':\['womens-rowing','rowing'\]/,'Women’s rowing must try the official sport slug before the legacy fallback');
contains(worker,/'Golf':\['womens-golf','mens-golf','golf'\]/,'Generic golf must inspect the women’s roster containing the verified Kansas athletes first');
contains(kstateModule,/'kstate\|Rowing':'https:\/\/www\.kstatesports\.com\/sports\/womens-rowing\/schedule'/,'K-State Rowing must use its official schedule');
contains(kansasModule,/'kansas\|Rowing':'https:\/\/kuathletics\.com\/sports\/womens-rowing\/schedule'/,'Kansas Rowing must use its official schedule');
contains(worker,/logo\|placeholder\|default/,'Generic logos and placeholder images must be rejected');
contains(worker,/\.\.\.ranked\.filter\(a=>a\.image_url\),\.\.\.ranked\.filter\(a=>!a\.image_url\)/,'Official portraits must remain preferred before Instagram fallback');
contains(worker,/srcset\|data-srcset/,'Lazy-loaded roster card portraits must be parsed');
contains(worker,/athleteImage\(m\[2\],base,name,true\)/,'Roster cards must provide the primary portrait source');
contains(worker,/if\(!previous&&image_url\)byUrl\.set\(url,\{name:'',url,image_url\}\)/,'Image-only roster anchors must survive until joined to the athlete name anchor');
contains(worker,/athleteImage\(m\[2\],base,name,true\)/,'Only the athlete’s own roster-card container may be trusted without filename identity');
contains(worker,/if\(!trustedContainer&&!identityMatch\(src,alt\)\)continue/,'Unrelated profile-page images must be rejected globally');
contains(worker,/c-rosterbio__player__image/,'SIDEARM athlete biography portraits must be selected ahead of thumbnail rails');
contains(worker,/function officialProfileImage\(/,'Official athlete profile metadata portraits must be supported');
contains(worker,/imageHost===profileHost/,'Profile metadata portraits must remain on the official athletics host');
contains(worker,/add\(src,30\)/,'Designated biography portraits must receive the highest image priority');
contains(worker,/application\\\/ld\\\+json/,'Structured athlete identity records must be inspected for portraits');
contains(worker,/@type.*person.*matchText\(value\.name\)===wantedName/s,'Structured portraits must match the exact athlete name');
contains(worker,/add\(schemaImage,50\)/,'Name-bound structured portraits must outrank visual-page fallbacks');
contains(worker,/imageOwners=new Map/,'Duplicate portraits must be detected across athletes');
contains(worker,/athlete\.image_url=null/,'Duplicate portraits must fall back to safe initials');
contains(worker,/Boolean\(b\.image_url\)/,'Roster profiles with portraits must be prioritized');
contains(worker,/\|\|profile\.image_url/,'Profile-page image lookup must fall back to the roster portrait');
contains(worker,/function rosterPayloadImages\(/,'Embedded WMT roster portrait data must be parsed');
contains(worker,/roster-card\(\?:-item\)\?/,'WMT roster cards must bind athlete identity and Instagram links');
contains(worker,/roster-card\(\?:-item\)\?/,'WMT roster parsers must support both roster-card layout generations');
contains(worker,/matches\.at\(-1\)/,'Malformed repeated WMT Instagram prefixes must recover the athlete handle');
contains(worker,/const wmtRows=/,'WMT roster table rows must bind athlete identity and Instagram links');
contains(worker,/const wmtListItems=/,'WMT football roster list rows must bind athlete identity and Instagram links');
contains(worker,/roster-list-item\(\?=\\s\|\["'\]\)/,'WMT list parsing must target complete athlete rows');
contains(worker,/if\(!url\|\|\/\(\?:staff\|coaches\)\\\//,'WMT list roster staff guard must remain valid JavaScript');
contains(worker,/\(\?:"\[\^"\]\*",\)\?/,'WMT portrait payloads may include an official description between filename and URL');
contains(worker,/pitchfork\|powercat/,'Embedded school marks must be rejected before athlete-photo selection');
contains(worker,/for\(const athlete of found\)if\(athlete\.image_url&&\/\(\?:logo/,'Every publisher portrait source must pass a final generic-image guard');
contains(worker,/replace\(\/\\\\u002F\/gi,'\/'\)/,'Escaped WMT portrait URLs must be decoded');
contains(worker,/payloadImages\.get\(slug\(name\)\)/,'Embedded portraits must be matched to athlete names');
contains(worker,/imgAlt=decodeHtml/,'Image-only roster cards must recover the athlete name from official alt text');
contains(worker,/headshot\|photo/,'Publisher image-label suffixes must not become part of athlete names');
contains(worker,/payloadImages\.get\(slug\(imgTitle\.replace/,'WMT portrait assets must join to roster cards through their official file titles');
contains(worker,/if\(!\/\^https\?:\/i\.test\(url\)\)return/,'Transparent data-URI placeholders must be rejected');
contains(worker,/complete\?21600:300/,'Complete athlete discovery must be cached longer than incomplete portrait sets');
contains(worker,/if\(athletes\.length\)await cache\.put/,'Empty athlete failures must never be cached');
contains(page,/function loadFeaturedAthletes\(/,'Home screen athlete loading must exist');
contains(page,/sas-athletes:v3:\$\{schoolId\}:\$\{g\.sport\}/,'Verified athletes must be cached per school and sport with a versioned key for instant, safe switching');
contains(page,/const AUTO_SEASON_WINDOWS=/,'Automatic season windows must drive the All sports view');
contains(page,/function automaticSports\(date=new Date\(\)\)/,'Active sports must be derived from the current date');
// Home screen (user, Oct 28): live games of the selected and favorite teams,
// favorites in order, smaller sports first; then today; then coming up.
contains(page,/if\(!chosen\)\{[^\n]*await loadHome\(/,'With no sport chosen the home screen must load the teams\' live and today games');
contains(page,/function homeTeams\(\)\{return homeView\?favoriteSchoolIds\(\)\.filter\(id=>!levelHome\|\|\(catalogEntry\(id\)\?\.level\|\|'college'\)===levelHome\):\[school\.value\]/,'Home must read the favorites in order (a level page, that level\'s favorites); a team page with no sport, that team');
contains(page,/let homeView=!new URLSearchParams\(location\.search\)\.get\('school'\)/,'The app must open on Home unless a link names a team');
assert.ok(!/searchParams\.set\('school'/.test(page),'Browsing a team must not write ?school= into the address: Home is the landing page');
contains(page,/data-home aria-pressed/,'Home must be a level button before Middle School');
contains(page,/\.home-view \.finder,\.home-view #favorite/,'Home must hide the level, team and sport menus');
contains(page,/const sports=sponsored\?active\.filter\(sp=>sponsored\.includes\(sp\)\)/,'The home screen must read only in-season sports the team sponsors, smaller sports first');
contains(page,/homeSection\(mine,live,'live'\)\+weekHtml\+\(spot\?'':nextUpBox\(todays,coming\)\)\+homeSection\('Today',todayFinals\)\+homeSection\('Recent results',recent\)\+homeSection\('Coming up',coming,'upcoming'\)\+homeSection\('News',news\)\+everywhereHtml\+noFavorites/,'Home must lead with the favorites (user, November 2): Live now, the week ahead with today folded in (user, November 20: "move it higher"), the countdown, the finals of today, Recent results, Coming up and News, then every other live game and the week ahead everywhere');
contains(page,/bucket==='results'&&!isToday\(x\)&&day\(x\)<\(today\.get[^\n]*day\(x\)>=since\(x\.school_id\)/,'Recent results must hold the finals of the last days before today only');
contains(page,/class="home-row home-result" data-event-id/,'Each recent result must be one row that opens the game');
contains(page,/apiFetch\(`\/live\/news\?school=/,'Home must read its news from /live/news');
contains(worker,/if\(url\.pathname==='\/live\/news'\)\{[\s\S]{0,900}feedCacheKey\(url,school,sport\)[\s\S]{0,200}lastGoodFeedKey/,'/live/news must read only the feed copy already built, never rebuild a feed');
contains(page,/inBatches\(reread,4,/,'Home feeds the single request left must load four at a time');
// Home's live boxes (user, Oct 29): small, three across, sports A to Z, team colors.
contains(page,/const live=\[\.\.\.ownLive,\.\.\.fromBoards\]\.sort\(\(a,b\)=>bySport\(a,b\)\|\|byTeam\(a,b\)\)/,'My Teams live games must read sports A to Z');
contains(page,/\.sort\(\(a,b\)=>bySport\(a,b\)\|\|levelRank/,'Everywhere live games must read sports A to Z');
contains(page,/\.home-grid\{display:grid;grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/,'Home live boxes must sit three across');
contains(page,/kind==='live'&&homeView\?liveTeamVars\(x\)/,'Each live box on Home must wear its team\'s colors');
contains(page,/--opp:\$\{opp\.main\}/,'The opponent\'s side must wear the opponent\'s colors');
contains(page,/bucket==='upcoming'&&!isToday\(x\)&&day\(x\)>\(today\.get\(x\.school_id\)\|\|schoolToday\(x\.school_id\)\)/,'Coming up must never list a day already past, a featured meet\'s school included (Nov 1: the KAS state meet of Oct 31 under Coming up)');
contains(page,/if\(title==='Coming up'\)return[^\n]*comingRows\(items\)/,'Coming up must read as day headings with one slim row per game');
contains(page,/class="home-row" data-event-id/,'Each coming game must be one row: time, sport, matchup');
// Live now · Everywhere (PR 2): one shared endpoint, never per-school ESPN reads.
contains(worker,/if\(url\.pathname==='\/live\/now'\)\{[\s\S]{0,300}max-age=60/,'/live/now must be cached a minute for every visitor');
contains(worker,/const url=`\$\{ESPN_SITE\}\$\{board\.path\}\/scoreboard\?\$\{scoreboardQuery\(board\)\}`/,'/live/now must read each ESPN board once, for every school');
contains(page,/apiFetch\('\/live\/now',1,/,'Home must read the shared live board');
contains(page,/'Live now · Everywhere'/,'Home must show every live game below the viewer\'s own');
contains(page,/if\(homeView\)return applyTheme\('home',NEUTRAL_THEME\)/,'Home must use neutral colors, not a team\'s');
contains(page,/if\(homeView\)for\(const p of featuredPairs\)if\(!pairs\.some/,'Home must load the featured meets, starred or not');
contains(page,/const featured=Array\.isArray\(d\?\.featured\)/,'Home must take the featured meets from /live/now');
// A featured school's catalog card gives its time zone: without it St. Mary's
// Academy's 9:45 meet read TBA on Home (user, October 29).
contains(page,/ensureEntries\(featured\.map\(p=>p\[0\]\)\)/,'Home must load the featured schools\' catalog cards');
contains(page,/ensureEntries\(\[savedSchool\(\),\.\.\.favoriteSchoolIds\(\),\.\.\.featuredPairs\.map\(p=>p\[0\]\)\]\)/,'the saved featured schools\' cards load with the favorites');
contains(page,/\.hero \.favorite\{[^}]*height:34px/,'the Favorite button is the small one (user, October 29)');
contains(page,/@media\(max-width:560px\)\{\.hero \.level-switch\{gap:2px;padding:3px\}\.hero \.level\{min-width:0;padding:6px 4px;font-size:13px\}\}/,'the five levels fit a 390 px phone');
contains(page,/<p>Every sport\. Every level\. All live\.<\/p>/,'the header line is the slogan (user, October 30: "Every sport. Every Level. All live.")');
contains(page,/const team=homeView&&el\.closest\('\[data-open-team\]'\);if\(team\)\{openTeam\(team\.dataset\.openTeam,team\.dataset\.openSport\)/,'A live game on Home must open its team\'s page');
contains(page,/style="\$\{chipColors\(item\)\}"/,'Each favorite chip must wear its own team\'s colors');
contains(page,/\.favorite-teams \.favorite-team\{background:color-mix\(in srgb,var\(--chip,#29435f\) 80%/,'Favorite chips must read in the team\'s own color');
contains(page,/main=vivid\(primary\)\?primary:vivid\(secondary\)\?secondary:/,'A chip must wear the color the team is known by, not a near-black primary');
contains(page,/const HOME_SPORT_PRIORITY=\['Cross Country','Soccer','Volleyball'/,'Homepage must prioritize smaller fall sports');
contains(page,/HOME_SPORT_PRIORITY\.indexOf\(a\)-HOME_SPORT_PRIORITY\.indexOf\(b\)/,'Automatic in-season sports must use the smaller-sports-first order');
contains(page,/● In season · /,'In-season sports must include a color-independent text label in the sport dropdown');
contains(page,/Number\(active\.has\(b\)\)-Number\(active\.has\(a\)\)/,'In-season sports must sort above out-of-season sports');
contains(page,/SCHOOL_SPORTS\[s\.id\]=s\.sponsored_sports/,'Each team must load only the sports its catalog card lists');
assert.deepEqual(JSON.parse(readFileSync(new URL('../src/sponsored-sports.json',import.meta.url),'utf8')).kstate.slice(0,3),['Baseball','Basketball','Cross Country'],'K-State must load only sports it sponsors');
contains(page,/if\(!chosen&&SCHOOL_SPORTS\[id\]\)/,'Sponsored sports must remain visible while waiting for a new schedule');
contains(page,/\|\|\(g\.featured_athletes\|\|\[\]\)\.length/,'A sport with verified athletes must remain visible without current events');
assert.ok(page.indexOf("'Cross Country'")<page.indexOf("'Football'",page.indexOf('HOME_SPORT_PRIORITY')),'Cross Country must rank ahead of Football on the homepage');
contains(page,/inBatches\(requested,1/,'Automatic sport feeds must load sequentially within the Worker resource budget');
contains(page,/inBatches\(groups,1/,'Athlete discovery must avoid parallel roster scans');
contains(page,/loadFeaturedAthletes\(currentGroups,id,generation\)/,'Athletes must load after the live feed with a school-generation guard');
contains(page,/generation!==feedGeneration\|\|school\.value!==schoolId/,'Late athlete responses must not render after a school change');
contains(page,/queuedFeedRequest=\{forceRefresh,automatic\}/,'A school change during loading must queue the newest request');
contains(page,/currentGroups\.filter\(g=>g\.school_id===id\)/,'Athletes from the previous school must never be reused');
contains(page,/school\.addEventListener\('change',\(\)=>\{if\(!school\.value\)return;if\(homeView\)\{homeView=false;levelHome=null;applyHomeView\(\);renderLevels\(\)\}activeFeedController\?\.abort\(\);feedGeneration\+\+/,'Changing schools must cancel obsolete feeds and invalidate in-flight athlete responses immediately');
contains(page,/sportFilter\.addEventListener\('change',[\s\S]*feedGeneration\+\+;[\s\S]*currentGroups=\[\][\s\S]*loadFeed\(false\)/,'Changing sports must invalidate the previous feed before queueing the newest selection');
contains(page,/Featured Athletes/,'Featured Athletes row must render');
contains(page,/href="\$\{esc\(href\)\}"/,'Athlete cards must link to a verified Instagram or official roster profile');
contains(page,/rel="noopener noreferrer"/,'External Instagram links must open safely');

// Exactly one prominent official recap action in the modal template.
assert.equal(count(page,'View Full Official Recap'),1,'Expanded results must render exactly one official recap button');

// Branded loading state must always be perceptible, including cached responses.
contains(page,/highlight-loader-mark[^>]*[^]*>SAS</,'SAS loader mark must exist');
contains(page,/Fetching SAS verified highlights…/,'Verified-highlight loading message must exist');
contains(page,/setTimeout\(resolve,1500\)/,'SAS loader must remain visible for 1.5 seconds');

// School schedule pages do not consistently publish live state. Reconcile the
// official schedule with short-cache football and basketball scoreboards.
contains(worker,/function fetchLiveScoreboards\(/,'Independent live scoreboard retrieval must exist');
contains(worker,/provider\.path\}\/scoreboard\?\$\{scoreboardQuery\(provider\)\}/,'Live reconciliation must use the configured sport scoreboard');
contains(worker,/state===['"]in['"]\?['"]Live['"]:['"]Final['"]/,'In-progress games must become Live');
contains(worker,/event\.school_score=ours\.score/,'Live scores must update the selected school');
contains(worker,/function reconcileScoreboardEvents\(/,'Live scores must reconcile onto official schedule events');
// WMT result cards may write a score winner first ("L 1-0" SO, Virginia field
// hockey; "L 13-10", Iowa football at Minnesota): every WMT reader takes it
// from its own side, except where the lower score wins.
for(const id of ['arizona-state','auburn','byu','cincinnati','clemson','iowa','lsu','miami','missouri','nebraska','northwestern','penn-state','purdue','texas-am','ucf','ucla','vanderbilt'])contains(readFileSync(new URL(`../src/schools/${id}.mjs`,import.meta.url),'utf8'),/!\/\^\(\?:Cross Country\|Golf\)\$\/\.test\(sport\)&&\(\/\^W\/i\.test\(result\[1\]\)/,`${id}: a winner-first WMT score must read from the team's side`);
contains(worker,/verification_state:['"]official_schedule\+live_scoreboard['"]/,'Reconciled games must retain source provenance');
contains(worker,/schoolModule\(school\?\.id\)\?\.school\.liveScoreboards\?\.\[sport\]/,'School scoreboards must be explicitly configured per sport, in the school module');
contains(worker,/\{school:kstateSchool[,}]/,'K-State must be registered in SCHOOL_MODULES (its scoreboards live in its module)');
for(const school of ['kansas','byu'])contains(worker,new RegExp(`\\{school:${school}School,[^\\n]*meetDayIsLast:true`),`${school} meet recaps are searched from the meet's last day`);

// Live lifecycle refresh: poll quickly during games, periodically while idle, and
// bypass the worker cache so upcoming events can become live and finals can land.
contains(page,/const LIVE_REFRESH_MS=15\*1000/,'Live events must refresh every 15 seconds (user, October 1, 2026)');
contains(worker,/const LIVE_FEED_FRESH_MS=10\*1000;/,'A feed with a live game must be rebuilt within 10 seconds');
contains(worker,/cached\.headers\.get\('x-sas-live'\)==='1'\?LIVE_FEED_FRESH_MS:FEED_FRESH_MS/,'Live feeds use the shorter freshness window');
contains(page,/IDLE_REFRESH_MS=5\*60\*1000/,'Upcoming events must be checked periodically for live transitions');
contains(page,/hasLiveEvents\(\)\?LIVE_REFRESH_MS:IDLE_REFRESH_MS/,'Refresh cadence must accelerate whenever an event is live');
contains(page,/loadFeed\(false,\{automatic:true\}\)/,'Automatic refresh must reuse the shared verified feed cache');
contains(page,/visibilitychange/,'Returning to SAS Sports must refresh stale live data');
contains(page,/Fetching SAS Approved Results/,'Every live refresh must show the SAS approved-results loader');
contains(page,/Checking live scores, finals, and highlights/,'The live refresh loader must describe the complete refresh');
contains(page,/REFRESH_LOADER_MIN_MS=1500/,'The live refresh loader must remain visible for 1.5 seconds');

// Favorite teams must persist, migrate the original single favorite, and remain quickly selectable.
contains(page,/const SAS_THEME=/,'The SAS default theme must exist (team colors come with each catalog card)');
contains(page,/let theme=catalogEntry\(themeId\)\?\.theme;/,'The loaded team applies its catalog card colors');
contains(page,/function applyCurrentSchoolTheme\(/,'The currently loaded school must apply its team theme');
contains(page,/--theme-on-accent/,'Team controls must use explicit contrast-safe text colors');
contains(page,/prefers-contrast:more/,'High-contrast preferences must receive stronger borders');
contains(page,/forced-colors:active/,'System forced-colors mode must remain supported');
contains(page,/focus-visible/,'Keyboard focus must remain visually explicit');
contains(page,/status-badge\.live::before/,'Live state must include a non-color visual marker');
contains(page,/function favoriteSchoolIds\(\)/,'Multiple favorite teams must be supported');
contains(page,/JSON\.parse\(localStorage\.getItem\('sas-sports-favorites'\)/,'Favorite teams must persist on the device');
contains(page,/const legacy=localStorage\.getItem\('sas-sports-favorite'\)/,'The original single favorite must migrate safely');
contains(page,/favoriteSchoolIds\(\)\[0\]/,'The first favorite team must be the homepage startup selection');
contains(page,/Start time not posted yet · the countdown starts when it is/,'A date-only next game must say its start time is not posted');
contains(page,/setInterval\(\(\)=>\{for\(const box of document\.querySelectorAll\('\[data-countdown-at\]'\)\)/,'The countdown must tick every second');
contains(page,/<b data-unit="s">\$\{c\.s\}<\/b><span>sec<\/span>/,'The countdown must show seconds');
contains(page,/\.my-teams-toggle\{[^}]*border:2px solid var\(--warn,#ffd27a\)/,'The My Teams menu must stand out in the favorite gold (user, October 30)');
contains(page,/data-favorite-school/,'Favorite teams must be visible and selectable from the homepage');
contains(page,/homeSection\(mine,live,'live'\)\+weekHtml\+\(spot\?'':nextUpBox\(todays,coming\)\)\+homeSection\('Today'/,'The overview (Home, a team with no sport chosen) must lead with the next game\'s countdown');
// My Teams is one dropdown (user, October 30: "Go with option 1"): Home, then
// the favorites by level, with reorder and remove.
contains(page,/<button class="ghost my-teams-toggle" aria-expanded="\$\{myTeamsOpen\}"/,'My Teams must be one dropdown button');
contains(page,/data-my-home>⌂ Home · all my teams<\/button>/,'The My Teams list must lead with Home');
contains(page,/const groups=LEVELS\.map\(level=>\[level,favorites\.filter/,'My Teams must group favorites by level');
contains(page,/data-move-up=.*data-move-down=.*data-remove-favorite=/,'Each favorite must move up, move down and be removed from the list');
contains(page,/★ Favorited/,'Selected homepage team must have a clear favorite label');
contains(page,/>☆ Favorite<\/button>/,'Users must have a clear control for choosing a homepage team');
contains(page,/added to your No SAS Sports homepage favorites/,'Favorite selection must provide confirmation');

// The selected sport's feed must survive a transient Worker failure. Cloudflare
// serves Error 1102 (Worker exceeded resource limits) as HTTP 503; one such
// response previously blanked Oklahoma State Golf. Run the page's real helper.
{
  const helper=page.match(/const TRANSIENT_HTTP_STATUS=[\s\S]*?\nasync function apiFetch\([\s\S]*?\n\}\n/);
  assert.ok(helper,'The page must define apiFetch with its transient-status list');
  contains(page,/const path=`\/live\/feed\/grouped\?[^`]*`;[\s\S]{0,400}?apiFetch\(path\+refreshQuery,3,\{signal:feedController\.signal,transientOnly:true\}\)/,'The sport feed must retry transient failures (3 attempts, transient statuses only)');
  const run=async(responses,attempts,options)=>{
    const calls=[];
    const fetchStub=async path=>{calls.push(path);const next=responses.shift();if(next instanceof Error)throw next;return{ok:next>=200&&next<300,status:next};};
    const immediate=fn=>{fn();return 0;};
    const apiFetch=new Function('fetch','setTimeout','clearTimeout','DOMException',`${helper[0]}return apiFetch;`)(fetchStub,immediate,()=>{},globalThis.DOMException);
    try{const r=await apiFetch('/live/feed/grouped?school=oklahoma-state&sport=Golf',attempts,options);return{status:r.status,calls:calls.length};}
    catch(e){return{error:e.message,calls:calls.length};}
  };
  const feed={transientOnly:true};
  assert.deepEqual(await run([503,200],3,feed),{status:200,calls:2},'A Cloudflare 1102 (503) followed by success must render the feed');
  assert.deepEqual(await run([503,503,200],3,feed),{status:200,calls:3},'Two transient failures are retried before giving up');
  assert.deepEqual(await run([503,503,503],3,feed),{error:'HTTP 503',calls:3},'Retries are bounded to three attempts');
  assert.deepEqual(await run([new TypeError('Failed to fetch'),200],3,feed),{status:200,calls:2},'A dropped connection is retried');
  assert.deepEqual(await run([502,200],3,feed),{error:'HTTP 502',calls:1},'A deliberate 502 "no usable events" answer is not retried');
  assert.deepEqual(await run([404,200],3,feed),{error:'HTTP 404',calls:1},'A 404 is not retried');
  assert.deepEqual(await run([500,500,200],4),{status:200,calls:3},'Other callers keep their existing retry-on-any-failure behavior');
  const aborted=new Error('aborted');aborted.name='AbortError';
  assert.deepEqual(await run([aborted,200],3,feed),{error:'aborted',calls:1},'A superseded request (school or sport switched) is not retried');
}

const schoolValidator=readFileSync(new URL('./validate-schools.mjs',import.meta.url),'utf8');
const isolationValidator=readFileSync(new URL('./isolation.mjs',import.meta.url),'utf8');
contains(isolationValidator,/stableFeed\(firstAfter\)/,'Isolation checks must ignore refresh timestamps and compare stable event data');
contains(isolationValidator,/const sports=full\?first\.critical_sports:\[first\.critical_sports\[0\]\]/,'Full isolation must cover every critical sport while smoke mode remains bounded');
contains(schoolValidator,/for\(const final of finals\)/,'Deep certification must inspect every final event');
contains(schoolValidator,/item\?\.value\?\?item\?\.result/,'Certification must accept normalized game values and expanded meet results');
contains(schoolValidator,/has no verified highlights/,'A final without verified highlights must fail certification');
contains(schoolValidator,/DEFAULT_SPORTS\.includes\(sport\)&&officialHasCompleted/,'Prior winter results must not cause a false current-season certification failure');
contains(schoolValidator,/recap points outside either official athletics domain/,'Recap URLs must remain on one of the two official athletics domains');
contains(schoolValidator,/recap incorrectly points to a venue or ticket service/,'Venue and ticket links must fail recap certification');

// A reached official schedule with no current events is shown as such, not as
// a failed source (Oklahoma State Tennis/Track & Field, K-State Track & Field).
contains(page,/if\(Array\.isArray\(groups\)&&!groups\.length\)\{liveOk\+\+;emptySports\.add\(sp\);(?:if\(savedAt!=null\)savedEmpty\.set\(sp,savedAt\);)?\}/,'an empty [] feed must count as a reached official source');
contains(page,/No current or upcoming \$\{esc\(g\.sport\)\} events are on \$\{esc\(g\.school\)\}'s official schedule yet\./,'reached sports with no current events must explain the empty schedule');
contains(page,/season_label:'No current schedule',schedule_reached:true/,'an empty sport keeps a labeled section');
console.log('SAS Sports regression checks passed');
// A combined men's and women's sport names each team's record, and a team
// with no finals reads 0-0 (user, November 4, 2026: K-State's "Record 1-0" was
// the women's while the men played their opener).
{
  const esc=x=>String(x);
  const recordLine=new Function('esc',page.match(/function teamRecords[^\n]*/)[0]+';'+page.match(/function rankLine\(g\)\{[\s\S]*?\n\}\n/)[0]+';'+page.match(/function recordLine[^\n]*/)[0]+';return recordLine;')(esc);
  // National ranks after the record (November 7): two polls at most; a men's and women's sport names its teams.
  assert.match(recordLine({records:[{team_label:null,text:'8-1',conference:null}],rankings:[{poll:'CFP',rank:3},{poll:'AP',rank:3},{poll:'Coaches',rank:4}],live:[],results:[{}],upcoming:[]}),/Record <b>8-1<\/b> · <span class="rank-item"><b class="rank-pill">No\. 3<\/b> CFP<\/span> · <span class="rank-item"><b class="rank-pill">No\. 3<\/b> AP<\/span><\/div>/);
  assert.match(recordLine({records:[],rankings:[{poll:'AP',rank:1,team_label:"Women's"}],live:[],results:[],upcoming:[]}),/No\. 1<\/b> AP/,'a ranked team with no finals yet');
  assert.equal(recordLine({records:[],live:[],results:[],upcoming:[]}),'');
  const line=recordLine({records:[{team_label:"Women's",text:'1-0',conference:null}],live:[{team_label:"Men's"}],results:[{team_label:"Women's"}],upcoming:[]});
  if(!/Men's <b>0-0<\/b> · Women's <b>1-0<\/b>/.test(line))throw new Error(`Combined sports must label each team's record: ${line}`);
  if(/Record <b>/.test(line))throw new Error('A team-labelled record must not read as the sport record');
  const single=recordLine({records:[{team_label:null,text:'4-4',conference:{name:'Big Sky',text:'3-2'}}],live:[],results:[{}],upcoming:[]});
  if(!/^<div[^>]*>Record <b>4-4<\/b> · Big Sky <b>3-2<\/b>/.test(single))throw new Error(`Single-team sports keep "Record": ${single}`);
}
// A final's card says who won (user, November 21, 2026: "It doesn't tell me
// who won", K-State vs Campbell 70–80 under Today): W, L or T in front of the
// score, colored, and read aloud.
contains(page,/const wl=e\.status==='Final'\?resultMark\(e\)\.wl:''/,'A final card must take its W/L/T from resultMark');
contains(page,/<span class="score-wl">\$\{wl\}<\/span>`:''\}\$\{score\}/,'A final card must show W/L/T in front of the score');
contains(page,/\.score\.wl-w\{color:#86efac\}\.score\.wl-l\{color:#fca5a5\}/,'W green, L red');
// A full device storage never breaks a page (user, November 21, 2026: Home,
// Pro, Steelers showed "Live backend connection failed": saving the last team
// threw when the phone's storage was full).
contains(page,/function storeSet\(key,value\)\{/,'Saves go through storeSet, which makes room when storage is full');
contains(page,/storeSet\('sas-sports-school',id\);/,'Saving the last team must not throw');
contains(page,/function saveFavoriteSchoolIds\(ids\)\{storeSet\('sas-sports-favorites'/,'Saving favorites must not throw');
if(/localStorage\.setItem\('sas-sports-school'/.test(page))throw new Error('The last team must be saved through storeSet');
contains(page,/if\(err\?\.name==='AbortError'\|\|generation!==feedGeneration\)return;/,'A replaced load is not reported as an error');
contains(page,/if\(!feed\.querySelector\('\.sport,\.home-section,\.card,\.wk-tile'\)\)feed\.innerHTML=/,'An error keeps what already loaded');
