const eventText=value=>String(value??'').slice(0,320);

export function epilogueFacts(s){
 return {
  outcome:s.lost?'fallen':'sky',
  god:eventText(s.name),
  year:s.year,population:s.population,deaths:s.deaths,
  miracles:s.miracleCount,deliveries:s.deliveries,
  achievements:(s.achievements||[]).slice(0,20).map(eventText),
  events:(s.news||[]).slice(0,36).reverse().map(({year,title,text})=>({year,title:eventText(title),text:eventText(text)}))
 };
}

export async function requestEpilogue(s){
 if(!['localhost','127.0.0.1'].includes(location.hostname))return null;
 const response=await fetch('/api/epilogue',{
  method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify(epilogueFacts(s)),signal:AbortSignal.timeout(25000)
 });
 if(!response.ok)return null;
 const {story}=await response.json();
 return typeof story==='string'?story.slice(0,2800):null;
}
