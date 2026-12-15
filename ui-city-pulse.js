// Snapshot of household needs. Reading the header never dispatches a resident.
export function waterPressure(citizens){
 let peak=0,home=null,count=0;
 for(const c of citizens){
  if(!(c.thirst>=30))continue;
  count++;
  if(c.thirst>peak){peak=c.thirst;home=c.home;}
 }
 return {home,count,peak};
}

export function createCityPulse(world,tr,openDinner,openWater){
 const root=world.ownerDocument.createElement('div');
 root.className='city-pulse';
 root.innerHTML=`<button type="button" data-pulse="dinner"><svg viewBox="0 0 24 24"><path d="M2 12h20q-1 7-10 7T2 12ZM8 21h8M8 9Q6 7 9 4m3 5q-2-2 1-7m3 7q-2-2 1-5"/></svg><span>${tr('Ужин дома','Dinner ready')}<strong></strong></span></button>
 <button type="button" data-pulse="water"><svg viewBox="0 0 24 24"><path d="M12 2C10 6 5 10 5 15a7 7 0 0 0 14 0C19 10 14 6 12 2ZM8 15q0 3 3 3"/></svg><span>${tr('Жажда','Thirsty')}<strong></strong></span></button>`;
 world.append(root);
 const [dinner,water]=root.querySelectorAll('button');
 const [meals,people]=root.querySelectorAll('strong');
 dinner.title=tr('Открыть снабжение и проверить ужин по домам','Check household food supplies');
 dinner.onclick=openDinner;
 water.onclick=openWater;
 return (state,report)=>{
  const {count,peak}=waterPressure(state.citizens);
  const {covered,total}=report.dinner;
  const ratio=covered+' / '+total;
  if(meals.textContent!==ratio)meals.textContent=ratio;
  const label=count?count+tr(' чел.',count===1?' person':' people'):tr('Нет','None');
  if(people.textContent!==label)people.textContent=label;
  water.title=count?tr('Показать дом жителя с самой сильной жаждой','Show the home of the thirstiest resident'):tr('Открыть снабжение','Open supplies');
  water.classList.toggle('urgent',peak>=90);
 };
}

export function addBuildSearch(category,groups,select,tr){
 const doc=category.ownerDocument,field=doc.createElement('input'),empty=doc.createElement('p');
 field.type='search';field.className='city-build-search';
 field.placeholder=tr('Найти постройку…','Find a building…');
 field.setAttribute('aria-label',tr('Поиск во всех категориях','Search all building categories'));
 empty.textContent=tr('Нет совпадений. Попробуй другое название.','No matches. Try a different name.');
 empty.hidden=true;empty.setAttribute('role','status');
 category.before(field,empty);
 const normalize=s=>s.toLowerCase().replaceAll('ё','е').trim();
 function filter(){
  const query=normalize(field.value);
  let total=0;
  for(const g of groups){
   let matches=0;
   for(const choice of g.querySelectorAll('.building-choice')){
    const name=choice.querySelector('strong')?.textContent||'';
    const match=!query||normalize(name).includes(query);
    choice.classList.toggle('search-miss',!match);
    if(match)matches++;
   }
   total+=matches;
   g.classList.toggle('searching',!!query);
   if(query){g.hidden=!matches;g.open=!!matches;}
  }
  empty.hidden=!query||total>0;
  if(!query)select(category.value);
 }
 field.oninput=filter;
 field.onkeydown=e=>{
  if(e.key==='Escape'&&field.value){e.preventDefault();e.stopPropagation();field.value='';filter();}
 };
 return ()=>{if(field.value){field.value='';filter();}};
}
