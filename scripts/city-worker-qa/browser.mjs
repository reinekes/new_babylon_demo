// The server appends this read-only observer at module scope in app.js.
export const observeApp = `
globalThis.workerQA = {
  status: () => typeof citySimulation === 'undefined' ? null : citySimulation.status,
  state: () => ({paused, speed, modalKind, loaded, switchingCity, inspectedPerson,
    ...globalThis.cityQASnapshot(state)}),
  person: id => {
    const c=state.citizens.find(person=>person.id===id);
    return c && {id:c.id,home:c.home,parents:c.parents,role:c.role,attempts:c.careerInspirationAttempts||0};
  },
  async list() {return saveLibrary.list()},
  roster: async id => {
    const city=id ? JSON.parse((await saveLibrary.read(id)).raw) : state;
    return globalThis.cityQARoster(city);
  },
  async read(id) {
    const record = await saveLibrary.read(id);
    return globalThis.cityQASnapshot(JSON.parse(record.raw));
  }
};`;

// Delay only already-computed replies from a real game Worker, without changing its inputs.
export function installProbe(){
  globalThis.cityQARoster = s => s.citizens.map(c=>[c.id,c.name,c.age,c.sex,c.parents,c.partner,c.generation,c.home,c.work,c.workplace,c.role,c.calling,c.careerInspirationAttempts||0]);
  globalThis.cityQASnapshot = s => ({
    population:s.population,seed:s.world.seed,silver:s.trade.silver,time:s.simTime,faith:s.resources.faith,
    cargo:s.citizens.filter(c=>Object.values(c.cargo||{}).some(v=>v>0)).map(c=>[c.id,c.cargo]),
    freight:s.citizens.flatMap(c=>{
      const entries=Object.entries(c).filter(([k,v])=>
        (k==='buildCargo'&&Object.values(v||{}).some(n=>n>0)) ||
        (['waterTrip','districtJob','tradeJob','saleJob','craftAmount','pantryFood','clothingLoad','seedFood'].includes(k)&&!!v));
      return entries.length?[[c.id,Object.fromEntries(entries)]]:[];
    }),
    people:s.citizens.length,buildings:s.buildings.length
  });
  performance.setResourceTimingBufferSize(8000);
  const longTasks=[];
  new PerformanceObserver(list=>{
    for(const entry of list.getEntries())if(entry.startTime<20000)longTasks.push([Math.round(entry.startTime),Math.round(entry.duration)]);
  }).observe({type:'longtask',buffered:true});
  function startup(){
    const groups={};
    for(const e of performance.getEntriesByType('resource')){
      if(e.startTime>=20000)continue;
      const extension=new URL(e.name).pathname.split('.').pop().toLowerCase();
      const g=groups[extension]??={requested:0,finished:0,encodedBytes:0,slowestMs:0};
      g.requested++;
      if(e.responseEnd<20000)g.finished++;
      g.encodedBytes+=e.encodedBodySize;
      g.slowestMs=Math.max(g.slowestMs,Math.round(e.duration));
    }
    return {first20s:groups,longTasks};
  }
  const queued=[], native=globalThis.Worker;
  let hold=false,replaying=false,created=0,steps=0,released=0,firstCreatedAt,readyAt,firstStepAt;
  globalThis.Worker=class extends native {
    constructor(url,...options) {
      super(url,...options);
      if (!/city-simulation-worker\.js(?:[?#]|$)/.test(String(url))) return;
      created++;firstCreatedAt??=performance.now();
      this.addEventListener('message',event=>{
        if(replaying)return;
        if(event.data?.type==='ready')readyAt??=performance.now();
        if(event.data?.type!=='step')return;
        steps++;firstStepAt??=performance.now();
        if(hold){event.stopImmediatePropagation();queued.push({worker:this,data:event.data});}
      },true);
    }
  };
  globalThis.workerQAGate = {
    startup,hold(){hold=true;},
    release(){
      hold=false;replaying=true;
      try{for(const {worker,data} of queued.splice(0)) {
        worker.dispatchEvent(new MessageEvent('message',{data}));released++;
      }}finally{replaying=false;}
      return released;
    },
    stats:()=>({created,steps,released,queued:queued.length,firstCreatedAt,readyAt,firstStepAt})
  };
}
