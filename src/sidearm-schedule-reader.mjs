// One schedule reader for SIDEARM (Nuxt) school sites. Their schedule pages
// embed every game as page data (src/sidearm-schedule-data.mjs): the local
// start, home/away/neutral, the result (status W/L/T, both scores, placings)
// and the game's own recap link. This reader turns those games into events in
// K-State's results format; a school module passes only what differs on its
// site. Colorado, Baylor and Arizona use it.
//
// Every game goes through the same steps, each a setting:
//   listed(games)                     drop entries that are not games
//   merge(sport,games,today)          rounds/meet days become one event
//   seasonDay(game)                   the day the current-season check uses
//   opponent(game,sport)              the name shown, or '' to leave the game out
//   score                             what a published score looks like
//   meet(sport,game,scored)           the entry is a meet (places, not a score)
//   days(game)                        {firstDay,lastDay,listedDay}
//   final(ctx)                        the result is in
//   keep(ctx)                         a past entry without a result stays listed
//   relation(sport,game,meet)         'vs' or 'at'
//   startTime(date,time)              the published local start
//   result(event,ctx)                 sport results: golf places, team finishes
//   recapLinks(game,result,sport)     candidate story links, first valid wins
//   onRecap(event,href,ctx)           after the story link is set
//   tennisNeedsStory                  a past tennis tournament is listed only with a story
//   gameNumber(game,games,ctx)        doubleheaders: Game 1 / Game 2 (0: not one)
//   afterEvent(event,ctx)             anything else, before the event is kept
import {sidearmScheduleGames,sidearmStartTime} from './sidearm-schedule-data.mjs';

const MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

// The school's calendar day in its own time zone ("2026-10-04").
export const sidearmToday=timeZone=>now=>new Intl.DateTimeFormat('en-CA',{timeZone,year:'numeric',month:'2-digit',day:'2-digit'}).format(now);

