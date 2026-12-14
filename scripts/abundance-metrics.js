export function metrics(s){
 const f=s.buildings.filter(b=>b.type==='field'&&!b.construction);
 const sum=fn=>Math.round(f.reduce((n,b)=>n+(fn(b)||0),0)*100)/100;
 return {time:s.simTime,pop:s.population,deaths:s.deaths,natural:s.demography.naturalDeaths,
  missed:s.citizens.filter(c=>c.missedMeals).length,
  thirsty:s.citizens.filter(c=>c.thirst>=30).length,severe:s.citizens.filter(c=>c.thirst>=90).length,
  thirst:Math.round(s.citizens.reduce((n,c)=>n+c.thirst,0)),
  water:Math.round(s.buildings.reduce((n,b)=>n+(b.waterDelivered||0),0)),
  blunt:f.filter(b=>b.sickle?.edge===0).length,spares:sum(b=>b.sickle?.pottery),
  threshed:sum(b=>b.crop?.threshed),sheaves:sum(b=>b.crop?.sheaves),cut:sum(b=>b.crop?.harvested),
  fieldFood:sum(b=>b.workshopStock.output.food),food:Math.round(s.resources.food)};
}
