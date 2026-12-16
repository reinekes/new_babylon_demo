import {ordered} from './council-policies.js';
import {standingYield,cutSize,SICKLE_EDGE} from './agriculture.js';
import {toolWorkMultiplier,wearWorkTool} from './axe-kit.js';
import {fieldCalendar} from './crop-calendar.js';
import {calendarRateFor} from './calendar.js';
import {DAY_SECONDS} from './city-life.js';
import {workplaceHours,workHourAt,residentDepartureHour,residentReturnHour} from './work-schedule.js';
import {workRate} from './wellbeing.js';
import {BUILDINGS,buildingKey,isOperational,outputMultiplier} from './definitions.js';
import {fieldWater} from './irrigation.js';

// Potential cutting time if the current crew stays assigned. Travel, urgent
// threshing and other interruptions can consume part of this allowance.
function shiftSeconds(s,c,start,end){
 const {open}=workplaceHours('field');
 const from=Math.max(open,residentDepartureHour('field',c.id,s));
 const to=residentReturnHour('field',c.id);
 const unit=DAY_SECONDS/24;
 let seconds=0;
 for(let day=start-workHourAt(start)*unit;day<end;day+=DAY_SECONDS){
  seconds+=Math.max(0,Math.min(end,day+to*unit)-Math.max(start,day+from*unit));
 }
 return seconds;
}

export function harvestForecast(s,b,index){
 if(b.type!=='field'||!b.crop||!isOperational(b))return null;
 const {grow,harvest}=fieldCalendar(s,b);
 const growing=s.season===grow;
 if(!growing&&s.season!==harvest)return null;
 const left=45-(s.seasonElapsed||0),rate=calendarRateFor(s);
 const start=(s.simTime||0)+(growing?left/rate:0);
 const end=start+(growing?45:left)/rate;
 let crop=b.crop.remaining||0;
 if(growing&&b.crop.sown>0){
  const wet=s.rain>0||fieldWater(s,b).canal||b.crop.legacyYear===s.year&&fieldWater(s,b).natural;
  crop=standingYield(s,b,Math.min(1,b.crop.growth+(wet?left/45:0)));
 }
 if(!(crop>1e-8))return null;
 const key=buildingKey(b),people=s.citizens||[];
 const jobs=index?[]:(s.district?.jobs||[]).filter(j=>j.resource==='pottery'&&j.target===key);
 const cargo=index?0:people.reduce((n,c)=>n+(c.districtJob&&jobs.some(j=>j.id===c.districtJob)?c.cargo?.pottery||0:0),0);
 const crew=(index?(index.workers.get(key)||[]):people.filter(c=>c.work===key)).map(c=>({
  budget:shiftSeconds(s,c,start,end)*workRate(c,'field',index?index.sites.get(c.home):s.buildings.find(h=>buildingKey(h)===c.home),s),
  progress:!growing&&c.phase==='working'?c.workElapsed||0:0
 }));
 const tools={type:'field',toolKit:{...b.toolKit}};
 let edge=b.sickle?.edge,spare=(b.sickle?.pottery||0)>=1-1e-8,cut=0,repairs=0;
 // Spend a whole cycle on each repair. A partial sharp cut uses the
 // remaining edge, even if a blunt cut would have been larger.
 while(cut<crop-1e-8){
  const speed=toolWorkMultiplier(tools);
  const hand=crew.find(w=>w.budget*speed+w.progress>=BUILDINGS.field.workTime-1e-8);
  if(!hand)break;
  hand.budget-=(BUILDINGS.field.workTime-hand.progress)/speed;
  hand.progress=0;
  if(spare&&(edge===0||ordered(s,'sickles')&&edge<=7*outputMultiplier(b))){edge=SICKLE_EDGE;spare=false;repairs++;continue;}
  const amount=Math.min(crop-cut,cutSize(b,edge));
  cut+=amount;
  if(edge!=null)edge=Math.max(0,edge-amount);
  wearWorkTool(tools);
 }
 return {crop,cut,risk:Math.max(0,crop-cut),workers:crew.length,repairs,cargo,ordered:jobs.reduce((n,j)=>n+j.remaining,0)};
}
