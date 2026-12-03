import {fieldCalendar} from './crop-calendar.js';
import {BUILDINGS,levelOf} from './definitions.js';
import {isStrictSumer} from './scenario-profiles.js';

// Presentation only: prices, footprints, inventories and saved type IDs stay shared.
const sumerGate=Object.freeze({...BUILDINGS.ishtarGate,name:'Врата Инанны',desc:'Сырцовые ворота священного двора с деревянной перемычкой. После завершения открывают «Покров Инанны». Игровая стилизация Южного Шумера III тысячелетия до н. э., не точная реконструкция.'});
const reedShrine=Object.freeze({...BUILDINGS.shrine,name:'Тростниковое святилище',desc:'Тростниковая хижина для приношений. Надпись времени III династии Ура упоминает такое сооружение у Дубламаха. Плетение и форма крыши — игровая реконструкция. Здесь жрецы приносят веру и престиж, а жители хранят припасы.'});
export function isReedShrine(state,b){
 return b?.type==='shrine'&&levelOf(b)===1&&isStrictSumer(state);
}
const inannaChapterGate=Object.freeze({...sumerGate,desc:'Сырцовый священный порог с деревянной перемычкой. Для открытия Покрова Инанны нужны жрец, доказанная охрана запаса и встреча общины.'});
const sumerCowshed={...BUILDINGS.cowshed,desc:BUILDINGS.cowshed.desc+' При смене сезона портится четверть свежего молока в запасах. Двор молочных припасов превращает молоко в сухой сыр.'};
const autumnField=Object.freeze({...BUILDINGS.field,desc:'Осенью работники приносят 4 еды на семена и сеют ячмень. Зимой для роста нужен полив из канала или чудесный дождь. Весной срезают снопы, отдельно обмолачивают на току и несут еду на склад. Несрезанное зерно портится после жатвы. На песке поле закладывают рядом с наполненным каналом.'});
const fieldDefinition=(state,b)=>fieldCalendar(state,b).sow===2?autumnField:BUILDINGS.field;
export function buildingDefinition(state,type){
 if(type==='field')return fieldDefinition(state,{type});
 if(isStrictSumer(state)){
  if(type==='ishtarGate')return state.inannaDiscovery?inannaChapterGate:sumerGate;
  if(type==='cowshed')return sumerCowshed;
 }
 return BUILDINGS[type];
}
export function buildingPresentation(state,b){
 if(b?.type==='field')return fieldDefinition(state,b);
 if(b?.reedCamp)return {...BUILDINGS.house,name:'Тростниковый шалаш',desc:'Временное укрытие на восемь человек. Жители приносят еду и воду как в обычный двор. Здоровье снижается, пока нет места в доступном доме.'};
 if(isReedShrine(state,b))return reedShrine;
 const def=buildingDefinition(state,b?.type);
 if(b?.type!=='house'||!b.starterHut||levelOf(b)!==1)return def;
 if(b.householdInitiative)return {...def,name:'Малый двор',desc:'Сырцовый дом для четырёх жителей. Семья предложила построить его, чтобы жить отдельно.'};
 return {...def,name:isStrictSumer(state)?'Первый дом':'Дом-улей',desc:isStrictSumer(state)?'Стартовый сырцовый дом с плоской земляной крышей для четырёх жителей. Припасы хранятся внутри. Можно снести или улучшить в обычный дом II уровня.':'Стартовый сырцовый дом-улей для четырёх жителей. Припасы хранятся внутри. Можно снести или улучшить в обычный дом II уровня; построить новый улей нельзя.'};
}