// Rankings describe the week, not the opponent: "#21 Baylor", "No. 23 BYU",
// "RV Utah".
// Two polls' ranks ("No. 6/7 North Carolina") and bracketed votes ("[RV]
// Xavier", "(RV) Miami") are Michigan State's; "#9/#10 Ole Miss" (two polls, each marked) is
// Louisville's; "#RV Weber State" is Idaho State's; two polls in brackets ("[23/RV] Louisville", "[RV/RV] Florida
// State") are SMU's.
// "NR/RV Chattanooga" (The Citadel, Oct 24): unranked in one poll, receiving
// votes in the other.
// "RV/RV UTRGV" (Nicholls football, Sep 12): receiving votes in both polls.
export const withoutRanking=title=>String(title||'').replace(/\s+/g,' ').trim().replace(/^(?:#\s?(?:\d+|RV|--)(?:\/#?(?:\d+|RV|--))?|No\.\s*\d+(?:\/\d+)?|[[(](?:\d+|RV)(?:\/(?:\d+|RV))?[\])]|(?:NR|RV)\/(?:RV|NR|\d+)|RV)\s+/i,'');

// The page data names a ranking apart from the opponent ("prefix"), and the
// Southland's pages write it without "#": "17/21 Mercer", "RV/NR McNeese
// State", "15 Abilene Christian", "#4/2/2 Stephen F. Austin" (three polls);
// UTRGV writes "(RP) Houston Christian" and "RP/#25 Southeastern" (Oct 24). A prefix of that shape is
// cut from the title; any other prefix ("a", "#3 Seed") stays.
export const withoutOpponentPrefix=(title,prefix)=>{
  const text=String(title||''),mark=String(prefix||'').trim();
  if(!mark||!text.startsWith(`${mark} `)||!/^(?:#?(?:T?\d+|RV|NR|RP|-+)(?:\/#?(?:T?\d+|RV|NR|RP|-+)){0,2}|\([A-Z]{1,3}\))$/i.test(mark))return text;
  return text.slice(mark.length+1);
};

// H: home, A: away; a neutral site keeps the page's own vs./at.
export const sidearmRelation=game=>game.location_indicator==='A'?'at':game.location_indicator==='H'?'vs':String(game.at_vs||'vs').toLowerCase()==='at'?'at':'vs';

// A meet's published team finishes as text ("Women 3rd, Men 4th").
export const sidearmMeetPlacing=result=>String(result.prescore_info||result.postscore_info||'').replace(/\s+/g,' ').trim();

// A story whose address names another sport is not the event's, even when
// the schedule links it (Fresno State's equestrian meet at TCU, Oct 8, linked
// the football game-day story). Only sports no other team's stories share.
const STORY_SPORTS=[[/^football-/,'Football'],[/^baseball-/,'Baseball'],[/^softball-/,'Softball'],[/^equestrian-/,'Equestrian'],[/^(?:mens|womens)-basketball-/,'Basketball']];
export const otherSportStory=(path,sport)=>{const slug=String(path).split('/').pop()||'';const named=STORY_SPORTS.find(([pattern])=>pattern.test(slug));return Boolean(named&&sport&&named[1]!==sport);};

export function createSidearmScheduleReader(config,{makeEvent,eventType=()=>'GAME'}){
  const {id,host,sports,today:todayOf,squadSports=new Set()}=config;
  const listed=config.listed||(games=>games);
  const merge=config.merge||((sport,games)=>games);
  const seasonDay=config.seasonDay||(game=>game.date.slice(0,10));
  const score=config.score||/^\d+$/;
  const meetOf=config.meet||((sport,game,scored)=>eventType(sport)!=='GAME'&&!scored);
  // A multi-day event (a conference tournament) runs to its last day.
  const daysOf=config.days||(game=>{const firstDay=game.date.slice(0,10),last=String(game.enddate||'').slice(0,10);return{firstDay,lastDay:last>firstDay?last:firstDay,listedDay:firstDay};});
  const finalOf=config.final||(ctx=>ctx.scored||ctx.meet&&ctx.lastDay<ctx.today);
  // A day that has passed with no published score is neither a result nor
  // upcoming.
  const keep=config.keep||(ctx=>ctx.lastDay>=ctx.today);
  const relationOf=config.relation||((sport,game,meet)=>eventType(sport)==='MEET'||sport==='Tennis'&&meet?'at':sidearmRelation(game));
  const startTime=config.startTime||sidearmStartTime;
  const recapLinks=config.recapLinks||((game,result)=>[result?.recap?.url]);
  const emptiedBySeason=new WeakSet();

  function parseSchedule(raw,school,sport,sourceUrl,now){
    if(school?.id!==id||!sports.has(sport))return null;
    let url;try{url=new URL(sourceUrl);}catch{return null;}
    // A site may answer from its www host (scsuathletics.com redirects to
    // www.scsuathletics.com, Oct 23): the same site.
    // A season's own page ("/schedule/2026") is read as the sport's page.
    const bare=name=>String(name||'').toLowerCase().replace(/^www\./,'');
    if(bare(url.hostname)!==bare(host)||!/^\/sports\/[^/]+\/schedule(?:\/\d{4}(?:-\d{2})?)?\/?$/.test(url.pathname))return null;
    const pageGames=sidearmScheduleGames(raw);
    // A season published with no events yet ("2027 Stunt Schedule", Pacific
    // and UC Davis, Oct 22) or SIDEARM's empty "@season @sport" template is a
    // valid empty schedule (USC's rule), not a failed read.
    if(!pageGames.length){
      if(/<title>\s*(?:@season\b|\d{4}(?:-\d{2})? [^<]*\bSchedule\b)/i.test(String(raw||''))){const none=[];emptiedBySeason.add(none);return none;}
      return null;
    }
    const today=todayOf(now),events=[],parse={};
    const games=merge(sport,listed(pageGames),today);
    // Pages keep showing last season until the next is published ("2025-26
    // Track and Field Schedule"). Only the current academic year (July-June,
    // the school's time) is current; a page with none is a valid empty
    // schedule.
    const seasonStart=`${Number(today.slice(5,7))>=7?today.slice(0,4):Number(today.slice(0,4))-1}-07-01`;
    // A page whose games this season are all past without a published
    // result (Wisconsin softball's fall exhibitions, Oct 14) is read, and
    // empty too.
    let pastSeason=0,passed=0;
    for(const game of games){
      const day=String(game.date||'').match(/^(\d{4})-(\d{2})-(\d{2})T/);
      if(!day)continue;
      if(seasonDay(game)<seasonStart){pastSeason++;continue;}
      const opponent=config.opponent(game,sport);
      if(!opponent)continue;
      // Canceled and postponed games are not on K-State's schedule. A game
      // played after its postponement can keep the old "Postponed" note
      // beside its score (Ball State soccer vs IU Indy, Aug 13; Temple
      // women's soccer at Holy Family, Oct 4, W 3-0, 9-4-2 as published):
      // the score decides.
      const result=game.result||{},outcome=String(result.status||'').toUpperCase();
      const played=['W','L','T'].includes(outcome)&&/^\d/.test(String(result.team_score??'').trim());
      if(!played&&/^(?:Cancel+ed|Postponed)\b/i.test(String(game.noplay_text||'').trim()))continue;
      const team=String(result.team_score??'').trim(),other=String(result.opponent_score??'').trim();
      const scored=['W','L','T'].includes(outcome)&&score.test(team)&&score.test(other);
      const meet=meetOf(sport,game,scored);
      const placing=meet?sidearmMeetPlacing(result):'';
      const {firstDay,lastDay,listedDay}=daysOf(game);
      const ctx={sport,game,games,opponent,result,outcome,team,other,scored,meet,placing,firstDay,lastDay,listedDay,today,url,sourceUrl,parse};
      ctx.final=finalOf(ctx);
      if(!ctx.final&&!keep(ctx)){passed++;continue;}
      const final=ctx.final;
      // K-State's results show the date only; upcoming games show the
      // published local time ("TBA" shows the date alone).
      const start=final?null:startTime(game.date,game.time);
      const event=makeEvent({school,sport,status:final?'Final':'Upcoming',relation:relationOf(sport,game,meet),opponent,
        date:`${MONTHS[Number(day[2])-1]} ${Number(day[3])}, ${day[1]}`,time:start?start.display_time.replace(/^.*, /,''):null,
        schoolScore:scored?team:null,oppScore:scored?other:null,resultText:scored?`${outcome}, ${team}-${other}`:null,sourceUrl,now});
      // Where a coming game is played, as the schedule names it ("Manhattan,
      // Kan."; H/A/N): the game-day forecast's place (src/game-weather.mjs).
      // Home, away or neutral, as the schedule marks it (H/A/N), finals too
      // (user, November 22, 2026: "make these obvious if it's a home game or
      // away for all sports").
      const side={H:'home',A:'away',N:'neutral'}[game.location_indicator];if(side)event.home_away=side;
      if(!final&&typeof game.location==='string'&&game.location.trim())event.site={place:game.location.replace(/\s+/g,' ').trim(),indicator:game.location_indicator||null};
      // Multi-day events end on their last day; while one is in progress it
      // is today's event, not a past one that drops off the schedule.
      if(lastDay>listedDay)event.end_time=`${lastDay}T23:59:59Z`;
      if(!final&&listedDay<today&&lastDay>=today){
        event.status='Today';event.priority_bucket='today';event.recency_label='In progress';
        event.start_time=`${today}T12:00:00.000Z`;
      }
      config.result?.(event,ctx);
      if(final){
        // The event's own /news/ story, dated from its first day to three
        // days after its last (never the game-book PDF or the notes page).
        for(const candidate of recapLinks(game,result,sport)){
          try{
            const link=new URL(candidate,sourceUrl),dated=link.pathname.match(/^\/news\/(\d{4})\/(\d{1,2})\/(\d{1,2})\//);
            const published=dated?Date.UTC(Number(dated[1]),Number(dated[2])-1,Number(dated[3])):NaN;
            if(link.hostname===host&&dated&&!otherSportStory(link.pathname,sport)&&published>=Date.parse(`${firstDay}T00:00:00Z`)&&published<=Date.parse(`${lastDay}T00:00:00Z`)+3*86400000){
              event.recap_url=link.href;config.onRecap?.(event,link.href,ctx);break;
            }
          }catch{}
        }
      }
      // As K-State's, a past tennis tournament (no team result) is listed only
      // with the school's story about it.
      if(config.tennisNeedsStory&&sport==='Tennis'&&meet&&final&&!event.recap_url)continue;
      // A doubleheader lists the same opponent twice on one day: Game 1 and
      // Game 2 stay two games.
      const number=config.gameNumber?.(game,games,ctx)||0;
      if(number){event.game_number=number;event.id=`${event.id}-game-${number}`;event.title=`${event.title} (Game ${number})`;}
      // Separate men's and women's pages can list the same opponent on the
      // same day; the team keeps their event ids apart.
      const squad=squadSports.has(sport)?(url.pathname.match(/^\/sports\/(mens|womens)-/)||[])[1]:null;
      if(squad)event.id=`${event.id}-${squad}`;
      config.afterEvent?.(event,ctx);
      events.push(event);
    }
    if(sport==='Tennis'){
      oneTournamentPerStory(events);
      if(config.tennisNeedsStory)for(let i=events.length-1;i>=0;i--)if(events[i].event_type==='MEET'&&events[i].status==='Final'&&!events[i].recap_url)events.splice(i,1);
    }
    if(!events.length&&(pastSeason||passed))emptiedBySeason.add(events);
    return events;
  }
  const isEmptySchedule=events=>Array.isArray(events)&&!events.length&&emptiedBySeason.has(events);
  return{parseSchedule,isEmptySchedule};
}

// Two tennis tournaments the same weekend can link one story (Arkansas
// State's Memphis Invite story also on the ITA All-Americans, Sep 20): it
// stays with the tournaments its address names; the others lose it (and,
// storyless, are not listed).
export function oneTournamentPerStory(events){
  const words=event=>String(event.opponent||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').split(' ').filter(word=>word.length>=4&&!/^(?:invitational|invite|classic|championships?|tournament|regionals?|fall|spring|tennis|mens|womens|open|state|college|university)$/.test(word));
  const shared=new Map();
  for(const event of events||[])if(event.sport==='Tennis'&&event.event_type==='MEET'&&event.recap_url)shared.set(event.recap_url,[...(shared.get(event.recap_url)||[]),event]);
  for(const [url,group] of shared){
    if(group.length<2)continue;
    const slug=String(url).toLowerCase();
    const named=event=>words(event).filter(word=>slug.includes(word)).length;
    // A story naming several (Illinois's "Milwaukee Tennis Classic, Furman
    // Fall Classic" results, Sep 11) stays with each one it names; a story
    // naming none, or a weekend's ("split weekend", "opening weekend",
    // "first week of fall", "... headlines DePaul at Notre Dame"), covers them all.
    if(!group.some(named)||/\b(?:split|weekend|week|headlines)\b/.test(slug.replace(/[-_]/g,' ')))continue;
    const keep=new Set(group.filter(named));
    for(const event of group)if(!keep.has(event)){delete event.recap_url;delete event.recap_title;delete event.archive_story_verified;}
  }
  return events;
}
