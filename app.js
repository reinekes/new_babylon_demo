import {orderDryer} from './engine.js';
import {clayPolicy} from './clay-policy.js';
import {clayForecast,clayDays,productionLineFor} from './production-map.js';
import {createCouncil} from './ui-council.js';
import {ordered,setCouncilPolicy,setWardOrder} from './council-policies.js';
import {toggleSchool,lessonDuration} from './temple-school.js';
import {advancedTemple,mentorTrainee,trainMentor,mentorDecision} from './temple-mentor.js';
import {startLandscape} from './game3d/miracle-landscape.js';
import {createMiracleCinema,miracleWake} from './miracle-films.js';
import {workplaceCard,kinCard} from './ui-city-ledger.js';
import {createCityPulse,waterPressure} from './ui-city-pulse.js';
import {createEnglishText,localizeEnglishDocument} from './ui-text-localization.js';
import {gameClockLabels,divineNameLabel} from './ui-game-clock.js';
import {hasEpilogueKey,requestEpilogue} from './settlement-epilogue.js';
import {freightCartCapacity,availableFreightCarts} from './freight-carts.js';
import {extractionKinds,extractionSources} from './extraction-courts.js';
import {extractionStock} from './extraction-stock.js';
import {linkWaterCrisisAid,WATER_CRISIS_YEAR_TITLE,waterCrisisForYear} from './water-crisis.js';
import {dryFishAmount,FISH_RESERVE_CAPACITY,setFishRackEnabled,setFishReserveOpen} from './fish-drying.js';
import {DRIED_FISH_CAPACITY,launchLocalFerry,localFerryVessel,releaseDriedFish,riverStoreView,startFishDrying} from './river-stores.js';
import {civicAidPending,civicCaseKey,civicCityEpithet,civicRestitution,civicLawReason,orderCivicRestitution,publishCivicLaw,reconcileCivicConflict,sendCivicAid} from './civic-order.js';
import {cityCommandReason} from './city-command-lock.js';
import {blessingCupAt} from './blessing-discovery.js';
import {cultSign} from './cult-sign.js';
import {artisanOutput,COPPER_PRODUCTS,setCopperProduct} from './artisan.js';
import {evacuateFireHome,invalidateAssignments} from './workforce.js';
import {extinguishKilnFire} from './fire-forecast.js';
import {setKilnBanked} from './kilns.js';
import {campaignChapterView,hearthEndingOffer,recordHearthEnding,waterEndingOffer,recordWaterEnding,craftEndingOffer,recordCraftEnding,cityEndingOffer,recordCityEnding,monumentLifeView,foreignEndingOffer,recordForeignEnding} from './campaign.js';
import {createInannaPresentation} from './inanna-presentation.js';
import {createLandPresentation} from './land-presentation.js';
import {landMemoryCastQuote,landMemoryStories} from './land-memory.js';
import {createDepthPresentation} from './depth-presentation.js';
import {depthSearchReason} from './depth-supply.js';
import {createStarPresentation} from './star-presentation.js';
import {starKnowledgeReason} from './star-observations.js';
import {starForecastView} from './star-forecast.js';
import {createBlessingPresentation} from './blessing-presentation.js';
import {createPeacePresentation} from './peace-presentation.js';
import {PEACE_LIMIT,PEACE_MOOD,PEACE_RADIUS,peaceKnowledgeReason,peaceQuote} from './peace-discovery.js';
import {createArrivalPresentation} from './arrival-presentation.js';
import {householdDisputeMemory,arrivalCustomDispute,resolveArrivalCustomDispute,arrivalKnowledgeReason,arrivalOffer,arrivalQuote,arrivalRoute,arrivalTransitLabel,hospitalityNameEvidence,householdWelcomeEvidence,lastArrivalWelcome} from './arrival-hospitality.js';
import {createShapingPresentation} from './shaping-presentation.js';
import {shapingBatchQuote} from './shaping-batch.js';
import {createRevelationPresentation} from './revelation-presentation.js';
import {REVELATION_BRANCHES,revelationAdviceQuote} from './revelation-advice.js';
import {createSunlightPresentation} from './sunlight-presentation.js';
import {createAbundancePresentation} from './abundance-presentation.js';
import {giftAmount} from './abundance-origin.js';
import {fieldPatches} from './field-patches.js';
import {connectedStores} from './district-logistics.js';
import {abundanceQuote} from './abundance-gift.js';
import {createWindPresentation} from './wind-presentation.js';
import {createCreatorPresentation} from './creator-presentation.js';
import {createRichCatchPresentation} from './rich-catch-presentation.js';
import {createEarthPresentation} from './earth-presentation.js';
import {richCatchQuote,RICH_CATCH_CHARGES} from './rich-catch.js';
import {createRainPresentation} from './rain-presentation.js';
import {harborCargoMultiplier} from './river-trade.js';
import {tradeSealReady} from './scribes.js';
import {approveHouseholdInitiative,householdInitiative,householdInitiativeFrom,householdInitiativeReserved,householdMovingFamily,householdMoveWaitingStatus,setAutonomousHousing} from './household-initiative.js';
import {craftNameEvidence,harvestNameEvidence,healingNameEvidence,householdNameEvidence,waterNameEvidence} from './causal-facts.js';
import {answerWaterRequest,smallWaterResponseReason,acceptWaterProjectDream,approveWaterProject,cityWaterRequest,discardWaterProjectDream,householdWaterRequest,sendWaterProjectDream,WATER_DREAM_COST,waterDreamProposal,waterDreamHomeReason,waterProjectDeliveryWait,waterProjectOrganizerReason,waterProjectProposal} from './human-projects.js';
import {acceptSupplyVow,extendSupplyVow,householdVowEvidence,vowNameEvidence,vowTargetRebuilt,VOW_FAILURE_TEXT} from './supply-vow.js';
import {familyMemorialsAt,LIFE_CAUSE_NAMES} from './life-analytics.js';
import {setCommonMeals} from './common-meal.js';
import {isVotiveTemple,isMemoryKeeper,orderVotive,templeOfferings,votiveOptions} from './votive-offerings.js';
import {reedStatus,REED_CAPACITY} from './reed-stock.js';
import {forestFor,forestStock,forestCapacity,FOREST_RECOVERY} from './forest-stock.js';
import {fisheryOptions} from './labor-life.js';
import {isStrictSumer,usesCatDiscovery} from './scenario-profiles.js';
import {storageJarCover,JAR_FOOD_CAPACITY} from './river-flood.js';
import {AUTUMN_CROPS,fieldRestYear} from './crop-calendar.js';
import {soilCareEnabled,nextFieldSalt} from './field-soil.js';
import {canalSiltingForecast,canalWaterAllocation,irrigationFor,fieldWater,fieldWaterAllocation,setFieldWaterPriority} from './irrigation.js';
import {canalMaintenanceEnabled,canalShares} from './canal-maintenance.js';
import {activeLaborKind,UNLOAD_PORTERS} from './city-labor.js';
import {miraclePrice} from './miracle-discovery.js';
import {advanceMiracleCelebration,miracleCelebrationReason,startInannaMeeting} from './miracle-celebration.js';
import {createNewCity} from './new-game.js';
import {buildingDefinition,buildingPresentation} from './building-presentation.js';
import {localizeGameShell} from './game-shell-language.js';
import {readGameLanguage,storeGameLanguage} from './game-language.js';
import {createUrukInterface} from './ui-uruk.js';
import {manualGatheringView,orderManualGathering,cancelManualGathering} from './manual-gathering.js';
import {manualGatheringHTML,bindManualGathering,reedBedHTML} from './ui-manual-gathering.js';
import {createSaveLibrary} from './save-library.js';
import {createAutosave} from './autosave.js';
import {createSaveLibraryUI} from './ui-saves.js';
import {runSeasonJump,seasonJumpReason} from './season-jump.js';
import {festivalBlessingFrame} from './festival-blessing.js';
import {cityFuneral,ceremonyActive,ceremonyLabel,funeralStageLabel,createCeremonySpeedControl} from './ceremony-time.js';
import {funeralView} from './funerals.js';
import {cityEventDefinition,fearTension,cityThreatQuote,threatSiteLabel} from './city-events.js';
import {buildingKnowledgeReason,miracleKnowledgeReason,beginFirstSign,beginFirstWaterHelp,namelessEndingReason,recordNamelessEnding,gameMode,builderTeachingPair,builderTeachingCandidates,builderLevel,PRACTICE_PER_PROJECT} from './godhood.js';
import {modeChooserHTML,createGodhoodControls,gameModeLabel} from './ui-godhood.js';
import {relicControlActive,relicQuestView,relicQuestViews} from './relic-quest.js';
import {createRelicControls,relicStartHTML} from './ui-relic-control.js';
import {sacredMiracleUnlocked,miracleLockReason} from './sacred-unlocks.js';
import {musicPerformance} from './music.js';
import {drawRelic2D} from './game3d/relic-scene.js';
import {residentLinkHTML,residentTextHTML,residentTextRenderer,bindResidentLinks} from './ui-resident-links.js';
import {displayName} from './citizen-epithets.js';
import {citizenEpithetHTML} from './ui-citizen-epithets.js';
import {buildingProductionHistoryHTML} from './ui-building-production.js';
import {buildingChronology} from './building-chronology.js';
import {createPanelControls} from './ui-panels.js';
import {buildingInventory,hasStoreSummary} from './building-inventory.js';
import {buildingInventoryHTML,storeStockSummaryHTML} from './ui-building-inventory.js';
import {CROP_NAMES,fieldCropKind} from './game3d/crop-varieties.js';
import {personalMemoryHTML,renderLifeAnalytics} from './ui-life-analytics.js';
import {canRotateBuilding,nextRotation} from './placement.js';
import {calendarAt,MONTH_NAMES,monthTrackHTML,clockText,useOneDayCalendar,createFrameClock} from './calendar.js';
import {grantTestResources,triggerTestEvent,triggerTestMiracleScene,instantTestUpgrade,killTestCitizens,addTestCitizens,testToolsReason} from './test-tools.js';
import {FESTIVAL_COST,festivalReason,orderFestival,cancelFestival,festivalSummary,festivalView} from './festival.js';
import {createCityAudio} from './city-audio.js';
import {cityAudioListener} from './music-audio.js';
import {createPhotoMode} from './photo-mode.js';
import {CITY_ART,artworkHTML} from './ui-art.js';
import {productionReadout} from './ui-production.js';
import {resourceLabel,DISPLAY_RESOURCE_NAMES} from './resource-display.js';
import {PROFESSION_NAMES,hasWorkplace,enableCareerRules,inspirationPriceLabel} from './professions.js';
import {renderStaffing,selectedProfession,citizenProfessionName,professionOptionsHTML,residentCareerHTML,workplaceScheduleHTML} from './ui-professions.js';
import {birthFoodHTML,registerPortrait,renderCityTools,residentVitalsHTML} from './ui-city-tools.js';
import {waterSummary,WATERPOINT_CAPACITY} from './water.js';
import {seasonBalance} from './season-balance.js';
import {createResourceBar} from './ui-resource-bar.js?v=ordered-ledger-20261109-1';
import {updateMiracleCard,updateBuildingCardName,BUILDING_GROUPS,CRAFT_GROUPS,craftGroupFor,bindCraftTabs,groupFor,shouldShowMiracle} from './ui-catalog.js';
import {uiIcon} from './ui-icons.js';
import {clothingStatus} from './clothing.js';
import {stockStores,storeCapacity,storeStock} from './inventory.js';
import {districtReport,storeMinimum,setStoreMinimum,setStoreExports,requestTransfer,cancelTransfer} from './district-logistics.js';
import {foodForecast,foodWarnings,dinnerFoodBalance,availableFood,setSeedProtection} from './food-planning.js';
import {pestReport,isPestStore,catReason} from './pests.js';
import {districtSupplyRoute,householdShoreRoute,householdSupplyRoute,neighborFoodActivity,supplyOverview} from './supply.js';
import {medicalLevel,healingSpeed,healingQuality,healingCost,STUDY_SECONDS} from './education.js';
import {residentMood,workRate,isDinnerTime,beliefMultiplier,householdDinner} from './wellbeing.js';
import {household} from './households.js';
import {lifeStage,canWork} from './demography.js';
import {setHTML} from './ui-render.js';
import {trade,tradeReason,marketStatus,logisticsSummary,salesSummary,cancelSale,tradeContractOffer,acceptTradeContract,tradePartnerTrust,donkeyFodderOffer,feedDonkeyCaravan} from './trading.js';
import {externalGuestView,externalMasterOffer,inviteExternalMaster,visitorOffer,inviteVisitor,visitorsView} from './external-guest.js';
import {upgradeRoad,roadUpgradeCost,planRoadRoute,upgradeRoadRoute,planNewRoad,layRoad} from './roads.js';
import {weatherAt} from './environment.js';
import {yardPanel} from './ui-threshing-yard.js?v=yard-walk-20261214';
import {yardCandidates} from './yard-staffing.js';
import {setWaterReserveFilling,setNeighborWaterAid,setThreshingYard,builderConsent,setCitizenRole,assignGuard,assignWorkplace,callHarvestWorkers,callUnloadWorkers,callRepairWorkers,queueCanalCleaning,adoptAutumnCrops,closeFishingGround,closeForestForRest,closeReedBed,setFieldRest,setCanalDrain,setPriority,inspireCitizen,inspirationReason,inspirationSuccessChance,cancelConstruction,demolish,cancellationRefund,demolitionRefund,canDemolish,cancelRoadRoute} from './management.js';
import {resourceIcon} from './resource-icons.js';
import {constructionProgress,orderedSites,floodRepairCost,boatRepairCost,boatTenderCost,joineryBoatCost,joineryUpgradeTypes,joineryUpgradeCost} from './construction.js';
import {BUILDINGS,MIRACLES,SEASONS,build,canPlace,advanceTime,advanceFrame,advanceSeason,miracle,depthCastQuote,resolveEvent,eventReason,getCityEvent,eventAutoPause,setEventAutoPause,eventSecondsLeft,refugeeArrivalCount,populationMiracleQuote,encode,decode,terrain,count,storage,workers,goals,upgrade,upgradeCost,canUpgrade,buildingAt,yieldSummary,repairFloodDamage,repairHarborBoat,buildHarborTender} from './engine.js';
import {createGameRenderer} from './game3d/renderer.js';
import {readWorkforce,workforceStats,visibleCitizens,isWorkday,networkFor,syncCitizens} from './workforce.js';
import {createCitySimulation} from './city-simulation.js';
import {RESOURCE_NAMES,MATERIALS,buildingKey,guardCapacity,isResidence,COMMUNAL_CAPACITY,COMMUNAL_MOOD_PENALTY,isCityFortification,isOperational,levelOf,outputMultiplier} from './definitions.js';
import {WATCH_SHIFTS,watchShift,watchOnDuty} from './watch-house.js';
import {DIVINE_NAMES,DOMAIN_NAMES,MOURNING_NAMES,earnedResultNames,RESULT_NAMES,usesResultNames} from './divinity.js';
import {DAY_SECONDS,lightingAt} from './city-life.js';

const $=id=>document.getElementById(id),key='new-babylon-v1',eventPauseDefaultKey='new-babylon-event-auto-pause';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const foodAmount=n=>Number(n.toFixed(1));
const rounded=n=>Number(n.toFixed(n<10?1:0));
const resourceText=cargo=>Object.entries(cargo).filter(([,v])=>v>.001).map(([k,v])=>`${rounded(v)} ${DISPLAY_RESOURCE_NAMES[k]||resourceLabel(k)}`).join(' · ')||'пусто';
let placementRotation=0,testMapUpgrade=false,quickBuild=false,lastMiracleTarget=null;
let roadDrawFrom=null,roadDrawTo=null;
let inspectedDeposit=null,inspectedPerson=null,roadMode=false,householdTab='family',routeFrom=null,routeTo=null,routeTarget=2,routeCache=null;
const desiredRoles=new Map();
const entityAt=(x,y)=>state.buildings.find(b=>b.x===x&&b.y===y)||(state.roads||[]).find(b=>b.x===x&&b.y===y);
const entityName=b=>b.type==='road'?'Участок дороги':buildingPresentation(state,b).name;
let state=useOneDayCalendar(createNewCity({centeredStart:true})),loaded=false,storageOK=true,corrupt=false,legacyRaw=null;
const simulationQuery=new URLSearchParams(location.search);
const simulationMode=simulationQuery.get('simulation');
const makeCitySimulation=enabled=>createCitySimulation({enabled,trackLifeArchive:true,advance:advanceFrame});
let citySimulation=makeCitySimulation(simulationMode==='worker');
let automaticSimulation=simulationMode===null&&simulationQuery.get('view')!=='2d'&&typeof Worker==='function';
function startLargeCitySimulation(){
 if(!automaticSimulation||state.citizens.length<500)return false;
 automaticSimulation=false;
 citySimulation=makeCitySimulation(true);
 return citySimulation.enabled;
}
const saveLibrary=createSaveLibrary();
const language=readGameLanguage(()=>localStorage);
const tr=(ru,en)=>language==='en'?en:ru;
localizeGameShell(document,language);
const translateGameText=language==='en'?createEnglishText((await import('./game-english-catalog.js?v=full-english-20261208')).default):text=>text;
if(language==='en')localizeEnglishDocument(document,translateGameText);

const autosave=createAutosave({key,local:()=>localStorage,library:saveLibrary});
window.addEventListener('storage',event=>autosave.observeStorage(event));
try{const raw=await autosave.read();if(raw){const saved=decode(raw);if(saved){state=enableCareerRules(useOneDayCalendar(saved));startLargeCitySimulation();if(citySimulation.enabled)syncCitizens(state);loaded=true;if(JSON.parse(raw).version<22)legacyRaw=raw;}else corrupt=true;}}catch{storageOK=false;}
let savesUI=null,switchingCity=false,citySwitchRevision=0,cityWriteController=null,saveRevision=0;
let autosaveStatus='';
let encyclopediaUI=null,encyclopediaRequest=0;
let seasonJumping=false;
let urukUI=null,displayedOffer=null;
let waterProjectDraft=null;
let quotedArrivalHome,quotedAbundance,quotedFishingYard,quotedDepthTarget;
const frameClock=createFrameClock();
let paused=true,speed=1,last=performance.now(),selection=null,inspected=null,toastTimer,modalKind=null,lastUI=0,lastSave=0,newsSignature='';
const ceremonySpeed=createCeremonySpeedControl();
function resetFrameClock(){citySimulation.cancel();frameClock.reset();last=performance.now();}
function setSpeed(value){if(value!==speed)resetFrameClock();speed=value;for(const button of document.querySelectorAll('[data-speed]')){const active=Number(button.dataset.speed)===speed;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));}}
function syncCeremonySpeed(){const next=ceremonySpeed(state,speed);if(next!==speed)setSpeed(next);}
const dialog=$('dialog');
const renderer=await createGameRenderer($('city'),tile=>{
 if(seasonJumping||dialog.open||photo?.active)return;
 if(refreshCouncil.pick(tile))return;
 lastMiracleTarget={x:tile.x,y:tile.y};
 updateDepthTargetPreview($('miracle-relicAwakening')?.closest('details'));
 if(testMapUpgrade){const b=buildingAt(state,tile.x,tile.y);if(!b){toast('Выбери готовое здание для мгновенного улучшения');return;}const r=instantTestUpgrade(state,buildingKey(b));mutate(r,r.ok?`${buildingDefinition(state,b.type).name}: уровень ${b.level}`:'');return;}
 if(relicControlActive(state)){const b=buildingAt(state,tile.x,tile.y),q=relicQuestView(state);if(q.phase==='carrying'&&b&&['shrine','ziggurat'].includes(b.type))relicUI.deliver(buildingKey(b));else relicUI.move(tile);return;}
 if(selection==='waterpoint'&&waterProjectDraft){confirmWaterProjectPlacement(tile);return;}
 if(selection){const instant=quickBuild&&!testToolsReason(state);const result=build(state,selection,tile.x,tile.y,placementRotation,{instant});if(result.ok){toast(`${buildingDefinition(state,selection).name}: ${instant?'готово':'стройплощадка заложена'}`);save();update();checkDialogs();}else toast(result.reason);return;}
 if(tile.citizenId!==undefined){if(externalGuestView(state)?.id===tile.citizenId||state.externalVisits&&visitorsView(state).some(g=>g.id===tile.citizenId)){showTrade();return;}const person=state.citizens.find(c=>c.id===tile.citizenId);if(person){personDetail(person);return;}}
 if(tile.animalId){toast(({sheep:'Овца',goat:'Коза',gazelle:'Газель',bird:'Птица',jackal:'Шакал',cat:'Животное',mouse:'Мышь'})[tile.animalKind]||'Животное долины');return;}
 const b=buildingAt(state,tile.x,tile.y);
 if(b){inspected={x:b.x,y:b.y};detail(b.type,false,b);return;}
 if(manualGatheringView(state,tile.x,tile.y)){depositDetail(tile.x,tile.y);return;}
 const person=visibleCitizens(state).find(c=>Math.abs(c.x-tile.x)+Math.abs(c.y-tile.y)<1);
 if(person){if(person.visitor)showTrade();else personDetail(person);return;}
 inspected=null;inspectedDeposit=null;$('tile-detail').hidden=true;
 toast(terrain(tile.x,tile.y,state)==='water'?'Вода: рыбачить можно с сухого берега. Мост строится только через реку.':terrain(tile.x,tile.y,state)==='fertile'?'Плодородная земля — здесь можно посадить ячмень.':'Сухая земля — подходит для домов, мастерских и храмов.');
},{initialState:state,translateText:translateGameText});
const seasonVeil=document.createElement('div');seasonVeil.className='season-transition';seasonVeil.hidden=true;seasonVeil.setAttribute('role','status');seasonVeil.setAttribute('aria-live','polite');$('city').parentNode.append(seasonVeil);
document.addEventListener('click',event=>{if(seasonJumping){event.preventDefault();event.stopImmediatePropagation();}},true);
document.addEventListener('keydown',event=>{if(seasonJumping){event.preventDefault();event.stopImmediatePropagation();}},true);
let photoWasPaused=true;
const cityAudio=createCityAudio(text=>toast(text));
// Older story beats can change focus again once the terrain animation ends.
function focusStory(point){
 if(!renderer.landGift)renderer.focusOn(point.x,point.y);
}
const rainPresentation=createRainPresentation($('city').parentNode,{
 focus:focusStory,cue:phase=>cityAudio.cueRain?.(phase)
});
rainPresentation.reset(state);
const earthPresentation=createEarthPresentation($('city').parentNode,{
 focus:focusStory,cue:phase=>cityAudio.cueEarth(phase)
});
earthPresentation.reset(state);
const catchPresentation=createRichCatchPresentation($('city').parentNode,{
 focus:focusStory,cue:phase=>cityAudio.cueCatch(phase),
 project:point=>renderer.ctx?renderer.point(point.x,point.y,0):renderer.projectWindPoint?.(point)
});
catchPresentation.reset(state);
const creatorPresentation=createCreatorPresentation($('city').parentNode,{
 focus:focusStory,cue:phase=>cityAudio.cueEarth(phase==='echo'?'bow':'sheaf')
});
creatorPresentation.reset(state);
const windPresentation=createWindPresentation($('city').parentNode,{
 focus:focusStory,
 project:point=>renderer.ctx?renderer.point(point.x,point.y,5):renderer.projectWindPoint?.(point),
 cue:phase=>cityAudio.cueEarth(phase==='receive'?'bow':'breath')
});
windPresentation.reset(state);
const abundancePresentation=createAbundancePresentation($('city').parentNode,{
 focus:focusStory,
 cue:phase=>cityAudio.cueEarth(phase==='grain'?'bow':'sheaf')
});
abundancePresentation.reset(state);
const sunlightPresentation=createSunlightPresentation($('city').parentNode,{
 focus:focusStory,
 project:point=>{
  const p=renderer.ctx?renderer.point(point.x,point.y,5):renderer.projectWindPoint?.(point);
  return p&&p.x>=0&&p.x<=renderer.w&&p.y>=0&&p.y<=renderer.h?p:null;
 },
 cue:phase=>cityAudio.cueEarth(phase==='beam'?'breath':'bow')
});
sunlightPresentation.reset(state);
const revelationPresentation=createRevelationPresentation($('city').parentNode,{
 focus:focusStory,
 cue:phase=>cityAudio.cueEarth(({first:'sheaf',second:'breath',third:'bow',shadow:'bow',grooves:'breath'})[phase]),
 onAdvice:()=>{if(!dialog.open&&!photo.active&&!relicControlActive(state))showCityOverview();}
});
revelationPresentation.reset(state);
const shapingPresentation=createShapingPresentation($('city').parentNode,{
 focus:focusStory,
 project:point=>{
  const p=renderer.ctx?renderer.point(point.x,point.y,0):renderer.projectWindPoint?.(point);
  return p&&p.x>=0&&p.x<=renderer.w&&p.y>=0&&p.y<=renderer.h?p:null;
 },
 cue:(_kind,phase)=>cityAudio.cueEarth(['bow','breath','sheaf','bow'][phase])
});
shapingPresentation.reset(state);
const arrivalPresentation=createArrivalPresentation($('city').parentNode,{
 opening:s=>!!s.arrivalHospitality&&!arrivalKnowledgeReason(s)&&!s.arrivalGroup&&!!arrivalRoute(s,networkFor(s)),
 onOpening:s=>{s.arrivalHospitality.sceneSeen=true;save();},
 project:house=>{
  const p=renderer.ctx?renderer.point(house.x,house.y,0):renderer.projectWindPoint?.(house);
  return p&&p.x>=0&&p.x<=renderer.w&&p.y>=0&&p.y<=renderer.h?p:null;
 },
 cue:(_kind,phase)=>cityAudio.cueEarth(['breath','bow','sheaf','breath'][phase])
});
const blessingPresentation=createBlessingPresentation($('city').parentNode,{
 approachNetwork:networkFor,
 cue:phase=>cityAudio.cueEarth(phase),focus:focusStory,
 onOpening:s=>{if(s.blessingDiscovery?.openingPending){delete s.blessingDiscovery.openingPending;save();}}
});
blessingPresentation.reset(state);
const peacePresentation=createPeacePresentation($('city').parentNode,{
 ready:s=>!!s.peaceDiscovery&&!peaceKnowledgeReason(s),
 onOpening:s=>{s.peaceDiscovery.sceneSeen=true;save();},
 project:person=>{
  const p=renderer.ctx?renderer.point(person.x,person.y,0):renderer.projectWindPoint?.(person);
  return p&&p.x>=0&&p.x<=renderer.w&&p.y>=0&&p.y<=renderer.h?p:null;
 },
 cue:(_kind,phase)=>cityAudio.cueEarth(['breath','bow','breath'][phase])
});
const starPresentation=createStarPresentation($('city').parentNode,{
 ready:s=>!!s.starObservations&&!starKnowledgeReason(s),
 onOpening:s=>{s.starObservations.sceneSeen=true;save();},
 forecasts:starForecastView,
 project:row=>{
  const p=renderer.ctx?renderer.point(row.x,row.y,0):renderer.projectWindPoint?.(row);
  return p&&p.x>=0&&p.x<=renderer.w&&p.y>=0&&p.y<=renderer.h?p:null;
 },
 cue:(_kind,phase)=>cityAudio.cueEarth(['breath','sheaf','bow','breath'][phase])
});
const depthPresentation=createDepthPresentation($('city').parentNode,{
 eligible:s=>!depthSearchReason(s),
 onOpening:s=>{s.depthSupply.sceneSeen=true;save();},
 project:point=>{
  const p=renderer.ctx?renderer.point(point.x,point.y,0):renderer.projectWindPoint?.(point);
  return p&&p.x>=0&&p.x<=renderer.w&&p.y>=0&&p.y<=renderer.h?p:null;
 },
 cue:(_kind,phase)=>cityAudio.cueEarth(['breath','bow','sheaf','breath'][phase])
});
const landSceneRows=(s,refs)=>landMemoryStories(s)
 .filter(row=>!refs||refs.some(ref=>ref.kind===row.kind&&ref.citizenId===row.citizenId))
 .map(row=>({...row,name:displayName(s,row.citizenId)}));
const landPresentation=createLandPresentation($('city').parentNode,{
 openingStories:s=>landSceneRows(s),
 onOpening:s=>{s.landMemorySceneSeen=true;save();},
 project:point=>{
  const p=renderer.ctx?renderer.point(point.x,point.y,0):renderer.projectWindPoint?.(point);
  return p&&p.x>=0&&p.x<=renderer.w&&p.y>=0&&p.y<=renderer.h?p:null;
 },
 cue:(_kind,phase)=>cityAudio.cueEarth(['bow','breath','sheaf','bow'][phase])
});
const inannaGateFor=s=>s.buildings.find(b=>b.type==='ishtarGate'&&isOperational(b));
const inannaPresentation=createInannaPresentation($('city').parentNode,{
 openingGate:inannaGateFor,
 onOpening:s=>{s.inannaSceneSeen=true;save();},
 project:point=>{
  const p=renderer.ctx?renderer.point(point.x,point.y,0):renderer.projectWindPoint?.(point);
  return p&&p.x>=0&&p.x<=renderer.w&&p.y>=0&&p.y<=renderer.h?p:null;
 },
 cue:(_kind,phase)=>cityAudio.cueEarth(['bow','breath','sheaf','bow'][phase])
});
const miracleStories=[
 rainPresentation,earthPresentation,catchPresentation,creatorPresentation,windPresentation,
 abundancePresentation,sunlightPresentation,revelationPresentation,shapingPresentation,arrivalPresentation,
 blessingPresentation,peacePresentation,starPresentation,depthPresentation,landPresentation,inannaPresentation
];
const photo=createPhotoMode({renderer,canvas:$('city'),getState:()=>state,onEnter:()=>{citySimulation.cancel();photoWasPaused=paused;paused=true;renderer.photoMode=true;},onExit:()=>{renderer.photoMode=false;paused=photoWasPaused;update();},onMessage:text=>toast(text)});
const relicUI=createRelicControls({root:$('city').parentNode,getState:()=>state,renderer,getPaused:()=>paused,onMessage:text=>toast(text),onChange:text=>{toast(text);save();update();checkDialogs();},onPause:()=>{resetFrameClock();paused=!paused;save();update();},onStart:()=>{if(dialog.open)closeDialog();paused=false;setSpeed(1);selection=null;inspected=null;inspectedPerson=null;inspectedDeposit=null;roadMode=false;renderer.setRoadMode(false);resetRoadDraw();$('tile-detail').hidden=true;const c=state.citizens.find(c=>c.id===relicQuestView(state)?.actorId);if(c)renderer.focusOn(c.x,c.y);}});
// Capture before all city handlers: only the quest, camera, sound and pause remain.
document.addEventListener('click',event=>{if(!relicControlActive(state))return;const target=event.target;if(target.closest?.('.relic-hud,.game3d-options,.panel-controls,.event-pause-setting,.uruk-menu-settings > summary,[data-uruk-action="menu"],[data-uruk-close]')||['city','pause','toggle-sound','zoom-out','zoom-in','home','overview'].includes(target.id))return;event.preventDefault();event.stopImmediatePropagation();toast('Ты ведёшь избранного: городские команды закрыты до возвращения.');},true);

createPanelControls({onResize:()=>renderer.resize()});
const modeBadge=document.createElement('span');modeBadge.className='game-mode-label';document.querySelector('.game3d-options,.panel-dock')?.append(modeBadge);
const godhoodUI=createGodhoodControls({root:$('city').parentNode,getState:()=>state,onNamelessEnding:showNamelessEnding,onNamelessNew:askReset,onSign:()=>{const r=beginFirstSign(state);if(mutate(r,r.recovery?'Житель откликнулся и идёт к месту знака':'Человек услышал зов и идёт к источнику')){paused=false;const c=state.citizens.find(c=>c.id===r.citizenId);if(c)renderer.focusOn(c.x,c.y);save();update();}},onWaterHelp:(helper,recipient)=>{const r=beginFirstWaterHelp(state,helper,recipient);if(mutate(r,'Житель отправился за водой для соседей')){paused=false;const c=state.citizens.find(c=>c.id===helper);if(c)renderer.focusOn(c.x,c.y);save();update();}},onInspire:id=>{const r=inspireCitizen(state,id,'builder');mutate(r,r.success?'Первый строитель вдохновлён. Заложи простой двор: после двух завершённых работ он достигнет II уровня.':'Вдохновение не удалось');},onFocus:()=>{const c=state.citizens.find(c=>c.id===state.godhood?.witnessId);if(c)renderer.focusOn(c.x,c.y);},onBuild:type=>{if(type==='fishing')showFishingSites();else if(selection!==type)choose(type);},onWork:()=>showCityOverview('workshops'),onRelics:()=>showRelicIntro(),onFisher:id=>{const r=inspireCitizen(state,id,'fisher');mutate(r,r.success?'Рыбак принял призвание. Дождись его подношения у хранилища.':'Вдохновение пока не принято · вера потрачена');},onCat:()=>{const el=$('miracle-cat'),details=el?.closest('details');if(details){if(document.body.dataset.urukPanel!=='miracles')urukUI?.open('miracles');details.open=true;details.scrollIntoView({block:'nearest'});el.focus();}},onCatFocus:()=>{const p=state.catDiscovery?.trace;if(p)renderer.focusOn(p.x,p.y);}});
const resident=value=>residentLinkHTML(state,value);
bindResidentLinks(document,{getState:()=>state,onLiving:c=>{if(dialog.open)closeDialog();renderer.focusOn(c.x,c.y);personDetail(c);},onArchived:id=>showLifeAnalytics(id)});
function toast(text){setHTML($('toast'),residentTextHTML(state,text));$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),3500);}
function markSaved(backend){
 autosaveStatus=`Автосохранение завершено (${backend}).`;savesUI?.refreshAutosave();
 storageOK=true;$('save-status').textContent='●  Сохранено';
 $('save-status').title=`Город, жители и грузы сохранены в этом браузере (${backend})`;
}
async function save(checkpoint=false){
 if(switchingCity)return false;
 if(!checkpoint)citySimulation.command();
 const revision=++saveRevision,backup=legacyRaw;
 autosaveStatus='Идёт автосохранение…';savesUI?.refreshAutosave();
 try{
  const backend=await autosave.write(encode(state),backup);
  if(revision===saveRevision){
   if(legacyRaw===backup)legacyRaw=null;
   markSaved(backend);
  }
  return true;
 }catch{
  if(revision===saveRevision){
   if(storageOK)toast('Не удалось сохранить город в браузере. Скачай текущий город в меню «Сохранения».');
   autosaveStatus='Автосохранение не удалось. Скачай текущий город.';savesUI?.refreshAutosave();
   storageOK=false;$('save-status').textContent='○  Без сохранения';$('save-status').title='Последние изменения не записаны';
  }
  return false;
 }
}
const roles=PROFESSION_NAMES;
const phases={toCollectCart:'Идёт во двор за тележкой',toReturnCart:'Возвращает тележку во двор',toEveningGame:'Идёт к соседям на игру',eveningGuest:'В гостях у соседей',toManualGathering:'Идёт к залежи за сырьём',manualGathering:'Медленно собирает сырьё вручную',awakening:'Идёт к источнику: первый знак бога',toWorkshop:'Несёт добытое сырьё в свой двор',waterTrip:'Несёт воду / набирает у берега',toClothesSupply:'Забирает одежду со склада',toClothesHome:'Несёт одежду семье',toCraftSupply:'Идёт за сырьём на склад',toDistrictSupply:'Идёт за грузом на склад',toDistrictStore:'Перевозит между складами',toSchool:'Идёт учиться в храм',studying:'Учится в храме',home:'Дома',resting:'Дома · груз сохранён до утра',toHealer:'Идёт к лекарю',treatment:'Лечится в доме лекаря',toRest:'Идёт домой с грузом',toWork:'Идёт на работу',working:'Собирает ресурс',toStore:'Несёт груз на склад',returnWork:'Возвращается к работе',toHome:'Возвращается домой',blocked:'Нет доступного пути',toSupply:'Идёт за материалами',toSite:'Идёт на стройку',constructing:'Возводит здание',waiting:'Ждёт материалы',unloading:'Ждёт свободного места на складе',toMarket:'Идёт за покупками на рынок',toSaleSupply:'Забирает проданное со склада',toSaleMarket:'Несёт проданный груз в караван',toPantrySupply:'Идёт за едой для семьи',toPantryHome:'Несёт еду домой',playing:'Играет у дома'};
const label=resourceLabel;
function costs(cost,available=true,showStock=true){return `<div class="cost-list">${Object.entries(cost).filter(([k,v])=>RESOURCE_NAMES[k]&&v>0).map(([k,v])=>`<span class="cost-row ${available&&state.resources[k]<v?'shortage':''}">${resourceIcon(k)}<span>${label(k)} — <b>${rounded(v)}</b>${k==='prestige'?' <em>требование, не расходуется</em>':''}${available&&showStock?`<small>есть ${rounded(state.resources[k])}${state.resources[k]<v?` · не хватает ${rounded(v-state.resources[k])}`:''}</small>`:''}</span></span>`).join('')||'<small>Нет возврата ресурсов</small>'}</div>`;}
function priorityControl(b){return `<label class="control-label">${b.construction.routeOrder===undefined?'Приоритет':'Приоритет маршрута'} <select data-priority="${b.x},${b.y}" aria-label="Приоритет: ${entityName(b)}, ${b.x}, ${b.y}">${[[2,'Высокий'],[1,'Обычный'],[0,'Низкий']].map(([v,n])=>`<option value="${v}" ${(b.construction.priority??1)===v?'selected':''}>${n}</option>`).join('')}</select></label>`;}
function familyDetails(c){const stage={child:'Ребёнок',adult:'Взрослый',elder:'Пожилой'}[lifeStage(c)],children=state.citizens.filter(p=>p.parents?.includes(c.id));return `${stage} · ${rounded(c.age)} лет · поколение ${c.generation}${c.partner!==null?`<br>Супруг(а): ${resident(c.partner)}${state.citizens.some(p=>p.id===c.partner)?'':' · в памяти семьи'}`:''}${c.parents?.length?`<br>Родители: ${c.parents.map(id=>`${resident(id)}${state.citizens.some(p=>p.id===id)?'':state.lifeAnalytics?.people.some(p=>p.id===id&&p.diedTick!==null)?' †':' · запись не сохранилась'}`).join(', ')}`:''}${children.length?`<br>Дети: ${children.map(p=>resident(p)).join(', ')}`:''}`;}
function medicalReadout(c){if(!c.medicine)return '';const level=medicalLevel(c);return level?`<small class="role-help">Лекарь · уровень ${level}/5 · мастерство ×${healingSpeed(c).toFixed(2)}<br>Лечение до ${healingQuality(c)}% · экономия припасов ${Math.round((1-healingCost(c))*100)}%<br>${level>=5?'Высшее мастерство':`Следующий уровень в новом году ${c.medicine.practice>0?'· практика получена':'· нужна практика лечения'}`}</small>`:`<small class="role-help">Ученик лекаря · обучение ${Math.floor(c.medicine.study/STUDY_SECONDS*100)}%<br>${!canWork(c)?'Начнёт учиться с 16 лет':c.school?'Дневное обучение в храме':'Нужен доступный храм и свободные руки'} · курс ${STUDY_SECONDS} с в храме</small>`;}
function roleControl(c,{showReason=false}={}){const role=selectedProfession(c,desiredRoles.get(c.id),state),reason=inspirationReason(state,c.id,role),chance=Math.round(inspirationSuccessChance(state,c,role)*100),consent=builderConsent(state,c,role);return `<div class="inspiration-controls"><label class="control-label">Профессия для вдохновения <select data-role="${c.id}" aria-label="Желаемая профессия: ${displayName(state,c.id)}">${professionOptionsHTML(role,{lawmaker:!!state.civicOrder})}</select></label><button class="inspire-button" data-inspire="${c.id}" ${reason?'disabled':''} title="${reason||`${chance}% успеха. Цена попытки · ${inspirationPriceLabel(state,c)}`}">Вдохновить · ${inspirationPriceLabel(state,c)}</button><small>${consent||`Шанс ${chance}%`} · ${canWork(c)?`сейчас: ${citizenProfessionName(c)}`:'работа с 16 лет'}${c.pendingRole?` · ${roles[c.pendingRole]} после доставки`:''}${c.calling&&c.calling!=='auto'?`<br>Призвание: ${roles[c.calling]}${c.calling==='lawmaker'?' · может записать свод законов':' · +20% в этой работе'}${c.futureRole?' · когда вырастет':''}`:''}</small>${showReason&&reason?`<small class="map-card-action-reason">${esc(reason)}</small>`:''}${residentCareerHTML(state,c)}${c.apprenticeship?`<small class="resident-career">${tr('Храмовая школа','Temple school')} · ${esc(roles[c.apprenticeship.craft])} · +10% ${tr('с 16 лет','from age 16')}<br>${tr('Мастер','Teacher')} · ${esc(displayName(state,c.apprenticeship.teacher))}</small>`:''}${medicalReadout(c)}${workplaceControl(c)}</div>`;}

const watchLabel={night:'Ночной караул',day:'Дневной караул'};
const watchHours=shift=>[WATCH_SHIFTS[shift].open,WATCH_SHIFTS[shift].close].map(hour=>`${String(Math.floor(hour)).padStart(2,'0')}:${String(Math.round(hour%1*60)).padStart(2,'0')}`).join('–');
function guardActivity(c){
 if(!c.guardPost||c.work!==c.guardPost)return '';
 const shift=watchShift(state,c);
 if(shift&&watchOnDuty(state,c,shift))return shift==='night'?'Обходит квартал с факелом':'Дежурит в караульном дворе';
 if(c.phase==='working'&&!shift)return 'Охраняет запасы';
 return c.phase==='toWork'?(shift?'Идёт в караульный двор':'Идёт к складу на пост'):'';
}
function workplaceControl(c){
 if(!canWork(c))return '';
 const shift=watchShift(state,c);
 const workplaces=state.buildings.filter(b=>(!b.construction||b.construction.kind==='upgrade')&&hasWorkplace(b.type));
 const guardPosts=state.buildings.filter(b=>guardCapacity(b.type)&&isOperational(b));
 const hint=shift?`${watchLabel[shift]} · ${watchHours(shift)}`:c.guardPost?'Сторож: защита только на посту, ночью отдыхает дома.':c.workplace?'Закреплён: не уходит на стройки. Груз сначала доставит.':'Автоматическое распределение по свободным работам.';
 return `<label class="control-label">Постоянное место <select data-workplace="${c.id}" aria-label="Рабочее место: ${esc(displayName(state,c.id))}"><option value="">Авто · свободный работник</option>${workplaces.map(b=>`<option value="${buildingKey(b)}" ${c.workplace===buildingKey(b)?'selected':''}>${buildingDefinition(state,b.type).name} · ${b.x}, ${b.y}</option>`).join('')}${guardPosts.map(b=>`<option value="guard:${buildingKey(b)}" ${c.guardPost===buildingKey(b)?'selected':''}>${b.type==='watchHouse'?'Караул':'Сторож'} · ${buildingDefinition(state,b.type).name} ${b.x}, ${b.y}</option>`).join('')}</select></label><small>${hint}</small>`;
}
const staffingDrafts=new WeakMap();
function staffDraft(key){let drafts=staffingDrafts.get(state);if(!drafts){drafts=new Map();staffingDrafts.set(state,drafts);}if(!drafts.has(key))drafts.set(key,{});return drafts.get(key);}
function staffingControl(b){return renderStaffing(state,b,staffDraft(buildingKey(b)));}
function sealedContractHTML(q){
 const seal=q.seal;
 if(!seal)return '';
 const sale=state.trade.sales.find(order=>order.id===q.saleId);
 const delivery=state.trade.deliveries.find(order=>order.id===q.deliveryId);
 return `<p data-trade-seal><b>Печать · договор № ${q.visit}</b> · ${esc(q.partner)}<br>Ткань у купцов ${foodAmount(sale.loaded)} · ${delivery?`принято городом ${foodAmount(delivery.delivered)} · ${label(delivery.resource)}`:'поставки городу не было'}<br>${resident(seal.author)} · амбар ${esc(seal.archive)} · день ${Math.floor(seal.writtenAt/60)+1}, ${clockText(seal.writtenAt)}</p>`;
}
function stockAccountControl(b){
 if(b.type!=='granary')return '';
 const account=b.stockAccount,archive=b.receiptArchive;
 const amounts=account&&Object.entries(account.stock).filter(([,amount])=>amount>0).map(([resource,amount])=>`${label(resource)} · ${rounded(amount)}`).join(' · ');
 const snapshot=account?`<h4>Последняя табличка учёта</h4><p>${amounts||'Склад был пуст'}</p><small>${esc(displayName(state,account.author))} · год ${account.year} · ${MONTH_NAMES[account.month]} · день ${account.day} · ${clockText(account.simTime)}. Остаток на момент записи.</small>`:'<h4>Табличка учёта</h4><small>Закрепи писца в амбаре. Он запишет остатки, когда обработает ожидающие доставки.</small>';
 const receipts=archive?`<details data-granary-receipts><summary>Квитанции амбара · ${archive.tablets.length} записей</summary><p>Ожидают записи: ${archive.pending.length}. Одна квитанция или сверка архива занимает 12 секунд работы писца.</p>${archive.reading?`<p>${resident(archive.reading.author)} сверил табличку № ${archive.reading.tablet} предыдущего писца.</p>`:''}<ol>${[...archive.tablets].reverse().map(t=>`<li>№ ${t.id} · ${esc(cargoAmount(t.cargo))}<br>Доставил ${resident(t.carrier)} · день ${Math.floor(t.arrivedAt/60)+1}, ${clockText(t.arrivedAt)}<br>Записал ${resident(t.author)} · день ${Math.floor(t.writtenAt/60)+1}, ${clockText(t.writtenAt)}</li>`).join('')}</ol></details>`:'';
 const seals=(state.tradeContracts||[]).filter(q=>q.seal?.archive===buildingKey(b)).slice(-8).reverse().map(sealedContractHTML).join('');
 return `<section class="staffing-panel">${b.threshingYard&&!account?'':snapshot}${receipts}${seals?'<h4>Печати договоров по этому адресу</h4>'+seals:''}</section>`;
}

function guardControl(b){
 const limit=guardCapacity(b.type);
 if(!limit)return '';
 const key=buildingKey(b),watch=b.type==='watchHouse',guards=state.citizens.filter(c=>c.guardPost===key);
 const role=watch?'караульного':'сторожа',candidateOptions=state.citizens.filter(c=>canWork(c)&&!c.selfCalling&&['auto','production'].includes(c.role)&&c.guardPost!==key)
  .map(c=>`<option value="${c.id}">${esc(displayName(state,c.id))}${c.workplace||c.guardPost?' · сменит работу':''}</option>`).join('');
 const assign=guards.length<limit?`<label class="control-label">Назначить ${role} <select data-guard-building="${key}" data-guard-role="${role}" aria-label="Назначить ${role}"${candidateOptions?'':' disabled'}><option value="">${candidateOptions?'Выбрать взрослого':'Нет подходящих жителей'}</option>${candidateOptions}</select></label>`:'';
 const row=(c,label)=>`<p>${c?`${resident(c)} · ${label} <button type="button" data-release-guard="${c.id}" data-guard-role="${role}" aria-label="Освободить ${role}: ${esc(displayName(state,c.id))}">Освободить</button>`:label}</p>`;
 if(watch){
  const byShift=new Map(guards.map(c=>[watchShift(state,c),c]));
  const shifts=['night','day'].map(shift=>{
   const c=byShift.get(shift),status=c?(watchOnDuty(state,c,shift)?'на службе':'вне поста'):'место свободно';
   return row(c,`${watchLabel[shift]} · ${watchHours(shift)} · ${status}`);
  }).join('');
  return `<section class="staffing-panel watch-panel" data-watch-staffing><h4>Караул · ${guards.length}/${limit}</h4>${shifts}${assign}<small>Караульные защищают близкие доступные склады от кражи. При переводе житель сначала доставит груз.</small></section>`;
 }
 return `<section class="staffing-panel pest-panel"><h4>Защита запасов</h4><p>${pestReport(state,key)}</p>${state.buffs.inannaProtection>0?`<p>Покров Инанны · потери от мышей вдвое ниже · ${state.buffs.inannaProtection} сез.</p>`:''}${guards.map(c=>row(c,'сторож')).join('')}${assign}<small>Сторож занимает одного жителя, ест дома и отдыхает ночью. Сторож прогоняет мышей и уменьшает потери запасов. Потери относятся к запасам этого склада; дома и грузы защищены.</small></section>`;
}

function votivePanel(b){
 if(!isStrictSumer(state)||!isVotiveTemple(b))return '';
 const key=buildingKey(b),{reason,sources,donors}=votiveOptions(state,key);
 const keeper=state.citizens.find(c=>isMemoryKeeper(c,key));
 const items=templeOfferings(state,key).map(v=>{
  const job=state.district.jobs.find(q=>q.id===v.id);
  const status=v.receivedTick!==null?'В храмовой кладовой':job.cancelled?'Отменено':job.remaining?'Зарезервирован':'Несут в храм';
  const memory=v.memory?`<small>Записал хранитель ${esc(v.memory.keeperName)}.</small>`:'';
  const kitchen=v.feastTick!==undefined?' · Угощение состоялось':state.festival?.dedicationId===v.id?' · Угощение готовится':
   v.memory?` <button type="button" data-dedication-feast="${v.id}">Заказать угощение</button>`:'';
  return `<li>Сосуд №${v.id} · ${esc(v.donorName)} · ${v.visitorKind?'паломник, путь через двор':'склад'} ${esc(v.source)} · ${status} ${memory}${kitchen}</li>`;
 }).join('');
 return `<section class="staffing-panel"><h4>Именные посвящения</h4>
  <p>Хранитель памяти · ${keeper?resident(keeper):'назначь вдохновлённого жреца на работу в этом храме'}.</p>
  <p>Угощение требует 12 еды, 6 пива и 15 престижа. Посвящённый сосуд хранится в кладовой.</p>
  ${items?`<ul>${items}</ul>`:'<p>В кладовой пока нет именных сосудов.</p>'}
  ${reason?`<small>${esc(reason)}</small>`:`<form data-votive-temple="${key}">
   <label>Даритель <select name="donor">${donors.map(c=>`<option value="${c.id}">${esc(displayName(state,c.id))}</option>`).join('')}</select></label>
   <label>Склад сосуда <select name="source">${sources.map(store=>`<option value="${buildingKey(store)}">${esc(entityName(store))} · ${buildingKey(store)}</option>`).join('')}</select></label>
   <button>Посвятить сосуд</button></form>`}</section>`;
}
function siteStatus(b){const q=b.construction,p=constructionProgress(b),people=state.citizens.filter(c=>c.site===buildingKey(b)),pair=builderTeachingPair(state,people.filter(c=>c.siteDuty==='builder'&&c.phase==='constructing'));return `<div class="site-progress"><span>${p.stage} · ${Math.floor(p.ratio*100)}%</span><progress max="1" value="${p.ratio}" aria-label="Готовность стройки"></progress></div><div class="material-table"><span>Материал</span><span>Нужно</span><span>Доставлено</span><span>В пути</span>${Object.entries(q.required).filter(([,v])=>v>0).map(([k,v])=>`<span class="material-name">${resourceIcon(k)}${label(k)}</span><span>${rounded(v)}</span><span>${rounded(q.delivered[k]||0)}</span><span>${rounded(people.reduce((n,c)=>n+(c.buildCargo?.[k]||0),0))}</span>`).join('')}</div><small class="site-workers">${people.length?people.map(c=>`${resident(c)} · ${c.siteDuty==='carrier'?'носильщик':'строитель'}`).join(' · '):'Ожидание: нет свободных работников или доступного пути.'}</small>${pair?`<p class="site-apprenticeship">${resident(pair.mentor)} обучает ${resident(pair.pupil)} · часть труда уходит на обучение.</p>`:''}${q.revelationTraining?.map(row=>`<p>Свидетельства стройки · ${resident(row.citizenId)} · ${row.pupils.length} из 2 учеников.</p>`).join('')||''}`;}
function mutate(result,message){if(!result.ok){toast(result.reason||'Действие недоступно');return false;}save();update();toast(message);return true;}
function bindManagement(root){
 root.querySelectorAll('[data-vital-home]').forEach(el=>el.onclick=()=>openVitalHome(el.dataset.vitalHome,el.dataset.vitalTab,Number(el.dataset.vitalResident)));
 for(const button of root.querySelectorAll('[data-dedication-feast]'))button.onclick=()=>{
  const result=orderFestival(state,{dedicationId:Number(button.dataset.dedicationFeast)});
  if(mutate(result,result.warning||'Храмовая кухня заказала угощение')){paused=false;save();showFestival();}
 };
 const votive=root.querySelector('[data-votive-temple]');
 if(votive)votive.onsubmit=e=>{e.preventDefault();const {source,donor}=votive.elements;
  if(mutate(orderVotive(state,votive.dataset.votiveTemple,source.value,Number(donor.value)),'Сосуд зарезервирован. Носильщик отнесёт его в храм.')){
   document.activeElement?.blur();updateDetail();
  }
 };
 bindFoodPlan(root);root.querySelectorAll('[data-open-food-plan]').forEach(el=>el.onclick=showSupply);
 root.querySelectorAll('[data-guard-building]').forEach(el=>el.onchange=()=>{if(el.value!=='')mutate(assignGuard(state,Number(el.value),el.dataset.guardBuilding),`Назначение ${el.dataset.guardRole} сохранено · груз будет доставлен`);el.blur();updateDetail();});
 root.querySelectorAll('[data-release-guard]').forEach(el=>el.onclick=()=>{mutate(assignGuard(state,Number(el.dataset.releaseGuard),''),`Назначение ${el.dataset.guardRole} снято`);el.blur();updateDetail();});
 root.querySelectorAll('[data-workplace]').forEach(el=>el.onchange=()=>{mutate(el.value.startsWith('guard:')?assignGuard(state,Number(el.dataset.workplace),el.value.slice(6)):assignWorkplace(state,Number(el.dataset.workplace),el.value),'Постоянное место обновлено');el.blur();if(modalKind==='residents')renderManagement();else personDetail(state.citizens.find(c=>c.id===Number(el.dataset.workplace)));});
 root.querySelectorAll('[data-pin-building]').forEach(el=>el.onchange=()=>{const id=Number(el.value),key=el.dataset.pinBuilding,selected=el.value!=='';el.blur();if(selected){const result=assignWorkplace(state,id,key);if(result.ok)Object.assign(staffDraft(key),{citizenId:id,profession:undefined,open:true});mutate(result,'Житель закреплён за зданием');}updateDetail();});
 root.querySelectorAll('.staff-preparation').forEach(el=>el.ontoggle=()=>{if(el.isConnected)staffDraft(el.querySelector('[data-staff-person]').dataset.staffPerson).open=el.open;});
 const editStaff=(el,key,patch,selector)=>{Object.assign(staffDraft(key),patch);el.blur();updateDetail();root.querySelector(selector)?.focus({preventScroll:true});};
 root.querySelectorAll('[data-staff-person]').forEach(el=>el.onchange=()=>editStaff(el,el.dataset.staffPerson,{citizenId:el.value?Number(el.value.slice('resident-'.length)):null,profession:undefined},'[data-staff-person]'));
 root.querySelectorAll('[data-staff-profession]').forEach(el=>el.onchange=()=>editStaff(el,el.dataset.staffProfession,{profession:el.value},'[data-staff-profession]'));
 root.querySelectorAll('[data-staff-inspire]').forEach(el=>el.onclick=()=>{const draft=staffDraft(el.dataset.staffInspire),profession=el.closest('.staff-preparation').querySelector('[data-staff-profession]').value;el.blur();const result=inspireCitizen(state,draft.citizenId,profession);mutate(result,result.success?'Призвание открыто · текущий груз сохранён':'Вдохновение пока не пришло');updateDetail();});
 root.querySelectorAll('[data-staff-assign]').forEach(el=>el.onclick=()=>{const key=el.dataset.staffAssign;el.blur();mutate(assignWorkplace(state,staffDraft(key).citizenId,key),'Житель закреплён за зданием');updateDetail();});
 root.querySelectorAll('[data-release-worker]').forEach(el=>el.onclick=()=>{mutate(assignWorkplace(state,Number(el.dataset.releaseWorker),''),'Житель вернулся к автоматическому распределению');el.blur();updateDetail();});
 root.querySelectorAll('[data-priority]').forEach(el=>el.onchange=()=>{const [x,y]=el.dataset.priority.split(',').map(Number);mutate(setPriority(state,x,y,Number(el.value)),'Приоритет стройки изменён');});
 root.querySelectorAll('[data-role]').forEach(el=>el.onchange=()=>{desiredRoles.set(Number(el.dataset.role),el.value);const c=state.citizens.find(c=>c.id===Number(el.dataset.role));el.blur();if(modalKind==='residents')renderManagement();else personDetail(c);});
 root.querySelectorAll('[data-inspire]').forEach(el=>el.onclick=()=>{const c=state.citizens.find(c=>c.id===Number(el.dataset.inspire));const result=inspireCitizen(state,c.id,selectedProfession(c,desiredRoles.get(c.id),state));mutate(result,result.success?`${displayName(state,c.id)} принял вдохновение.`:`${displayName(state,c.id)} отклонил вдохновение.`);el.blur();if(modalKind==='residents')renderManagement();else personDetail(c);});
 root.querySelectorAll('[data-inspect]').forEach(el=>el.onclick=event=>{event?.preventDefault();const [x,y]=el.dataset.inspect.split(',').map(Number),b=entityAt(x,y);closeDialog();selection=null;document.body.classList.remove('is-building');for(const card of document.querySelectorAll('.building-card')){card.classList.remove('selected');card.setAttribute('aria-pressed','false');}$('map-hint').textContent='Перетаскивание — карта · колесо — масштаб · клик — выбор';inspected={x,y};if(b.type==='road')roadDetail(b);else detail(b.type,false,b);});
 root.querySelectorAll('[data-cancel]').forEach(el=>el.onclick=()=>{const [x,y]=el.dataset.cancel.split(',').map(Number);confirmRemoval(entityAt(x,y),false);});
}

function roadDetail(road){inspectedPerson=null;inspectedDeposit=null;inspected={x:road.x,y:road.y,roadMark:{id:road.id,level:levelOf(road),order:road.construction?.order}};$('tile-detail').hidden=false;$('tile-detail').innerHTML=`<button class="detail-close" aria-label="Закрыть описание">×</button><span class="eyebrow">ДОРОЖНАЯ СЕТЬ</span><h3>Участок дороги</h3><p>Материалы принесут носильщики, покрытие уложат строители. Пока работы идут, участок открыт на прежнем уровне.</p><strong></strong><div id="building-controls"></div>`;$('tile-detail').querySelector('.detail-close').onclick=()=>{leaveRoadEditor();inspected=null;$('tile-detail').hidden=true;};updateRoadDetail(road);}
function floodRepairControl(b){
 const road=b.type==='road';
 return `<p>${road?'Размытое покрытие · скорость на 20% ниже обычной.':'Сырые стены · жильцы теряют 4 настроения при каждой смене сезона.'}</p><h4>Ремонт</h4>${costs(floodRepairCost(b))}<button class="upgrade-button" id="repair-flood-damage">Заказать ремонт</button>`;
}
function bindFloodRepair(b){
 const button=$('repair-flood-damage');
 if(button)button.onclick=()=>{
  if(mutate(repairFloodDamage(state,b),'Ремонт заказан')){
   if(b.type==='road')roadDetail(b);else detail(b.type,false,b);
  }
 };
}
function updateRoadDetail(road){const q=road.construction,level=levelOf(road),price=roadUpgradeCost(road);
 const mark=inspected?.roadMark;
 if(mark&&(mark.level!==level||mark.order!==q?.order))leaveRoadEditor();
 $('tile-detail').querySelector('strong').textContent=`Уровень ${level} / 3 · скорость ${road.floodDamage?Math.round(((1+(level-1)*.2)*.8-1)*100):`+${(level-1)*20}`}%`;if($('building-controls').contains(document.activeElement))return;$('building-controls').innerHTML=q?`${siteStatus(road)}${priorityControl(road)}<button class="management-button danger" data-cancel="${road.x},${road.y}">${q.kind==='boat'?'Отменить постройку лодки':q.kind==='repair'?'Отменить ремонт':'Отменить улучшение'}</button>`:road.floodDamage?floodRepairControl(road):level>=3?'<p>Кирпичная мостовая · максимальный уровень</p>':`<h4>Улучшение до ${level+1} · скорость +${level*20}%</h4>${costs(price)}<button class="upgrade-button" id="upgrade-road">Улучшить участок</button>`;$('building-controls').insertAdjacentHTML('beforeend',`<button id="route-start">Начало маршрута отсюда</button>${q?.routeOrder!==undefined?'<button id="cancel-route-order" class="danger">Отменить оставшийся маршрут</button>':''}`);$('route-start').onclick=()=>{routeFrom=road.id;routeTo=null;roadMode=true;renderer.setRoadMode(true);$('open-roads').setAttribute('aria-pressed','true');toast('Выбери конечный участок дороги');};if($('cancel-route-order'))$('cancel-route-order').onclick=()=>mutate(cancelRoadRoute(state,q.routeOrder,q),'Незавершённая часть маршрута отменена');bindManagement($('building-controls'));bindFloodRepair(road);if($('upgrade-road'))$('upgrade-road').onclick=()=>{const result=upgradeRoad(state,road);if(result.ok){leaveRoadEditor();$('upgrade-road').blur();}mutate(result,'Работы на дороге начаты');};}

function resetRoadDraw(){renderer.plannedRoads=null;roadDrawFrom=null;roadDrawTo=null;renderer.roadDrawMode=false;$('lay-roads').setAttribute('aria-pressed','false');}
function drawRoadPoint(point){
 inspectedDeposit=null;
 if(dialog.open)return;
 if(!roadDrawFrom||roadDrawTo){roadDrawFrom={x:point.x,y:point.y};roadDrawTo=null;renderer.plannedRoads=null;toast('Начало выбрано. Выбери конец дороги');$('map-hint').textContent='Выбери конец дороги · путь по границам клеток';return;}
 roadDrawTo={x:point.x,y:point.y};const plan=planNewRoad(state,roadDrawFrom,roadDrawTo);renderer.plannedRoads=plan.roads;inspected=null;$('tile-detail').hidden=false;$('tile-detail').innerHTML=`<button class="detail-close" aria-label="Закрыть описание">×</button><span class="eyebrow">ТВОЯ УЛИЦА</span><h3>Проложить дорогу</h3><p>От ${roadDrawFrom.x}, ${roadDrawFrom.y} до ${roadDrawTo.x}, ${roadDrawTo.y}. Путь идёт по границам клеток, обходит воду. Ровная грунтовая улица бесплатна и останется, даже если по ней перестанут ходить. Тропинки появляются от шагов и со временем исчезают. Улицу можно улучшить.</p><strong>${plan.reason||`Новых участков: ${plan.roads.length}`}</strong><button id="confirm-road" class="upgrade-button" ${plan.reason?'disabled':''}>Проложить маршрут</button><button id="cancel-road-draw">Отменить</button>`;
 const cancel=()=>{renderer.plannedRoads=null;roadDrawFrom=null;roadDrawTo=null;$('tile-detail').hidden=true;};$('tile-detail').querySelector('.detail-close').onclick=cancel;$('cancel-road-draw').onclick=cancel;
 $('confirm-road').onclick=()=>{const r=layRoad(state,roadDrawFrom,roadDrawTo);if(mutate(r,`Проложено участков: ${r.count||0}`)){cancel();$('map-hint').textContent='Выбери начало следующей дороги · Escape — выйти';}};
}
function clearRoadRoute(){
 resetRoadDraw();routeFrom=null;routeTo=null;routeCache=null;renderer.routeRoads=null;
 if(inspected?.roadMark)delete inspected.roadMark;
}
function leaveRoadEditor(){
 clearRoadRoute();roadMode=false;renderer.setRoadMode(false);
 $('open-roads').setAttribute('aria-pressed','false');$('map-hint').textContent='Выбери здание или жителя';
}
function renderRoadRoute(){
 inspectedDeposit=null;
 const signature=JSON.stringify([routeFrom,routeTo,routeTarget,state.roads.map(r=>[r.id,r.level,r.construction?.target]),state.buildings.map(b=>[b.type,b.x,b.y,b.construction?.kind]),state.resources.clay,state.resources.reed,state.resources.stone,!!state.funeral,!!state.event,state.lost]);
 if(routeCache?.signature!==signature)routeCache={signature,plan:planRoadRoute(state,routeFrom,routeTo,routeTarget)};
 const plan=routeCache.plan;renderer.routeRoads=new Set(plan.roads.map(r=>r.id));const panel=$('tile-detail');panel.hidden=false;if(panel.contains(document.activeElement))return;
 setHTML(panel,`<button class="detail-close" id="close-route" aria-label="Закрыть маршрут">×</button><span class="eyebrow">ДОРОЖНЫЙ МАРШРУТ</span><h3>Улучшить путь</h3><p>Начало и конец выбраны. Можно выбрать другой конец на карте. Мосты сохраняются; готовые и уже заказанные участки пропускаются.</p><label>Покрытие <select id="route-level"><option value="2" ${routeTarget===2?'selected':''}>II · скорость +20%</option><option value="3" ${routeTarget===3?'selected':''}>III · скорость +40%</option></select></label><p>Участков на пути: ${plan.roads.length} · новых работ: ${plan.pending.length}</p>${Object.keys(plan.cost).length?costs(plan.cost):'<small>Новых затрат нет</small>'}<button id="order-route" ${plan.reason?'disabled':''}>Заказать весь маршрут</button><small>${esc(plan.reason||'Материалы резервируются целиком; жители доставят их и уложат покрытие.')}</small>`);
 $('close-route').onclick=()=>{leaveRoadEditor();panel.hidden=true;};$('route-level').onchange=e=>{routeTarget=Number(e.target.value);e.target.blur();renderRoadRoute();};$('order-route').onclick=()=>{const result=upgradeRoadRoute(state,routeFrom,routeTo,routeTarget);if(result.ok){leaveRoadEditor();panel.hidden=true;inspected=null;}mutate(result,`Заказано дорожных участков: ${result.count||0}`);};
}

function cropCalendarPanel(){
 if(!isStrictSumer(state))return '';
 if(state.cropCalendar===AUTUMN_CROPS)return '<p>Календарь ячменя · осенний посев и весенняя жатва.</p>';
 return '<p>Календарь ячменя · весенний посев и осенняя жатва.</p><button type="button" data-adopt-autumn-crops>Перейти на осенний посев</button><small>Уже посеянные поля завершат прежний цикл. Выбор сохраняется в этом городе.</small>';
}
function forecastPanel(f=foodForecast(state)){
 const stockBalance=f.balance>=0?`Расчётный остаток ${foodAmount(f.balance)}`:`Без новых поставок не хватит ${foodAmount(-f.balance)} ед. еды`;
 return `<section class="food-forecast ${f.balance<0?'food-shortage':''}">
  <h3>До следующей жатвы · ${Math.ceil(f.secondsToHarvest/60)} игр. дн.</h3><strong>${stockBalance}</strong>
  <p>На складах с доступом к дворам · ${foodAmount(f.accessible)}<br>В запасах заселённых дворов · ${foodAmount(f.homes)}<br>Расход до жатвы · ${foodAmount(f.demand)} · возможные потери от мышей · ${foodAmount(f.pestRisk)}</p>
  <p>Семена на складах · ${foodAmount(f.reserve)} / ${foodAmount(f.target)} · на полях · ${foodAmount(f.seedAtFields)}${f.isolated>1e-7?`<br>Запасы без пути к заселённым дворам · ${foodAmount(f.isolated)}`:''}
  <br>Еда в пути · ${foodAmount(f.inTransit)} · у производителей · ${foodAmount(f.workshop)}
  <br>Снопы · ${foodAmount(f.unthreshed)} · несрезанное зерно · ${foodAmount(f.standing)} · будущий урожай · до ${foodAmount(f.cropPotential)}</p>
  ${cropCalendarPanel()}<button data-seed-policy>${f.protected?'Разрешить съесть семена':'Защитить семенной резерв'}</button>
  <small>${f.protected?'Семена сохранены для посева.':'Семенной резерв открыт. Следующему посеву может не хватить зерна.'}<br>Расчёт по запасам на местах. Складскую еду ещё нужно развезти по дворам. Грузы, выпуск мастерских и будущий урожай учтены отдельно.</small>
 </section>`;
}
function bindFoodPlan(root){
 root.querySelectorAll('[data-adopt-autumn-crops]').forEach(el=>el.onclick=()=>{el.blur();if(mutate(adoptAutumnCrops(state),'Город перешёл на осенний посев'))renderSupply();});
 root.querySelectorAll('[data-seed-policy]').forEach(el=>el.onclick=()=>{const protect=!state.foodPlan.protectSeeds;mutate(setSeedProtection(state,protect),protect?'Семена снова защищены':'Резерв открыт: следующий посев под угрозой');el.blur();if(modalKind==='supply')renderSupply();else updateDetail();});}
const storeMinimumDraft=new Map(),transferDraft={source:'',target:'',resource:'food',amount:10};
function storePolicy(b){
 const key=buildingKey(b);
 const jars=isStrictSumer(state)&&['granary','depot'].includes(b.type)?storageJarCover(b):null;
 const mealDepot=isStrictSumer(state)&&b.type==='depot'?state.buildings.find(v=>buildingKey(v)===key):null;
 const eating=mealDepot?state.citizens.filter(c=>c.phase==='commonMeal'&&c.commonMealTarget===key).length:0;
 const talk=mealDepot?.mealTalk,dispute=mealDepot?.mealDispute;
 const mealTalk=talk?`<small>За столом: ${talk.people.map(id=>resident(id)).join(' и ')}${talk.topic?` · Обсудили «${esc(talk.topic)}»`:''}${talk.outcome==='disputed'?' · Поспорили о нехватке еды':talk.outcome==='reconciled'?' · Помирились':''}.</small>`:'';
 const mealDispute=dispute?.status==='open'?`<small>Спор о нехватке еды: ${dispute.people.map(id=>resident(id)).join(' и ')}. Они смогут помириться за следующей общей трапезой после сытого ужина.</small>`:'';
 const meals=mealDepot?`<label><input type="checkbox" data-common-meals="${esc(key)}" ${mealDepot.commonMeals?'checked':''}> Общая трапеза</label><small>С 11:00 до 16:00 работники из дальних домов приходят за порцией еды из запаса сверх минимума.${eating?` Сейчас за трапезой: ${eating}.`:''}</small>`:'';
 const minimum=(resource,label)=>`<label>${label} <input type="number" min="0" max="${storeCapacity(b)}" step="1" data-store-min="${esc(key)}" data-store-resource="${resource}" value="${storeMinimumDraft.get(`${key}:${resource}`)??storeMinimum(b,resource)}"></label><button data-save-store="${esc(key)}" data-store-resource="${resource}">Задать минимум</button>`;
 const jarInfo=jars?`${minimum('pottery','Минимум тары')}<small>Тара от разлива: защищено ${foodAmount(jars.covered)} ед. еды. Один местный сосуд вмещает до ${JAR_FOOD_CAPACITY} ед.</small>`:'';
 return `<div class="store-policy">${minimum('food','Минимум еды')}<label><input type="checkbox" data-store-export="${esc(key)}" ${b.noExport?'':'checked'}> Отправлять в другие склады сверх минимума</label><small>Минимум защищён от межскладских перевозок. Домашние ужины расходуют местную еду.</small>${jarInfo}${meals}${mealTalk}${mealDispute}</div>`;
}
function bindStorePolicy(root){
 root.querySelectorAll('[data-common-meals]').forEach(el=>el.onchange=()=>{
  const enabled=el.checked;
  if(!mutate(setCommonMeals(state,el.dataset.commonMeals,enabled),enabled?'Общая трапеза открыта':'Общая трапеза закрыта'))el.checked=!enabled;
  el.blur();
 });

 root.querySelectorAll('[data-store-min]').forEach(el=>el.oninput=()=>storeMinimumDraft.set(`${el.dataset.storeMin}:${el.dataset.storeResource}`,el.value));
 root.querySelectorAll('[data-save-store]').forEach(el=>el.onclick=()=>{
  const {saveStore:key,storeResource:resource}=el.dataset;
  const input=root.querySelector(`[data-store-min="${CSS.escape(key)}"][data-store-resource="${resource}"]`);
  if(mutate(setStoreMinimum(state,key,resource,Number(input.value)),'Минимум склада сохранён'))storeMinimumDraft.delete(`${key}:${resource}`);
  el.blur();
 });
 root.querySelectorAll('[data-store-export]').forEach(el=>el.onchange=()=>{mutate(setStoreExports(state,el.dataset.storeExport,el.checked),el.checked?'Вывоз разрешён':'Вывоз запрещён');el.blur();});
}
function districtPanel(){const report=districtReport(state),names=new Map(report.stores.map(b=>[b.key,`${b.name} ${b.x}, ${b.y}`])),storeOptions=chosen=>report.stores.map(b=>`<option value="${esc(b.key)}" ${chosen===b.key?'selected':''}>${esc(names.get(b.key))}</option>`).join('');if(!names.has(transferDraft.source))transferDraft.source=report.stores[0]?.key||'';if(!names.has(transferDraft.target))transferDraft.target=report.stores[1]?.key||transferDraft.source;const jobStatus={waiting:'Ожидает носильщика',pending:'Ожидает',active:'Перевозка',carrying:'В пути',delivering:'Доставка',blocked:'Нет доступного пути или груза',done:'Доставлено',completed:'Доставлено',cancelled:'Отменено'};return `<section class="district-logistics"><h3>Склады и перевозки</h3><p>Носильщиков: ${report.carriers}. Здесь показаны запасы каждого двора. Для партии от 4 единиц носильщик берёт свободную тележку в амбаре, на складе или рынке.</p><div class="supply-store-grid">${report.stores.map(b=>`<article class="management-row"><h4>${esc(names.get(b.key))}</h4>${storeStockSummaryHTML(b.stock)}<small>Вместимость каждого материала: ${b.capacity}</small>${buildingInventoryHTML({inTransit:{input:b.incoming,output:b.outgoing}},{transitLabels:{input:'Входящие грузы',output:'Исходящие грузы'}})}${b.reason?`<p>${esc(b.reason)}</p>`:''}${storePolicy({ ...b,id:b.key,stockMinimum:b.minimum,level:state.buildings.find(store=>buildingKey(store)===b.key)?.level||1})}</article>`).join('')}</div><form id="district-transfer" class="district-transfer"><label>Откуда<select name="source">${storeOptions(transferDraft.source)}</select></label><label>Куда<select name="target">${storeOptions(transferDraft.target)}</select></label><label>Груз<select name="resource">${MATERIALS.map(k=>`<option value="${k}" ${transferDraft.resource===k?'selected':''}>${label(k)}</option>`).join('')}</select></label><label>Количество<input name="amount" type="number" min="1" max="1000000" step="1" value="${transferDraft.amount}"></label><button ${report.stores.length<2?'disabled':''}>Заказать перевозку</button></form>${report.jobs.map(j=>`<article class="management-row"><b>${j.fishLot?`Сушёная рыба · партия №${j.fishLot.id}`:label(j.resource)} · ${esc(names.get(j.source)||j.source)} → ${esc(names.get(j.target)||j.target)}</b><p>${esc(j.reason||jobStatus[j.status]||j.status)} · осталось ${foodAmount(j.remaining||0)} · в пути ${foodAmount(j.inTransit||0)} · доставлено ${foodAmount(j.delivered||0)}</p>${j.remaining>0&&!['done','completed','cancelled'].includes(j.status)?`<button data-cancel-transfer="${esc(j.id)}">Отменить перевозку</button>`:''}</article>`).join('')}</section>`;}
function cargoAmount(cargo){if(typeof cargo==='number')return foodAmount(cargo);return MATERIALS.filter(k=>cargo?.[k]>0).map(k=>`${label(k)} ${foodAmount(cargo[k])}`).join(', ')||'нет';}
function bindDistrict(root){bindStorePolicy(root);const form=root.querySelector('#district-transfer');if(form){form.oninput=()=>{for(const key of ['source','target','resource','amount'])transferDraft[key]=form.elements[key].value;};form.onchange=form.oninput;form.onsubmit=e=>{e.preventDefault();form.oninput();if(mutate(requestTransfer(state,transferDraft.source,transferDraft.target,transferDraft.resource,Number(transferDraft.amount)),'Заказ перевозки создан')){document.activeElement?.blur();renderSupply();}};}root.querySelectorAll('[data-cancel-transfer]').forEach(el=>el.onclick=()=>{mutate(cancelTransfer(state,el.dataset.cancelTransfer),'Перевозка отменена');el.blur();renderSupply();});}
let supplyFilter='all';
function showSupply(filter='all'){supplyFilter=['all','risk'].includes(filter)?filter:'all';openDialog('supply',`<button class="management-close" id="close-supply" aria-label="Вернуться в город">×</button><span class="eyebrow">ПРОДУКТЫ И ДОСТАВКА</span><h2>Снабжение семей</h2><div id="supply-content"></div>`);$('close-supply').onclick=closeDialog;renderSupply();}
let shownSupplyRoute=null;
function clearSupplyRoute(){
 if(!shownSupplyRoute)return;
 shownSupplyRoute=null;
 renderer.setSupplyRoute?.(null);
 renderer.supplyRoute=null;
}
function openHouseholdRoute(key,resource){
 if(!showSupplyHome(key,resource))return;
 const house=state.buildings.find(b=>isResidence(b)&&b.x===inspected.x&&b.y===inspected.y);
 if(house)showHouseholdRoute(house,resource);
}
function drawSupplyRoute(key,resource,route,source=null){
 const start=route.points[0],end=route.points.at(-1);
 if(start&&end){
  renderer.focusOn((start.x+end.x)/2,(start.y+end.y)/2);
  renderer.zoomBy?.(-Math.max(0,Math.log(Math.hypot(end.x-start.x,end.y-start.y)/4)));
 }
 shownSupplyRoute={key,resource,route,source};
 renderer.supplyRoute=route.points;
 renderer.setSupplyRoute?.(route.points);
}
function updateRationScene(){
 const scene=shownSupplyRoute;
 if(!scene?.following||scene.resource!=='food'||scene.delivered)return;
 const home=state.buildings.find(b=>buildingKey(b)===scene.key);
 if(!home)return;
 const receipt=home.lastRation;
 if(receipt&&receipt!==scene.startReceipt){
  scene.delivered=receipt;
  scene.route={...scene.route,status:'Доставка завершена',amount:0,courier:receipt.carrier,points:[]};
  renderer.setSupplyRoute?.(null);
  renderer.supplyRoute=null;
  return;
 }
 const route=householdSupplyRoute(state,scene.key,'food');
 if(!route)return;
 scene.route=route;
 scene.source=route.source&&state.buildings.find(b=>buildingKey(b)===route.source);
 renderer.supplyRoute=route.points;
 renderer.setSupplyRoute?.(route.points);
}
function showHouseholdRoute(b,resource){
 const key=buildingKey(b),route=householdSupplyRoute(state,key,resource);
 if(!route)return;
 const source=route.source&&state.buildings.find(b=>buildingKey(b)===route.source);
 drawSupplyRoute(key,resource,route,source);
 if(resource==='food'){shownSupplyRoute.following=true;shownSupplyRoute.startReceipt=b.lastRation;}
 renderHousehold(b);
}
function showSupplyHome(key,tab='food'){clearSupplyRoute();const b=state.buildings.find(b=>isResidence(b)&&(buildingKey(b)===key||`${b.x},${b.y}`===key));if(!b)return false;const {x,y}=b;closeDialog();if(selection)choose(selection);roadMode=false;renderer.setRoadMode(false);$('open-roads').setAttribute('aria-pressed','false');clearRoadRoute();inspected={x,y};householdTab=tab;renderer.focusOn(x,y);detail(b.type,false,b);$('city').scrollIntoView({block:'center'});return true;}
function openDistrictBuilding(key,tab,group){
 if(tab){
  if(!showSupplyHome(key,tab))return;
 }else{
  const store=state.buildings.find(b=>buildingKey(b)===key);
  if(!store)return;
  closeDialog();
  if(selection)choose(selection);
  roadMode=false;
  renderer.setRoadMode(false);
  $('open-roads').setAttribute('aria-pressed','false');
  clearRoadRoute();
  renderer.focusOn(store.x,store.y);
  inspected={x:store.x,y:store.y};
  detail(store.type,false,store);
 }
 if(group==='production')return;
 const panel=$('tile-detail');
 const back=document.createElement('button');
 back.type='button';
 back.className='city-vital-back';
 const ledger=typeof group==='string'&&group.startsWith('ledger:');
 back.textContent=ledger?tr('← К карте проблем','← Problem map'):'← Назад к кварталу';
 panel.querySelector('#inspector-stock').after(back);
 back.onclick=()=>{
  inspected=null;
  panel.hidden=true;
  if(ledger){showCityOverview('ledger',undefined,group);return;}
  showCityOverview('homes',undefined,group);
  $('city-tools-root').querySelector('[data-city-tab="districts"].city-tools-link')?.focus();
 };
}
function openVitalHome(key,tab,residentId,registerView){
 if(!['food','water'].includes(tab)||!showSupplyHome(key,tab))return;
 const back=document.createElement('button');
 back.type='button';
 back.className='city-vital-back';
 back.textContent='← Назад к жителю';
 $('household-panel').before(back);
 back.onclick=()=>{
  const citizen=state.citizens.find(c=>c.id===residentId);
  if(!citizen){back.remove();toast('Житель больше не живёт в городе');return;}
  if(registerView){
   inspected=null;
   $('tile-detail').hidden=true;
   showCityOverview('citizens',{...registerView,id:residentId});
   $('city-tools-root').querySelector(`[data-city-inspect="${residentId}"]`)?.focus();
  }else{
   renderer.focusOn(citizen.x,citizen.y);
   personDetail(citizen);
   const vitals=$('tile-detail').querySelector('[data-map-card-vitals]');
   const focusTarget=vitals?.open?`[data-city-vital-help$="-${tab}"] summary`:':scope > summary';
   vitals?.querySelector(focusTarget)?.focus();
  }
 };
 requestAnimationFrame(()=>{if(!$('tile-detail').hidden)$('household-panel')?.querySelector(`[data-house-tab=${tab}][aria-selected=true]`)?.focus({preventScroll:true});});
}
function renderFoodWarnings(){
 const w=foodWarnings(state),bar=$('food-warnings');
 bar.hidden=!w.alerts.length;
 setHTML(bar,w.alerts.map(a=>`<button class="food-warning ${a.severity}" data-food-warning="${a.id}" title="${esc(a.text)}">${a.severity==='danger'?'!':'△'} ${esc(a.title==='До жатвы нужны поставки'?tr(a.title,'Supplies needed before harvest'):a.title)} <span>→</span></button>`).join(''));
 for(const button of bar.querySelectorAll('[data-food-warning]'))button.onclick=()=>{
  const alert=w.alerts.find(a=>a.id===button.dataset.foodWarning);
  if(alert?.homeKey&&showSupplyHome(alert.homeKey))return;
  showSupply(alert?.id==='families'?'risk':'all');
 };
 $('open-supply').textContent=w.dinner.total?`Снабжение · ужин ${w.dinner.covered}/${w.dinner.total}`:'Снабжение';
 $('open-supply').title=`Ужин обеспечен едой дома у ${w.dinner.covered} из ${w.dinner.total} дворов. В пути — для ${w.dinner.inTransit}.`;
 $('open-supply').classList.toggle('needs-attention',!!w.alerts.length);
 return w;
}
const vowOutcomes={fulfilled:'Исполнен',partial:'Исполнен частично',broken:'Нарушен',renegotiated:'Срок пересогласован'};
const vowDraft=new Set();
let vowDraftCity=null;
function supplyVowPanel(report){
 if(!isStrictSumer(state))return '';
 if(vowDraftCity!==state){vowDraft.clear();vowDraftCity=state;}
 const active=state.supplyVows?.active,history=state.supplyVows?.history||[];
 const houses=new Map(report.houses.map(h=>[h.key,h]));
 const eligible=h=>h?.reachable&&h.residents.length&&h.food+1e-7<2*h.demand;
 for(const key of vowDraft)if(!eligible(houses.get(key)))vowDraft.delete(key);
 const town=h=>h.residents.map(c=>resident(c)).join(', ');
 const forecast=(h,required)=>h
  ? `Дома ${foodAmount(h.food)} из ${foodAmount(required)} · в пути ${foodAmount(h.inTransit)} · на доступных складах ${foodAmount(h.localFood)} · ${h.reachable?'путь открыт':'путь закрыт'}`
  : 'Двор больше недоступен';
 const progress=active?`<p>Осталось ${Math.max(0,(active.deadline-state.simTime)/60).toFixed(1)} игр. дня.</p><ul>${active.targets.map(t=>`<li>Двор ${esc(t.home)} · ${t.residents.map(id=>resident(id)).join(', ')}<br>${t.delivery?`Доставку подтвердил ${resident(t.delivery.witness)}`:vowTargetRebuilt(t,houses.get(t.home))?VOW_FAILURE_TEXT.rebuilt:forecast(houses.get(t.home),t.required)}</li>`).join('')}</ul>${active.previous===null?'<button type="button" data-vow-extend>Продлить на день · −1 доверие получателей</button>':''}`
  : `<p>Выбери до трёх дворов. Цель — запас на два ужина за два игровых дня.</p><ul>${[...vowDraft].map(key=>{const h=houses.get(key);return `<li>${town(h)} · ${forecast(h,2*h.demand)}</li>`;}).join('')}</ul><button type="button" data-vow-accept ${vowDraft.size&&state.resources.faith>=2?'':'disabled'}>Принять обет · 2 веры</button>`;
 const results=history.slice(-5).reverse().map(v=>`<li><b>${vowOutcomes[v.outcome]}</b> · ${v.targets.map(t=>`${esc(t.home)} — ${t.delivery?'доставлено':v.outcome==='renegotiated'?'ожидают':VOW_FAILURE_TEXT[t.failure]}`).join(', ')}</li>`).join('');
 return `<section class="food-forecast"><h3>Обет снабжения дворов</h3>${progress}${results?`<details><summary>Последние исходы</summary><ul>${results}</ul></details>`:''}</section>`;
}
function vowHouseButton(h){
 if(!isStrictSumer(state)||state.supplyVows?.active||!h?.residents.length||h.food+1e-7>=2*h.demand)return '';
 const selected=vowDraft.has(h.key);
 return `<button type="button" data-vow-house="${esc(h.key)}" aria-pressed="${selected}" ${h.reachable&&(selected||vowDraft.size<3)?'':'disabled'}>${h.reachable?selected?'Убрать из обета':'Выбрать для обета':'Для обета нужен путь к складу'}</button>`;
}
function bindSupplyVow(root){
 root.querySelectorAll('[data-vow-house]').forEach(button=>button.onclick=()=>{
  const key=button.dataset.vowHouse;
  if(!vowDraft.delete(key)&&vowDraft.size<3)vowDraft.add(key);
  renderSupply();
  [...root.querySelectorAll('[data-vow-house]')].find(next=>next.dataset.vowHouse===key)?.focus();
 });
 const accept=root.querySelector('[data-vow-accept]');
 if(accept)accept.onclick=()=>{
  if(mutate(acceptSupplyVow(state,[...vowDraft]),'Обет снабжения принят'))vowDraft.clear();
  renderSupply();
 };
 const extend=root.querySelector('[data-vow-extend]');
 if(extend)extend.onclick=()=>{mutate(extendSupplyVow(state),'Срок обета пересогласован');renderSupply();};
}
function waterRequestCard(request,{city=false}={}){
 if(!request)return '';
 const price=Object.entries(request.cost).filter(([key,amount])=>RESOURCE_NAMES[key]&&amount>0).map(([key,amount])=>`${amount} ${({clay:'глины',reed:'тростника',wood:'дерева'})[key]||label(key)}`).join(', ');
 return `<section class="food-forecast" data-water-appeal aria-label="Просьба о воде"><h3>Просьба о воде · двор ${esc(request.home)}</h3><p>${resident(request.requesterId)} просит помочь с водозабором. Дома не хватает ${foodAmount(request.shortage)} воды до суточного запаса.</p><p>Стройка · ${esc(price)} и труд жителей. После стройки понадобится водонос.</p>${city?`<button type="button" data-water-request-home="${esc(request.home)}">Открыть двор и выбрать организатора</button>`:'<small>Выбери организатора и место. Материалы резервируются после подтверждения.</small>'}</section>`;
}
function waterDreamPanel(home){
 const dream=state.waterProjectDream;
 if(!dream||home&&(dream.home!==buildingKey(home)||dream.homeId!==undefined&&dream.homeId!==home.waterEntityId))return '';
 const ready=state.simTime>=dream.readyAt,lock=cityCommandReason(state);
 const reason=lock||(ready?waterDreamProposal(state).reason:waterDreamHomeReason(state,dream));
 const status=reason||(ready?'Наступил рассвет. Жители готовы согласовать стройку.':
  home?'Жители обсудят образ водозабора на рассвете.':'Закрой обзор снабжения, чтобы время дошло до рассвета.');
 return `<section class="food-forecast" data-water-dream><h3>Общий сон · двор ${esc(dream.home)}</h3><p>${[dream.requesterId,dream.organizerId,...dream.participantIds].map(id=>resident(id)).join(', ')} · водозабор на участке ${dream.x}, ${dream.y}</p><p>${esc(status)}</p>${ready&&!reason?`${costs(BUILDINGS.waterpoint,false)}<button type="button" data-water-dream-accept>Согласовать стройку</button>`:''} <button type="button" data-water-dream-discard${lock?' disabled':''}>Отложить замысел</button><p role="alert" data-water-dream-error></p></section>`;
}
function bindWaterDream(root){
 const dream=root.querySelector('[data-water-dream]');
 if(!dream)return;
 const expected=state.waterProjectDream;
 const accept=dream.querySelector('[data-water-dream-accept]');
 if(accept)accept.onclick=()=>{
  const result=acceptWaterProjectDream(state,expected);
  if(!result.ok){dream.querySelector('[data-water-dream-error]').textContent=result.reason;return;}
  mutate(result,'Жители согласовали водозабор');
 };
 dream.querySelector('[data-water-dream-discard]').onclick=()=>mutate(discardWaterProjectDream(state,expected),'Жители отложили замысел');
}
function renderSupply(){
 if(modalKind!=='supply')return;if($('supply-content').contains(document.activeElement)&&['INPUT','SELECT'].includes(document.activeElement.tagName))return;const report=supplyOverview(state),w=foodWarnings(state,foodForecast(state)),byKey=new Map(report.houses.map(h=>[h.key,h])),houses=w.houses.filter(h=>supplyFilter==='all'||h.hungry||h.atRisk);
 const dinnerStatus={
  covered:'Еды хватает во всех дворах.',
  inTransit:'Еды хватит, если груз в пути дойдёт до дворов.',
  pending:'Часть дворов ещё ждёт пополнения.',
  risk:`Дворов под угрозой: ${w.dinner.houseCount}.`,
  empty:'Нет заселённых дворов.'
 }[w.dinner.status];
 const {missingAtHomes,missingInCity}=dinnerFoodBalance(state,w.houses);
 const missingDinner=missingInCity>1e-7
  ?`Даже по всему городу до полного ужина не хватает минимум ${foodAmount(missingInCity)} ед. готовой еды.`
  :missingAtHomes>1e-7?`До полного ужина в кладовые ещё должно поступить ${foodAmount(missingAtHomes)} ед. В пищевых дворах готово ${foodAmount(w.forecast.workshop)} ед.`:'';
 const harvestStatus=w.forecast.balance<0
  ?`Без новых поставок не хватит ${foodAmount(-w.forecast.balance)} ед. еды.`
  :`По запасам на местах расчётный остаток ${foodAmount(w.forecast.balance)} ед. еды.`;
 const horizons=`<section class="food-forecast" aria-label="Еда сегодня и до жатвы">
  <p><b>${isDinnerTime(state.simTime)?'Текущий ужин':'Ближайший ужин'}</b> · дома обеспечено ${w.dinner.covered} из ${w.dinner.total} · в пути для ${w.dinner.inTransit} · нужно пополнить ${w.dinner.short}<br>${dinnerStatus} ${missingDinner} ${w.riskFamilies.length?'<button type="button" data-supply-filter="risk">Проверить дворы</button>':''}</p>
  <p><b>До жатвы</b> · ${Math.ceil(w.forecast.secondsToHarvest/60)} игр. дн.${w.forecast.daysOfFood!==null?` · доступной еды примерно на ${foodAmount(w.forecast.daysOfFood)} игр. дн. при текущем расходе`:''} · ${harvestStatus} <button type="button" data-supply-filter="all">Показать расчёт</button></p>
 </section>`;
 const summary=w.alerts.length?`<section class="supply-alerts" aria-label="Предупреждения">${w.alerts.filter(a=>supplyFilter==='all'||a.id==='families').map(a=>`<article class="supply-alert ${a.severity}"><b>${esc(a.title)}</b><p>${esc(a.text)}</p></article>`).join('')}</section>`:'<p class="supply-safe">Признаков недоедания, риска до жатвы и нехватки семян сейчас нет.</p>';
 setHTML($('supply-content'),`${horizons}${summary}${waterDreamPanel()}${waterRequestCard(cityWaterRequest(state),{city:true})}${supplyVowPanel(report)}${supplyFilter==='all'?forecastPanel(w.forecast):''}<div class="supply-filters" role="group" aria-label="Семьи"><button data-supply-filter="all" aria-pressed="${supplyFilter==='all'}">Все семьи · ${w.houses.length}</button><button data-supply-filter="risk" aria-pressed="${supplyFilter==='risk'}">Нужна помощь · ${w.riskFamilies.length}</button></div><p>Общий запас: <b>${foodAmount(state.resources.food)}</b> · в домах: <b>${foodAmount(report.atHome)}</b> · несут домой: <b>${foodAmount(report.inTransit)}</b><br>Нужно на полный ужин всему городу: ${foodAmount(report.demand)}. Недоедающих жителей: ${w.hungry}.</p><small>Прогноз без будущих поставок. К вечеру проверяем домашний запас с учётом несомой еды, ночью — оставшуюся часть ужина. Недоедание отмечается также по прошлому неполному ужину.</small><div class="supply-family-grid">${houses.length?houses.map(h=>{const diagnostic=byKey.get(h.key),status=h.hungry?`Недоедают ${h.hungry}${h.hungryChildren?` · дети ${h.hungryChildren}`:''}`:h.atRisk?'Риск остаться без ужина':h.blockedDelivery?'Доставка заблокирована':h.awaitingDelivery?'Еда в пути':h.need<=1e-7?'Семья уже поужинала':h.shortfall>1e-7?'Нужно пополнить домашний запас':'Запас на ужин есть';return `<article class="management-row supply-family ${h.severe?'danger':h.hungry||h.atRisk?'warning':''}"><h3>Дом ${h.x}, ${h.y} · ${h.residents.length} жителей</h3><b>${status}</b>${h.hungry?`<p>Недоедают: ${h.hungryResidents.map(c=>`${resident(c)} (${c.age<16?'ребёнок · ':''}голод ${Math.round(c.hunger||0)}%)`).join(', ')}.</p>`:''}<p>${esc(h.need<=1e-7?'Семья уже поужинала':h.food+1e-7>=h.need?'Домашней еды хватает на оставшийся ужин':diagnostic?.reason||'')}<br>Дома ${foodAmount(h.food)} · несут домой ${foodAmount(h.inTransit)}<br>${isDinnerTime(state.simTime)?'Осталось съесть в этот ужин':'На ближайший ужин'}: ${foodAmount(h.need)}${h.shortfall>1e-7?` · не хватает дома и в пути ${foodAmount(h.shortfall)}`:''}</p><button data-supply-home="${h.key}">Показать дом и еду</button><button type="button" data-supply-route="${esc(h.key)}">Путь еды</button>${vowHouseButton(diagnostic)}</article>`;}).join(''):'<p class="supply-safe">Семей, которым сейчас нужна помощь, нет.</p>'}</div>${supplyFilter==='risk'?forecastPanel(w.forecast):''}${districtPanel()}<section class="clothing-summary"><h3>Одежда города</h3><p>На складах: ${foodAmount(state.resources.clothing)} · изношенная одежда у ${state.citizens.filter(c=>c.clothing<=25).length} жителей · несут домой: ${state.citizens.reduce((n,c)=>n+(c.clothingLoad||0),0)}.</p><small>Мастер одежды превращает 2 ткани в 1 одеяние. Взрослые забирают замену для себя и детей из доступного местного склада.</small></section>`);
 const waterRequest=$('supply-content').querySelector('[data-water-request-home]');
 if(waterRequest)waterRequest.onclick=()=>showSupplyHome(waterRequest.dataset.waterRequestHome,'water');
 $('supply-content').querySelectorAll('[data-supply-route]').forEach(el=>el.onclick=()=>openHouseholdRoute(el.dataset.supplyRoute,'food'));
 bindWaterDream($('supply-content'));bindSupplyVow($('supply-content'));bindDistrict($('supply-content'));bindFoodPlan($('supply-content'));$('supply-content').querySelectorAll('[data-supply-home]').forEach(el=>el.onclick=()=>showSupplyHome(el.dataset.supplyHome));$('supply-content').querySelectorAll('[data-supply-filter]').forEach(el=>el.onclick=()=>{supplyFilter=el.dataset.supplyFilter;renderSupply();});
}

function depositDetail(x,y){
 const same=inspectedDeposit?.x===x&&inspectedDeposit?.y===y;
 inspected=null;inspectedPerson=null;inspectedDeposit={x,y};
 const panel=$('tile-detail'),view=manualGatheringView(state,x,y);if(!view){inspectedDeposit=null;panel.hidden=true;return;}
 // Keep keyboard focus and an in-progress click stable while the work meter ticks.
 // Selecting another deposit or explicitly executing a command still refreshes.
 if(same&&!panel.hidden&&panel.contains(document.activeElement))return;
 panel.hidden=false;setHTML(panel,manualGatheringHTML(state,view));
 bindManualGathering(panel,{onReedRest:()=>{panel.querySelector('[data-reed-rest]')?.blur();mutate(closeReedBed(state,x,y),'Сбор тростника закрыт на два дня');},onOrder:()=>{panel.querySelector('[data-manual-order]')?.blur();mutate(orderManualGathering(state,x,y),'Поручение принято: свободные жители соберут сырьё и принесут в склад');},onCancel:()=>{panel.querySelector('[data-manual-cancel]')?.blur();mutate(cancelManualGathering(state,x,y),'Сбор остановлен. Уже собранный груз будет доставлен');},onClose:()=>{inspectedDeposit=null;panel.hidden=true;}});
}
const buildingHistory={
 communalHouse:['Жилые дворы Диялы','Раскопки показывают помещения вокруг внутреннего двора. Вместимость и правила проживания выбраны для игры.','https://isac.uchicago.edu/research/publications/oip/oip-88-private-houses-and-graves-diyala-region'],
 house:['Дворы и дома Ура','Раскопки сохранили планы домов и нижние части стен. Высота помещений и облик крыш в игре реконструированы.','https://www.bisi.ac.uk/wp-content/uploads/Ur.pdf'],
 field:['Посев и жатва','Хозяйственные документы III тысячелетия до н. э. учитывают труд и урожай. Игровой календарь сжимает работы в несколько дней.','https://isac.uchicago.edu/sites/default/files/uploads/shared/docs/Publications/nn232.pdf'],
 harbor:['Гавань Абу-Тбейры','Раскопки показывают связь поселения второй половины III тысячелетия до н. э. с водными путями. Размеры пристани и рейсы долины реконструированы для игры.','https://www.uniroma1.it/en/node/40643'],
 cowshed:['Доение в Телль-эль-Убейде','Храмовый фриз середины III тысячелетия до н. э. изображает доение. Устройство двора и количество молока выбраны для игры.','https://openresearch-repository.anu.edu.au/entities/anuarchivesitem/25795d6e-0710-48b1-8470-1b00f142f9ae/full'],
 sheepfold:['Стада в учёте Ур III','В конце III тысячелетия до н. э. писцы различали взрослых животных и молодняк. Размеры загона, нормы выпаса и сроки роста выбраны для игры.','https://cdli.earth/articles/cdlb/2014-5'],
 boat:['Лодочник с шестом из Ура','Фрагмент рельефа начала III тысячелетия до н. э. показывает человека с поднятым шестом. Музей допускает, что он ведёт лодку. Груз и ход лодок в долине смоделированы для игры.','https://collections.penn.museum/collections/object/151248'],
 festival:['Лира из Ура','Лира с головой быка найдена в царском некрополе Ура и датируется примерно 2450 г. до н. э. Порядок «Ночи огней» и мелодия созданы для игры.','https://www.pennmuseum.org/collections/object/9347'],
 shrine:['Кирпич Ур-Наммы','Надпись из Ниппура, около 2112–2095 гг. до н. э., упоминает строительство храма Энлиля. Вид и развитие игрового святилища условны.','https://www.metmuseum.org/art/collection/search/324915']
};
function buildingHistoryHTML(type){
 if(type==='harbor')return historyNoteHTML(buildingHistory.harbor)+historyNoteHTML(buildingHistory.boat);
 return historyNoteHTML(buildingHistory[type]);
}
function historyNoteHTML(note){
 if(!note)return '';
 const [title,body,url]=note;
 return `<details class="map-card-more"><summary>${title}</summary><p>${body}</p><a href="${url}" target="_blank" rel="noopener">Исторический источник</a></details>`;
}
function detail(type,placement,b=null){
 inspectedPerson=null;inspectedDeposit=null;const def=buildingPresentation(state,b||{type,level:1});$('tile-detail').hidden=false;
 const panel=$('tile-detail'),close='<button class="detail-close" aria-label="Закрыть описание">×</button>';
 const locked=placement?buildingAvailabilityReason(type):'';
 if(placement)panel.innerHTML=`${close}<span class="eyebrow">НОВАЯ ПОСТРОЙКА</span><h3>${def.name}</h3>${artworkHTML(type)}<p>${def.desc}</p>${locked?`<p class="build-lock-reason">${esc(locked)}</p>`:''}<strong>${esc(yieldSummary(state,{type,level:1}))}</strong><h4>Цена постройки</h4><div id="placement-cost" data-building="${type}">${costs(def,true,type!=='house')}</div><p>${type==='bridge'?'Выбери клетку воды.':'Нажми на свободную клетку.'} Материалы резервируются сразу. Escape — отмена.</p>`;
 else panel.innerHTML=`${close}<header class="map-card-heading" data-map-card="building"><div class="map-card-emblem">${uiIcon(type)}</div><div><span class="eyebrow"></span><h3>${esc(def.name)}</h3><p class="map-card-address">Клетка ${b.x}, ${b.y} · <span class="building-construction-year">${esc(buildingChronology(b).label)}</span></p></div></header><div id="ledger-workplace"></div><div id="inspector-stock" hidden></div><strong class="map-card-production"></strong><section id="workplace-schedule" class="staffing-panel" hidden></section>${isResidence(b)?'<section id="household-panel"></section>':''}<div id="building-controls"></div><details class="map-card-more"><summary>О здании</summary>${artworkHTML(type)}<p class="map-card-description">${def.desc}</p></details>${isStrictSumer(state)?buildingHistoryHTML(type):''}`;
 if(!placement&&type==='field')panel.querySelector('.map-card-production').insertAdjacentHTML('afterend','<div id="field-group-summary"></div>');
 panel.scrollTop=0;
 $('tile-detail').querySelector('.detail-close').onclick=()=>{inspected=null;inspectedPerson=null;inspectedDeposit=null;$('tile-detail').hidden=true;};if(!placement)updateDetail();
}
function fieldGroupDetail(group,selected){
 const keys=new Set(group.plots.map(buildingKey));
 const workers=state.citizens.filter(c=>keys.has(c.work)&&!c.guardPost).length;
 let seeds=0,sheaves=0,grain=0;
 for(const plot of group.plots){seeds+=plot.crop?.seedStock||0;sheaves+=plot.crop?.sheaves||0;grain+=plot.crop?.remaining||0;}
 const plots=group.plots.map(plot=>`<button type="button" class="resident-link" data-field-plot="${esc(buildingKey(plot))}"${plot===selected?' aria-current="true" disabled':''}>${plot.x}, ${plot.y}</button>`).join(' · ');
 return `<section class="staffing-panel" data-field-group><h4>Работа и урожай</h4><p>Площадь · ${group.plots.length} кл. · Земледельцы ${workers} / ${group.slots}</p><p>Семена ${rounded(seeds)} · снопы ${rounded(sheaves)} · зерно на корню ${rounded(grain)}</p><p>Участки поля · ${plots}</p></section>`;
}

function renderMentor(b){
 const m=state.mentor,local=b&&m?.temple===buildingKey(b);
 let card=b?$('mentor-panel'):$('mentor-request');
 const ready=m?.stage==='ready';
 if(!b&&(!ready||m.later||$('mentor-panel')&&inspected&&localTempleOpen(m))){
  card?.remove();return;
 }
 if(!card){
  card=document.createElement('section');
  card.id=b?'mentor-panel':'mentor-request';
  card.className='temple-mentor';
  if(b)$('tile-detail').querySelector('.map-card-heading').after(card);
  else document.body.append(card);
 }
 const name=id=>esc(displayName(state,id));
 const button=(action,label,disabled=false)=>`<button data-mentor="${action}" ${disabled?'disabled':''}>${label}</button>`;
 let html='';
 if(b&&!advancedTemple(b))html=tr('Обучение жреца откроется на II уровне.','Upgrade to level II to train a priest.');
 else if(!m){
  const trainee=mentorTrainee(state,b);
  html=tr('Жрец найдёт талант и приведёт жителя к алтарю. Только ты решаешь, тратить ли веру.','A priest escorts a promising resident to the altar. You decide whether to spend faith.')+
   (trainee?button('train',tr('Обучить','Train')+' · '+name(trainee.id)):'<p>'+tr('Назначь сюда жреца.','Assign a priest here.')+'</p>');
 }else if(b&&!local)html=button('focus',tr('К храму наставника','Find the mentor’s temple'));
 else if(ready){
  const c=state.citizens.find(a=>a.id===m.candidate);
  if(!c){card.remove();return;}
  const reason=inspirationReason(state,c.id,m.profession);
  const profession=key=>esc(PROFESSION_NAMES[key]||'—');
  const job=state.buildings.find(site=>buildingKey(site)===(c.work||c.workplace));
  const jobName=job?buildingPresentation(state,job).name:PROFESSION_NAMES[c.role];
  html=`<strong>${name(m.priest)}</strong><p>${tr('Взгляни, мой бог!','Look, my god!')} ${name(c.id)} · ${tr('склонность','aptitude')} — <b>${profession(m.profession)}</b>. ${tr('Даруешь вдохновение?','Will you grant inspiration?')}</p>
   <small>${tr('Сейчас','Current work')} · ${esc(jobName||'—')}<br>${inspirationPriceLabel(state,c)} · ${Math.round(inspirationSuccessChance(state,c,m.profession)*100)}% ${tr('шанс согласия','acceptance chance')}</small>
   ${reason?'<p>'+esc(reason)+'</p>':''}<div>${button('inspire',tr('Вдохновить','Inspire'),!!reason)}${button('later',tr('Позже','Later'))}${button('decline',tr('Отказать','Decline'))}</div>`;
 }else{
  const stage={training:tr('Обучение','Training')+' · '+Math.floor((4-m.training)/4*100)+'%',search:tr('Ищет талант','Seeking talent'),meet:tr('Идёт за жителем','Meeting resident'),escort:tr('Ведёт к алтарю','Walking to the altar'),return:tr('Возвращается','Returning')};
  html=name(m.priest)+' · '+stage[m.stage]+(m.candidate!=null?' · '+name(m.candidate):'')+
   '<div>'+button('follow',tr('Показать','Show'))+button('stop',tr('Завершить службу','End service'))+'</div>';
 }
 if(local&&!m.training){
  const lesson=state.templeLesson,graduate=state.citizens.find(c=>c.id===m.graduate);
  const status=lesson?'<b>'+esc(roles[lesson.craft])+'</b><br>'+name(lesson.teacher)+' → '+name(lesson.pupil)+'<br>'+
   (lesson.progress?tr('Урок','Lesson')+' · '+Math.floor(lesson.progress/lessonDuration*100)+'%':'<small>'+tr('Идут к храму','Walking to the temple')+'</small>')+
   '<progress max="4" value="'+lesson.progress+'"></progress>':
   m.schoolOpen?tr('Наставник ищет мастера и ученика со склонностью к его ремеслу.','The mentor is matching a teacher with a gifted pupil.'):
    tr('Мастер от 30 лет обучает одного жителя 10–24 лет. Учёба занимает время обоих.','A master aged 30+ teaches one resident aged 10–24. Both take time away from their routines.');
  html+='<section class="temple-school"><strong>'+tr('Храмовая школа','Temple school')+'</strong><p>'+status+'</p>'+
   '<small>'+tr('С 16 лет · +10% к темпу в изученном ремесле','From age 16 · +10% speed in the learned craft')+'</small>'+
   (graduate?.apprenticeship?'<p>'+tr('Последний выпускник','Latest graduate')+' · '+name(graduate.id)+' · '+esc(roles[graduate.apprenticeship.craft])+'</p>':'')+
   '<div>'+button('school',m.schoolOpen?tr('Остановить обучение','Stop teaching'):tr('Открыть школу','Open school'))+
   (lesson?button('lesson',tr('Показать урок','Show lesson')):'')+'</div></section>';
 }
 const text='<span class="eyebrow">'+tr('Жрец-наставник','Temple mentor')+'</span>'+html;
 if(card.source===text&&card.mentor===m)return;
 card.mentor=m;
 card.source=text;card.innerHTML=text;
 card.onclick=e=>{
  const action=e.target.closest('button')?.dataset.mentor;
  if(!action||state.mentor!==m)return;
  if(action==='focus'){
   const site=state.buildings.find(v=>buildingKey(v)===m.temple);
   if(site){renderer.focusOn(site.x,site.y);inspected={x:site.x,y:site.y};detail(site.type,false,site);}
   return;
  }
  if(action==='school'){
   const result=toggleSchool(state);
   mutate(result,m.schoolOpen?tr('Школа открыта','School opened'):tr('Обучение остановлено','Teaching stopped'));return;
  }
  if(action==='lesson'){
   const student=state.citizens.find(a=>a.id===state.templeLesson?.pupil);
   if(student)renderer.focusOn(student.x,student.y);
   return;
  }
  if(action==='follow'){
   const p=state.citizens.find(a=>a.id===m.priest);
   if(p)renderer.focusOn(p.x,p.y);
   return;
  }
  if(action==='train'){mutate(trainMentor(state,b),tr('Жрец начнёт обучение в храме','The priest will train at the temple'));return;}
  if(action==='stop'){m.stop=true;save();return;}
  const result=mentorDecision(state,m.candidate,action);
  if(action==='later'&&b)$('tile-detail').querySelector('.detail-close').click();
  mutate(result,result.message||(action==='later'?tr('Просьба сохранена в храме','Request saved at the temple'):tr('Наставник продолжит поиск','The search will continue')));
 };
}
function localTempleOpen(m){
 return !$('tile-detail').hidden&&buildingKey(inspected)===m.temple;
}
function updateDetail(){
 if(inspectedDeposit&&!selection&&!$('tile-detail').hidden){depositDetail(inspectedDeposit.x,inspectedDeposit.y);return;}
 if(roadMode&&routeFrom&&routeTo){renderRoadRoute();return;}
 if($('placement-cost')){const type=$('placement-cost').dataset.building;if(BUILDINGS[type])setHTML($('placement-cost'),costs(BUILDINGS[type],true,type!=='house'));}
 if(inspectedPerson!==null&&!selection&&!$('tile-detail').hidden){const c=state.citizens.find(c=>c.id===inspectedPerson);if(c&&!$('tile-detail').contains(document.activeElement))personDetail(c);return;}
 if(!inspected||selection||$('tile-detail').hidden||!$('building-controls'))return;
 const b=entityAt(inspected.x,inspected.y);if(!b){inspected=null;$('tile-detail').hidden=true;return;}
 if(b.type==='road'){updateRoadDetail(b);return;}
 if(['shrine','ziggurat'].includes(b.type))renderMentor(b);
 const dateLabel=$('tile-detail').querySelector('.building-construction-year');if(dateLabel)dateLabel.textContent=buildingChronology(b).label;
 const showStock=hasStoreSummary(b),stockPanel=$('inspector-stock');
 const inventory=isOperational(b)?buildingInventory(state,b):null;
 const ledger=$('ledger-workplace');
 if(ledger)setHTML(ledger,inventory?workplaceCard(state,b,inventory,tr):'');
 stockPanel.hidden=!showStock;
 setHTML(stockPanel,showStock?storeStockSummaryHTML(inventory.storage):'');
 const schedule=$('workplace-schedule');if(schedule){const readout=workplaceScheduleHTML(state,b);schedule.hidden=!readout;if(readout)setHTML(schedule,readout);}
 // Refresh the live readout without replacing a focused priority selector.
 if(b.construction&&$('inspector-site-live'))setHTML($('inspector-site-live'),siteStatus(b));
 if($('building-controls').contains(document.activeElement)&&(b.construction||document.activeElement.closest('.staff-preparation')||['SELECT','INPUT'].includes(document.activeElement.tagName)))return;
 if(isResidence(b))renderHousehold(b);
 const receiptsOpen=$('building-controls').querySelector('[data-granary-receipts]')?.open;
 const singleLevel=isCityFortification(b.type)||['canal','levee','watchHouse','communalHouse'].includes(b.type);
 const q=b.construction,reason=canUpgrade(state,b),cost=upgradeCost(b),demolitionReason=canDemolish(state,b);
 $('tile-detail').querySelector('.eyebrow').textContent=q?(q.kind==='boat'?'ЛОДОЧНЫЙ ДВОР':q.kind==='repair'?'РЕМОНТ':q.kind==='upgrade'?`УЛУЧШЕНИЕ ДО ${q.target}`:'СТРОЙПЛОЩАДКА'):b.type==='canal'?'ОРОСИТЕЛЬНЫЙ КАНАЛ':b.type==='watchHouse'?'ГОРОДСКАЯ СЛУЖБА':b.type==='communalHouse'?'ОБЩЕЕ ЖИЛЬЁ · 2 × 2':`УРОВЕНЬ ${levelOf(b)} / 3`;
 const previewCompleted=q?.kind==='new'&&!(b.type==='garden'&&isStrictSumer(state));
 $('tile-detail').querySelector('.map-card-production').textContent=(previewCompleted?'После завершения: ':'')+yieldSummary(state,previewCompleted?{...b,construction:undefined}:b);
 $('building-controls').innerHTML=q?`<div id="inspector-site-live">${siteStatus(b)}</div>${priorityControl(b)}<button class="management-button danger" data-cancel="${b.x},${b.y}">${q.kind==='repair'?'Отменить ремонт':q.kind==='upgrade'?'Отменить улучшение':'Отменить строительство'}</button>`:`<p>${isResidence(b)?'':['market','harbor'].includes(b.type)?`Носильщиков у торговой площадки: ${state.citizens.filter(c=>(c.tradeMarket||c.saleMarket)===buildingKey(b)).length} / ${activeLaborKind(state)==='unload'?UNLOAD_PORTERS:2}.`:stockStores(state).some(store=>buildingKey(store)===buildingKey(b))?'':`Назначено работников: ${state.citizens.filter(c=>c.work===buildingKey(b)).length}.`}</p>${!singleLevel&&levelOf(b)<3?`<h4>Цена улучшения до ${levelOf(b)+1}</h4>${costs(cost,true,b.type!=='house')}<small>${levelOf(b)===1?'II уровень: сырцовая кладка':'III уровень: обожжённая кладка, новый сырец не нужен'}</small>`:''}<button class="upgrade-button" id="upgrade-building" ${reason?'disabled':''}>${singleLevel?'Один уровень':levelOf(b)>=3?'Максимальный уровень':`Улучшить до ${levelOf(b)+1}`}</button><small id="upgrade-reason">${esc(reason||'Материалы резервируются сразу.')}</small>`;
 if(!q||q.kind!=='new')$('building-controls').insertAdjacentHTML('afterbegin',votivePanel(b)+guardControl(b)+yardPanel(state,b,language)+staffingControl(b)+stockAccountControl(b));
 const line=productionLineFor(b);
 if(line!==undefined&&isOperational(b)){
  const trail=document.createElement('button');
  trail.className='management-button';trail.dataset.productionTrail='';
  trail.textContent=tr('Цепочка производства ↗','Production chain ↗');
  trail.onclick=()=>{$('tile-detail').querySelector('.detail-close').click();refreshCouncil.openProduction(line,buildingKey(b));};
  $('building-controls').prepend(trail);
 }
 const hire=$('building-controls').querySelector('[data-yard-hire]');
 if(hire)hire.onclick=()=>{
  const id=Number(hire.dataset.yardHire);
  if(!b.threshingYard||yardCandidates(state,b)[0]?.worker.id!==id){
   updateDetail();toast(tr('Кандидат изменился. Проверь новый список.','Candidate changed. Check the updated list.'));return;
  }
  const select=$('building-controls').querySelector('[data-pin-building]');
  if(select&&!select.disabled){select.value=String(id);select.dispatchEvent(new Event('change',{bubbles:true}));}
 };
 const yardToggle=$('building-controls').querySelector('[data-yard-toggle]');
 if(yardToggle)yardToggle.onclick=()=>{
  const enable=!b.threshingYard;
  if(mutate(setThreshingYard(state,buildingKey(b),enable),enable?tr('Молотильный двор открыт','Threshing yard opened'):tr('Место писца восстановлено','Scribe desk restored')))updateDetail();
 };
 if(receiptsOpen){const receipts=$('building-controls').querySelector('[data-granary-receipts]');if(receipts)receipts.open=true;}
 const marks=cultSign(state,b);
 if(marks.length)$('building-controls').insertAdjacentHTML('afterbegin',`<section class="staffing-panel" data-cult-sign><h4>Глиняная табличка культа</h4><p>${marks.map(mark=>`${mark.label} · ${esc(mark.name)}`).join('<br>')}</p></section>`);
 if(b.type==='field'){
  const description=$('tile-detail').querySelector('.map-card-description');
  if(description)description.textContent=buildingPresentation(state,b).desc;
  const patch=fieldPatches(state.buildings).get(b)?.group;
  const grouped=patch?.plots.length>1;
  $('tile-detail').querySelector('.map-card-heading h3').textContent=grouped?'Общее поле':buildingPresentation(state,b).name;
  if(grouped){const production=$('tile-detail').querySelector('.map-card-production');production.textContent=`Участок · ${production.textContent}`;}
  const summary=$('field-group-summary');
  setHTML(summary,grouped?fieldGroupDetail(patch,b):'');
  $('building-controls').insertAdjacentHTML('afterbegin',`<p>Посадка участка · ${esc(CROP_NAMES[fieldCropKind(b)])}. Семена привозят со склада. Снопы обмолачивают на току. Зерно доставляют в общий запас.</p><button data-open-food-plan>Прогноз еды и семена</button>`);
  if(isOperational(b)){
   const trail=document.createElement('button');
   trail.className='management-button';trail.dataset.grainTrail='';
   trail.textContent=tr('Путь зерна на карте ↗','Trace grain on map ↗');
   trail.onclick=()=>{$('tile-detail').querySelector('.detail-close').click();refreshCouncil.openChain(buildingKey(b));};
   $('building-controls').prepend(trail);
  }
  for(const button of summary.querySelectorAll('[data-field-plot]'))button.onclick=()=>{
   const plot=patch.plots.find(plot=>buildingKey(plot)===button.dataset.fieldPlot);
   if(!plot)return;
   inspected={x:plot.x,y:plot.y};renderer.focusOn(plot.x,plot.y);detail('field',false,plot);
  };
 }
 const gifted=giftAmount(b.giftStock);
 if(gifted>0)$('building-controls').insertAdjacentHTML('afterbegin',`<p class="abundance-store-mark">${resourceIcon('grain')} Дарственное зерно · ${foodAmount(gifted)}</p>`);
 if(!q||q.kind!=='new')$('building-controls').insertAdjacentHTML('afterbegin',productionReadout(state,b,language)+buildingProductionHistoryHTML(state,b)+buildingInventoryHTML(inventory,{includeStorage:!showStock,compactStorage:true,house:isResidence(b),production:!!Object.keys(BUILDINGS[b.type]?.output||{}).length}));
 if(freightCartCapacity(b))$('building-controls').insertAdjacentHTML('afterbegin',`<p>Грузовая тележка · ${availableFreightCarts(state,b)?'свободна во дворе':'у носильщика'}</p>`);
 if(b.type==='coppersmith'&&isOperational(b)){
  const product=artisanOutput(b),busy=b.artisan.stage!=='idle';
  $('building-controls').insertAdjacentHTML('afterbegin',`<label class="staffing-panel">Следующая партия <select data-copper-product ${busy?'disabled':''}>${COPPER_PRODUCTS.map(k=>`<option value="${k}"${k===product?' selected':''}>${esc(resourceLabel(k))}</option>`).join('')}</select>${busy?' · сначала завершится текущая партия':''}</label>`);
  const selector=$('building-controls').querySelector('[data-copper-product]');
  selector.onchange=()=>{if(!mutate(setCopperProduct(state,b,selector.value),'Выбрано орудие для следующей партии'))selector.value=product;};
 }
 if(b.type==='field'&&!q&&soilCareEnabled(state)){
  const key=buildingKey(b),water=fieldWater(state,b),year=fieldRestYear(state,b);
  const rest=b.soil?.restYear===year,salt=Math.round((b.soil?.salt||0)*100),next=Math.round(nextFieldSalt(state,b,water)*100);
  const diagnosis=salt>25?'Соль снижает урожай':next>25?'После лета возможны потери урожая':'Поле пока даёт полный урожай';
  $('building-controls').insertAdjacentHTML('afterbegin',`<section class="staffing-panel"><h4>Почва</h4><p>Засоление ${salt}% · ${diagnosis}. ${water.drained?'Дренаж отводит воду.':'Для дренажа нужен соседний отвод, связанный с водоёмом.'}</p><button id="field-rest" type="button">${rest?'Отменить отдых':'Оставить поле под паром'} · год ${year}</button></section>`);
  $('field-rest').onclick=()=>{ $('field-rest').blur();mutate(setFieldRest(state,key,!rest),rest?'Отдых поля отменён':'Запланирован отдых поля'); };
 }
 if(b.type==='field'&&isOperational(b)&&canalMaintenanceEnabled(state)){
  const key=buildingKey(b),allocation=fieldWaterAllocation(state,b);
  const shown=shownSupplyRoute?.resource==='irrigation'&&shownSupplyRoute.key===key;
  const signature=allocation.path.join('|');
  if(shown&&signature!==shownSupplyRoute.route.signature)clearSupplyRoute();
  const visible=shown&&!!shownSupplyRoute;
  const fieldLinks=ids=>ids.map(id=>`<button type="button" class="resident-link" data-water-field="${id}">Поле ${id}</button>`).join(' · ');
  const changes=[allocation.gained.length?`Получат долю: ${fieldLinks(allocation.gained)}.`:'',
   allocation.lost.length?`Уступят долю: ${fieldLinks(allocation.lost)}.`:''].filter(Boolean).join(' ');
  const dispute=allocation.lost.some(id=>id!==key)||allocation.gained.some(id=>id!==key);
  const crop=b.crop;
  const grain=crop?`<p>Обмолочено ${rounded(crop.threshed)} ед. · осталось в поле ${rounded(crop.remaining)} ед.</p>`:'';
  const crisis=state.waterCrises?.find(record=>record.fields.some(field=>field.key===key&&field.order===(b.built?.order??null)));
  const aid=(dispute||crisis)&&state.civicOrder?`<button type="button" class="management-button" id="field-civic-aid">${crisis?'Открыть решение о поливе':state.civicOrder.case?'Открыть просьбу двора':'Открыть дела общины'}</button>`:'';
  $('building-controls').insertAdjacentHTML('afterbegin',`<section class="staffing-panel water-logistics-panel"><h4>Распределение полива</h4><p>${status}</p>${grain}
  ${allocation.path.length?`<small>Путь воды: ${allocation.path.map(id=>`<button type="button" class="resident-link" data-water-cell="${id}">${id}</button>`).join(' → ')}</small><button type="button" class="management-button" id="field-water-route" aria-pressed="${visible}">${visible?'Скрыть путь воды':'Показать путь воды'}</button>`:''}
  ${allocation.connected||allocation.selected?`<p>${changes||'При переключении список орошаемых полей сохранится.'}</p><button class="management-button" id="field-water-priority" type="button" aria-pressed="${allocation.selected}">${allocation.selected?'Снять приоритет полива':'Дать этому полю приоритет'}</button>`:''}${aid}</section>`);
  for(const button of $('building-controls').querySelectorAll('[data-water-field]'))button.onclick=()=>{
   const field=state.buildings.find(item=>item.type==='field'&&buildingKey(item)===button.dataset.waterField);
   if(!field)return;
   clearSupplyRoute();renderer.focusOn(field.x,field.y);
   inspected={x:field.x,y:field.y};detail(field.type,false,field);
  };
  $('field-civic-aid')?.addEventListener('click',()=>showCivicOrder(undefined,undefined,crisis));
  $('field-water-route')?.addEventListener('click',()=>{
   if(visible)clearSupplyRoute();
   else{
    const points=allocation.path.map(cell=>{const [x,y]=cell.split(',').map(Number);return {x,y};});
    points.push({x:b.x,y:b.y});
    drawSupplyRoute(key,'irrigation',{home:b,points,signature});
   }
   updateDetail();
  });
  $('field-water-priority')?.addEventListener('click',()=>mutate(setFieldWaterPriority(state,b),'Распределение полива обновлено'));
 }
 if(['clay','quarry'].includes(b.type)&&isStrictSumer(state)){
  const kind=b.type==='quarry'?'stone':'clay',rows=extractionSources(state,b).map(source=>{
   const {stock,capacity}=extractionStock(state,source,kind);
   return `<li>${source.x}, ${source.y} · ${rounded(stock)} / ${capacity}${stock<=1e-8?' · исчерпана':''}</li>`;
  }).join('');
  $('building-controls').insertAdjacentHTML('afterbegin',`<section class="staffing-panel"><h4>${kind==='stone'?'Залежи камня':'Залежи глины'}</h4><ul>${rows}</ul></section>`);
 }
 if(b.type==='garden'&&b.deposit&&isStrictSumer(state)){
  const rows=extractionSources(state,b).map(source=>{const {stock,capacity}=extractionStock(state,source,'dates');return `<li>${source.x}, ${source.y} · ${rounded(stock)} / ${capacity}</li>`;}).join('');
  $('building-controls').insertAdjacentHTML('afterbegin',`<section class="staffing-panel"><h4>Финики на пальмах</h4><ul>${rows}</ul><small>Новый урожай созревает осенью.</small></section>`);
 }
 if(b.type==='reed'&&(!q||q.kind==='upgrade')&&isStrictSumer(state)){
  const controls=$('building-controls'),sources=extractionSources(state,b);
  controls.insertAdjacentHTML('afterbegin',sources.map(source=>reedBedHTML(reedStatus(state,source.x,source.y),REED_CAPACITY,`${source.x}, ${source.y}`)).join(''));
  controls.querySelectorAll('[data-reed-rest]').forEach((button,i)=>{const source=sources[i];button.onclick=()=>{button.blur();mutate(closeReedBed(state,source.x,source.y),'Сбор тростника закрыт на два дня');};});
 }
 if(b.type==='logging'&&(!q||q.kind==='upgrade')&&isStrictSumer(state)){
  const controls=$('building-controls'),forests=extractionSources(state,b).map(p=>forestFor(state,p.x,p.y)).filter(Boolean);
  const rows=forests.map(forest=>{const status=forestStock(state,forest),limit=forestCapacity(state,forest);
   return `<p>Роща ${esc(forest)} · остаток ${rounded(status.stock)} / ${limit}${status.resting?` · отдых ещё ${Math.ceil(status.seconds)} с`:''}.</p><button type="button" data-forest-rest="${esc(forest)}" ${status.resting||status.stock>=limit?'disabled':''}>Закрыть рубку на три дня</button>`;
  }).join('');
  controls.insertAdjacentHTML('afterbegin',`<section class="staffing-panel"><h4>Лесные угодья</h4>${rows||'<p>У этого двора нет доступной рощи.</p>'}<small>Роща за три дня отдыха восстанавливает до ${FOREST_RECOVERY} ед.</small></section>`);
  controls.querySelectorAll('[data-forest-rest]').forEach(button=>{button.onclick=()=>{button.blur();mutate(closeForestForRest(state,b,button.dataset.forestRest),'Рубка закрыта на три дня');};});
 }
 if(b.type==='fishing'&&(!q||q.kind==='upgrade')&&isStrictSumer(state)){
  const origin=networkFor(state).ports.find(p=>p.building===b),grounds=fisheryOptions(state,origin);
  const rows=grounds.map(g=>{
   const label=g.key.startsWith('river:')?`Речной участок №${Number(g.key.slice(6))+1}`:`Озеро · ${g.key.slice(5)}`;
   return `<p>${esc(label)} · запас ${rounded(g.stock)} / 48${g.resting?` · отдых ещё ${Math.ceil(g.seconds)} с`:''}</p><button type="button" data-fishery-rest="${esc(g.key)}" ${g.resting||g.stock>=48?'disabled':''}>Закрыть лов на сутки</button>`;
  }).join('');
  $('building-controls').insertAdjacentHTML('afterbegin',`<section class="staffing-panel"><h4>Рыбные угодья</h4>${rows||'<p>Из двора нет подхода к воде.</p>'}<small>Запас общий для всех дворов у участка. За сутки отдыха восстановится до 18 ед. Другие участки остаются открыты.</small></section>`);
  $('building-controls').querySelectorAll('[data-fishery-rest]').forEach(el=>el.onclick=()=>{el.blur();mutate(closeFishingGround(state,b,el.dataset.fisheryRest),'Лов закрыт на сутки');});
 }
 if(b.type==='canal'&&!q&&canalMaintenanceEnabled(state)){
  const worker=state.citizens.find(c=>c.work===buildingKey(b));
  const silt=Math.round((b.silt||0)*100);
  $('building-controls').insertAdjacentHTML('afterbegin',`<section class="staffing-panel"><h4>Состояние русла</h4><p>Ил ${silt}% · пропускная способность ${canalShares(b)} из 3 долей</p>${b.canalCleaning?`<small>${worker?`Работник · ${resident(worker)}`:'Наряд ждёт свободного взрослого и доступной дороги'}</small>`:`<button id="clean-canal" type="button" ${silt?'':'disabled'}>Заказать расчистку</button>`}</section>`);
  const allocation=canalWaterAllocation(state,b);
  if(allocation)$('building-controls').insertAdjacentHTML('afterbegin',`<section class="staffing-panel water-logistics-panel"><h4>Поток на участке</h4><p>${allocation.fields.length} из ${allocation.capacity} долей заняты</p><small>${allocation.fields.length?`Вода идёт к полям ${allocation.fields.map(id=>`<button type="button" class="resident-link" data-water-cell="${id}">${id}</button>`).join(' · ')}`:'Поля через этот участок сейчас не получают воду.'}</small></section>`);
  const outlet=irrigationFor(state).outlets.has(buildingKey(b));
  $('building-controls').insertAdjacentHTML('afterbegin',`<section class="staffing-panel"><p>${b.drain?(outlet?'Дренаж соединён с водоёмом':'Дренаж ждёт выхода к водоёму'):'Канал подаёт воду полям. Отвод дренажа работает отдельно.'}</p><button id="canal-drain" type="button">${b.drain?'Вернуть канал к поливу':'Использовать как дренаж'}</button></section>`);
  $('canal-drain').onclick=()=>{ $('canal-drain').blur();mutate(setCanalDrain(state,buildingKey(b),!b.drain),b.drain?'Канал возвращён к поливу':'Участок отведён под дренаж'); };
  const clean=$('clean-canal');
  if(clean)clean.onclick=()=>{clean.blur();mutate(queueCanalCleaning(state,buildingKey(b)),'Назначена расчистка канала');};
 }
 for(const button of $('building-controls').querySelectorAll('[data-water-cell]'))button.onclick=()=>{
  const [x,y]=button.dataset.waterCell.split(',').map(Number),target=buildingAt(state,x,y);
  if(!target)return;
  inspected={x,y};renderer.focusOn(x,y);detail(target.type,false,target);
 };
 if(b.type==='tailor'&&(!q||q.kind==='upgrade')){$('building-controls').insertAdjacentHTML('afterbegin','<button id="inspire-tailor">Вдохновить мастера одежды</button>');$('inspire-tailor').onclick=()=>showManagement('residents');}
 if(['shrine','ziggurat'].includes(b.type)&&(!q||q.kind==='upgrade')){const students=state.citizens.filter(c=>c.school===buildingKey(b));$('building-controls').insertAdjacentHTML('afterbegin',`<div class="market-readout"><b>Обучение лекарей · ${students.length}</b><p>${students.map(c=>`${resident(c)} · ${Math.floor(c.medicine.study/STUDY_SECONDS*100)}% · ${c.phase==='studying'?'учится':'в пути'}`).join('<br>')||'Ученики приходят после успешного вдохновения профессией «Лекарь».'}</p></div>`);}
 if(b.humanWaterProject){
  const project=b.humanWaterProject;
  const origin=state.buildings.find(home=>isResidence(home)&&buildingKey(home)===project.home&&
   (project.homeId===undefined||project.homeId===home.waterEntityId));
  $('building-controls').insertAdjacentHTML('afterbegin',waterProjectProgress(b,origin,true));
  const originLink=$('building-controls').querySelector('[data-water-project-origin]');
  if(originLink)originLink.onclick=()=>{
   if(state.buildings.includes(origin))showSupplyHome(project.home,'water');
  };
 }
 if(b.type==='waterpoint'&&(!q||q.kind==='upgrade'))$('building-controls').insertAdjacentHTML('afterbegin',`<div class="market-readout"><b>Вода кварталу</b>${(q||state.calendarDaysPerMonth!==1)&&(state.depthSupply||b.waterReserve)?`<p>Местный запас · ${Number((b.waterReserve||0).toFixed(1))} / ${WATERPOINT_CAPACITY}</p>`:''}<p>Водоносы набирают воду у берега и несут в дома, кирпичные, гончарные и пивоваренные дворы.</p><small>Нужны жители с профессией «Водонос». Вода хранится у получателей; общий склад её не хранит.</small></div>`);
 if(b.type==='waterpoint'&&!q&&state.calendarDaysPerMonth===1){
  const root=$('building-controls'),enabled=!!state.neighborWaterAid;
  root.insertAdjacentHTML('afterbegin',`<section class="market-readout"><b>${tr('Помощь соседей · весь город','Neighbor water aid · citywide')}</b>
   <p>${tr('Если в доме нет воды и жители хотят пить, свободный сосед может сходить к берегу. У его семьи должно быть воды на полтора дня. Это может задержать другие работы.','When a thirsty household runs dry, a nearby adult can fetch river water if their family has 1.5 days in reserve. Other work may be delayed.')}</p>
   <button class="management-button" data-neighbor-water aria-pressed="${enabled}">${enabled?tr('Отключить помощь','Disable aid'):tr('Включить помощь','Enable aid')}</button></section>`);
  const filling=!!state.fillWaterReserves;
  const incoming=state.citizens.find(c=>c.waterTrip?.target===buildingKey(b));
  root.insertAdjacentHTML('afterbegin',`<section class="market-readout"><b>${tr('Запас водозабора','Waterpoint reserve')} · ${Number((b.waterReserve||0).toFixed(1))} / ${WATERPOINT_CAPACITY}</b>
   ${incoming?`<p>${tr('За водой','Fetching water')} · ${resident(incoming)}</p>`:''}
   <p>${tr('Во всём городе свободные водоносы наполняют пустые сосуды после назначения доставок. Запас расходуется на следующие рейсы.','Across the city, idle carriers refill empty jars after deliveries are assigned. The next trips draw from the reserve.')}</p>
   <button class="management-button" data-fill-water aria-pressed="${filling}">${filling?tr('Остановить пополнение','Stop refilling'):tr('Запасать воду','Store water')}</button></section>`);
  root.querySelector('[data-fill-water]').onclick=()=>{
   if(mutate(setWaterReserveFilling(state,!filling),filling?tr('Начатые рейсы продолжатся','Current trips will finish'):tr('Водоносы будут запасать воду','Water storage enabled')))updateDetail();
  };
  root.querySelector('[data-neighbor-water]').onclick=()=>{
   if(mutate(setNeighborWaterAid(state,!enabled),enabled?tr('Новые рейсы помощи отключены','New aid trips disabled'):tr('Помощь соседей включена','Neighbor aid enabled')))updateDetail();
  };
 }
 if(b.type==='musicHouse'&&!q){const p=musicPerformance(state,b);$('building-controls').insertAdjacentHTML('afterbegin',`<div class="music-hint">${p.playing?`Играет ${resident(p.musician)} · литофон${p.lyrist?`<br>${resident(p.lyrist)} · лира`:""}`:'Музыка молчит: назначь взрослого, вдохнови музыкантом и дождись его на месте днём.'}<br>Тихий звук слышен рядом с двором, если включён звук игры. Каменные лепестки — художественный инструмент.</div>`);}
 if(b.type==='healer'&&(!q||q.kind==='upgrade')){const doctors=state.citizens.filter(c=>c.work===buildingKey(b)),doctor=doctors[0],patients=state.citizens.filter(c=>c.clinic===buildingKey(b));$('building-controls').insertAdjacentHTML('afterbegin',`<div class="market-readout"><b>${!doctors.length?'Нужен обученный лекарь: вдохнови жителя и дождись учёбы в храме':!isWorkday(state.simTime)?'Ночь · лекарь отдыхает':!doctors.some(c=>c.phase==='working')?'Лекарь идёт на работу':availableFood(state)<=0||state.resources.reed<=0?'Лечение приостановлено: нужна еда и тростник':'Лекарь принимает'}</b>${doctor?`<p>${resident(doctor)} · лекарь уровня ${medicalLevel(doctor)}/5</p>${medicalReadout(doctor)}`:''}<p>Пациенты: ${patients.length} / ${1+levelOf(b)}<br>${patients.map(c=>`${resident(c)} · ${Math.round(c.health)}% → ${c.careGoal||85}% · ${c.phase==='treatment'?'лечится':'в пути'}`).join('<br>')||'Нет пациентов'}</p><small>На 10 здоровья: ${Number((.4*healingCost(doctor||{})).toFixed(2))} еды + ${Number((.2*healingCost(doctor||{})).toFixed(2))} тростника. Мастерство ускоряет лечение, экономит припасы и повышает предел здоровья. Уровень растёт каждый год с практикой, до пятого.</small><button id="inspire-healer">Вдохновить лекаря</button></div>`);$('inspire-healer').onclick=()=>showManagement('residents');}
 if(['market','harbor'].includes(b.type)&&(!q||q.kind==='upgrade')){$('building-controls').insertAdjacentHTML('afterbegin',`<div class="market-readout"><b>${esc(state.trade.caravan?.market===buildingKey(b)?marketStatus(state)||'Торговля открыта · товары разгружены':b.type==='harbor'?'Пристань ждёт следующую грузовую лодку':'Рынок ждёт следующий караван')}</b>${deliveryOverview(buildingKey(b))}<button class="market-open-trade" id="market-open-trade">Открыть торговлю</button></div>`);$('market-open-trade').onclick=showTrade;bindSaleCancellations($('building-controls'));}
 if(!q||q.kind!=='new')$('building-controls').insertAdjacentHTML('beforeend',`<button class="management-button danger" id="demolish-building" ${demolitionReason?'disabled':''}>Снести здание</button>${demolitionReason?`<small class="blocked-reason">${esc(demolitionReason)}</small>`:''}`);
 if((!q||q.kind==='upgrade')&&stockStores(state).some(store=>buildingKey(store)===buildingKey(b))){$('building-controls').insertAdjacentHTML('afterbegin',storePolicy(b));bindStorePolicy($('building-controls'));}
 if(b.type==='harbor'&&q?.kind!=='new'){
  $('building-controls').insertAdjacentHTML('afterbegin',`<section class="staffing-panel"><h4>Обслуживание лодок</h4><p data-harbor-capacity>Глубина причала · уровень ${levelOf(b)}. Вместимость нового речного рейса · ×${harborCargoMultiplier(state,b)} для дерева и камня.</p><p>${b.boatWear?'Износ · разгрузка занимает до 8 секунд симуляции.':'Готово к рейсу · разгрузка занимает 4 секунды симуляции.'}</p>${b.boatWear&&!q?`${costs(boatRepairCost)}<button type="button" id="repair-harbor-boat">Заказать обслуживание</button>`:''}</section>`);
  if(isStrictSumer(state)){
   $('building-controls').insertAdjacentHTML('afterbegin',`<section class="staffing-panel" data-harbor-tender><h4>Перегрузочная лодка</h4><p>${b.boatTender?'Лодка готова. В маловодье следующий рейс может привезти больше груза.':q?.kind==='boat'?'Жители собирают лодку.':'В маловодье увеличивает вместимость следующего рейса на один уровень, до ×3.'}</p>${!q&&!b.boatTender?`${costs(boatTenderCost)}<button type="button" id="build-harbor-tender">Заказать лодку</button>`:''}</section>`);
   if($('build-harbor-tender'))$('build-harbor-tender').onclick=()=>mutate(buildHarborTender(state,b),'Постройка лодки заказана');
  }
  if($('repair-harbor-boat'))$('repair-harbor-boat').onclick=()=>mutate(repairHarborBoat(state,b),'Обслуживание лодок заказано');
 }
 if(b.type==='fishing'&&isOperational(b)){
  const rack=b.fishRack,batch=rack?.batch,ready=dryFishAmount(b);
  $('building-controls').insertAdjacentHTML('afterbegin',`<section class="staffing-panel" data-fish-rack><h4>Рама для сушки рыбы</h4>
   <p>${batch?`На раме · ${foodAmount(batch.amount)} меры, партия №${batch.id}. ${weatherAt(state).type==='rain'?'Дождь · сушка ждёт сухой погоды.':`Осталось ${Math.ceil(batch.remaining)} с сушки.`}`:'Рама свободна.'}
   ${ready?`Готово к вывозу в амбар · ${foodAmount(ready)}.`:''}</p>
   <button type="button" id="fish-rack-toggle" aria-pressed="${!!rack?.enabled}">${rack?.enabled?'Оставлять следующие уловы свежими':'Сушить часть следующих уловов'}</button>
   <small>Свободная рама принимает 2 меры из улова от 4 мер. Остальная рыба сразу доступна для еды. Готовую партию носильщик относит в связанный амбар.</small></section>`);
  $('fish-rack-toggle').onclick=()=>{const enable=!rack?.enabled;mutate(setFishRackEnabled(state,b,enable),enable?'Рама открыта для следующего улова':'Следующие уловы пойдут свежими');};
 }
 if(b.type==='granary'&&isOperational(b)){
  const last=b.lastFishReceipt;
  $('building-controls').insertAdjacentHTML('afterbegin',`<section class="staffing-panel" data-fish-reserve><h4>Запас сушёной рыбы</h4>
   <p>Пайки · ${foodAmount(dryFishAmount(b))} / ${FISH_RESERVE_CAPACITY}${last?`<br>Партия №${last.id} · двор ${esc(last.yard)} · принято ${foodAmount(last.amount)} · ${resident(last.carrier)}`:''}</p>
   <button type="button" id="fish-reserve-release" aria-pressed="${!!b.fishReserveOpen}">${b.fishReserveOpen?'Оставить запас до нехватки еды':'Выдавать пайки семьям сейчас'}</button>
   <small>Когда на связанных складах кончится доступная еда, амбар начнёт выдавать запас. Пайки относят семьям, которым нужны продукты.</small></section>`);
  $('fish-reserve-release').onclick=()=>mutate(setFishReserveOpen(state,b,!b.fishReserveOpen),'Порядок выдачи пайков сохранён');
 }
 if(isResidence(b)&&b.lastFishRation){
  const r=b.lastFishRation;
  $('building-controls').insertAdjacentHTML('afterbegin',`<section class="staffing-panel" data-home-dry-fish><h4>Последняя выдача сушёной рыбы</h4>
   <p>Партия №${r.id} · рыбацкий двор ${esc(r.yard)} → амбар ${esc(r.granary)} → семейная кладовая.<br>Доставлено ${foodAmount(r.amount)} · ${resident(r.carrier)}.</p></section>`);
 }
 if(b.type==='harbor'&&isOperational(b)&&isStrictSumer(state)){
  const river=riverStoreView(state,b),ferryPhase=river.ferry&&localFerryVessel(state)?.phase,controls=$('building-controls'),destinations=river.destinations;
  controls.insertAdjacentHTML('afterbegin',`<section class="staffing-panel water-logistics-panel"><h4>Сушёная рыба и местная переправа</h4>
   <p>Запас на пристани <b>${foodAmount(river.dried)} / ${DRIED_FISH_CAPACITY}</b></p>
   ${river.batch?`<p>На сушке ${foodAmount(river.batch.amount)} · ещё ${Math.ceil(river.batch.remaining)} с</p>`:'<button type="button" class="management-button" id="dry-fish">Высушить 2 меры свежего улова</button>'}
   ${river.dried>0?'<button type="button" class="management-button" id="release-dried-fish">Передать рыбу в пищевой запас</button>':''}
   ${river.ferry?`<p>${ferryPhase==='unloading'?'Разгрузка':'В пути'} ${foodAmount(river.ferry.amount)} · ${esc(river.ferry.from)} → ${esc(river.ferry.to)}</p><button type="button" class="management-button" id="show-local-ferry">Показать лодку</button>`:''}
   ${river.ferry?'':b.boatTender&&!b.boatWear&&!state.localFerry&&river.dried>0&&destinations.length?`<form id="local-ferry-form"><label>Принимающая пристань <select name="dock">${destinations.map(to=>`<option value="${buildingKey(to)}">Пристань ${to.x}, ${to.y}</option>`).join('')}</select></label><button type="submit" class="management-button">Отправить лодку · до 6 мер</button></form>`:'<small>Для местного рейса нужны сушёный улов, исправная перегрузочная лодка и свободное место на другой пристани.</small>'}</section>`);
  $('show-local-ferry')?.addEventListener('click',()=>{
   const vessel=localFerryVessel(state);
   if(vessel)renderer.focusOn(vessel.x,vessel.y);
  });
  $('dry-fish')?.addEventListener('click',()=>mutate(startFishDrying(state,b),'Свежий улов отправлен на сушку'));
  $('release-dried-fish')?.addEventListener('click',()=>mutate(releaseDriedFish(state,b),'Рыба передана в пищевой запас'));
  $('local-ferry-form')?.addEventListener('submit',event=>{event.preventDefault();const key=event.currentTarget.elements.dock.value;document.activeElement?.blur();mutate(launchLocalFerry(state,b,key),'Лодка с сушёной рыбой отправилась');});
 }
 if(!q&&isStrictSumer(state)&&b.type==='harbor'){
  const repair=b.boatWear?'repair':null,actions=[...repair?[repair]:[],...b.boatTender?[]:['boat']];
  for(const kind of actions){
   const cost=joineryBoatCost(kind),id=`joinery-harbor-${kind}`,short=Object.entries(cost).some(([k,v])=>state.resources[k]<v);
   $('building-controls').insertAdjacentHTML('beforeend',`<section class="staffing-panel"><h4>${kind==='repair'?'Ремонт из готовых деталей':'Лодка из готовых деталей'}</h4>${costs(cost)}<button type="button" id="${id}" ${short?'disabled':''}>Заказать с деталями · ${kind==='repair'?5:8} с труда</button></section>`);
   $(id).onclick=()=>mutate(kind==='repair'?repairHarborBoat(state,b,{joinery:true}):buildHarborTender(state,b,{joinery:true}),'Детали зарезервированы для лодочных работ');
  }
 }
 if(!q&&isStrictSumer(state)&&joineryUpgradeTypes.includes(b.type)&&levelOf(b)<3){
  const reason=canUpgrade(state,b,{joinery:true});
  $('building-controls').insertAdjacentHTML('beforeend',`<section class="staffing-panel"><h4>Улучшение с готовыми деталями</h4>${costs(joineryUpgradeCost(b))}<p>Детали сокращают строительный труд на четверть.${['granary','depot'].includes(b.type)?' Плотные двери уменьшают потери при разливе.':''}</p><button type="button" id="upgrade-with-joinery" ${reason?'disabled':''}>Улучшить с деталями</button>${reason?`<small>${esc(reason)}</small>`:''}</section>`);
  $('upgrade-with-joinery').onclick=()=>{if(mutate(upgrade(state,b.x,b.y,{joinery:true}),'Детали зарезервированы для улучшения'))detail(b.type,false,b);};
 }
 if(b.type==='pottery'&&isStrictSumer(state)){
  const controls=$('building-controls');
  controls.insertAdjacentHTML('afterbegin',`<p>${tr('Крытая сушильня · сушка в дождь на 50% скорости','Covered drying · half speed in rain')}</p>${b.coveredDryer?tr('Навес установлен','Shelter installed'):q?'':'<button id="order-dryer" class="management-button">'+tr('Построить · 4 дерева + 8 тростника','Build · 4 wood + 8 reeds')+'</button>'}`);
  if($('order-dryer'))$('order-dryer').onclick=()=>{if(mutate(orderDryer(state,b),tr('Навес заказан','Shelter ordered')))detail(b.type,false,b);};
 }
 if(!q&&b.floodDamage)$('building-controls').insertAdjacentHTML('afterbegin',floodRepairControl(b));bindManagement($('building-controls'));bindFloodRepair(b);if($('upgrade-building'))$('upgrade-building').onclick=()=>{if(mutate(upgrade(state,b.x,b.y),'Заказ на улучшение создан'))detail(b.type,false,b);};if($('demolish-building'))$('demolish-building').onclick=()=>confirmRemoval(b,true);
}
function vowMemoryHTML(id){
 const history=state.supplyVows?.history||[];
 for(let i=history.length-1;i>=0;i--){
  const vow=history[i];
  if(vow.outcome!=='fulfilled'&&vow.outcome!=='partial')continue;
  const t=vow.targets.find(t=>t.delivery&&(t.delivery.witness===id||t.delivery.recipient===id));
  if(t)return `<small>Обет снабжения · двор ${esc(t.home)} · доставил ${resident(t.delivery.witness)} · ${vowOutcomes[vow.outcome]}</small>`;
 }
 return '';
}
function medicalMemoryHTML(p){
 if(!p)return '';
 return [p.medicalRecovery?`Вышел из тяжёлого состояния после лечения у ${resident(p.medicalRecovery.id)}`:'',p.medicalAid?`Помог выйти из тяжёлого состояния: ${resident(p.medicalAid.id)}`:''].filter(Boolean).map(line=>`<small>${line}</small>`).join('');
}
function confirmWaterProjectPlacement({x,y}){
 const {organizerId,requesterId,sourceHome}=waterProjectDraft,offer=waterProjectProposal(state,organizerId,requesterId,x,y,[],sourceHome);
 if(!offer.ok){toast(offer.reason);return;}
 const organizer=state.citizens.find(c=>c.id===organizerId);
 const helpers=state.citizens.filter(c=>c.id!==organizerId&&offer.reachableHomes.has(c.home)&&!waterProjectOrganizerReason(state,c));
 const stockPreview=Object.entries(offer.availableStock).map(([material,available])=>
  `<li>${esc(label(material))} · нужно ${foodAmount(offer.cost[material])}, доступно ${foodAmount(available)}</li>`).join('');
 const helperChoice=helpers.length?`<label>Помощники · до трёх, необязательно<select id="water-project-helpers" multiple size="4">${helpers.map(c=>`<option value="${c.id}">${esc(displayName(state,c.id))}</option>`).join('')}</select></label><p>Помощники займутся доставкой и стройкой, когда закончат домашние дела. На это время они отложат другую свободную работу.</p>`:'<p>Свободных помощников пока нет. Организатор может начать стройку.</p>';
 openDialog('water-project',`<h2>Водозабор для двора</h2><p>${esc(displayName(state,organizer.id))} возглавит стройку на участке ${x}, ${y}. Материалы зарезервируют на доступных складах. После стройки назначь водоноса.</p><section data-water-project-stock><h3>Материалы на доступных складах</h3><ul>${stockPreview}</ul></section>${helperChoice}${helpers.length&&!state.waterProjectDream?`<p>Общий сон соберёт участников к рассвету. Цена — ${WATER_DREAM_COST} веры.</p><button type="button" id="send-water-project-dream">Послать общий сон</button>`: ''}<p id="water-project-error" role="alert"></p><button id="approve-water-project">Начать стройку</button> <button id="cancel-water-project">Выбрать другое место</button>`);
 $('cancel-water-project').onclick=closeDialog;
 const selectedHelpers=()=>[...($('water-project-helpers')?.selectedOptions||[])].map(option=>Number(option.value));
 const sendDream=$('send-water-project-dream');
 if(sendDream)sendDream.onclick=()=>{
  const result=sendWaterProjectDream(state,organizerId,requesterId,x,y,selectedHelpers(),sourceHome);
  if(!result.ok){$('water-project-error').textContent=result.reason;return;}
  closeDialog();choose('waterpoint');mutate(result,'Жители обсудят общий сон на рассвете');
 };
 $('approve-water-project').onclick=()=>{
  const participantIds=selectedHelpers();
  const result=approveWaterProject(state,organizerId,requesterId,x,y,participantIds,sourceHome);
  if(!result.ok){$('water-project-error').textContent=result.reason;return;}
  closeDialog();
  choose('waterpoint');save();update();toast('Жители начали проект водозабора');checkDialogs();
 };
}
function waterProjectProgress(site,home,atStation=false){
 const p=site.humanWaterProject,building=site.construction?.kind==='new',key=buildingKey(site);
 const member=(id,role)=>{
  const c=state.citizens.find(c=>c.id===id);
  const status=!c?'выбыл':!building?'стройка завершена':c.site===key?
   phases[c.phase]||'назначен на стройку':waterProjectOrganizerReason(state,c)||'ожидает свободного места на стройке';
  return `${role} · ${resident(id)} · ${esc(status)}<br>`;
 };
 const helpers=(p.participantIds||[]).map(id=>member(id,'Помощник')).join('');
 const served=(p.witnessHomeIds||[]).length;
 const witnessPlaces=(p.witnessHomePlaces||[]).filter(Boolean).map(esc);
 const witnessSummary=served?`<br>Доставки подтверждены в других дворах · ${served}${witnessPlaces.length?` (${witnessPlaces.join('; ')})`:''}`:'';
 const delivery=p.delivery?`Первая доставка во двор · ${foodAmount(p.delivery.amount)} воды`:building?'Идёт строительство':home?'Построен · '+waterProjectDeliveryWait(state,site,home):'Первоначальный двор снесён или заменён';
 const title=atStation
  ?`Проект жителей · ${home?`<button type="button" class="resident-link" data-water-project-origin>Двор ${esc(p.home)}</button>`:`двор ${esc(p.home)}`}`
  :`<button type="button" class="resident-link" data-water-project-station="${key}" data-water-project-station-id="${site.waterEntityId??''}">Водозабор · ${site.x}, ${site.y}</button>`;
 return `<section data-water-project-progress><p><b>${title}</b><br>${member(p.organizerId,'Организатор')}${helpers}${delivery}${witnessSummary}</p>${building&&!atStation?siteStatus(site):''}</section>`;
}
function waterProjectHousehold(b){
 if(!isStrictSumer(state))return '';
 const projects=state.buildings.filter(site=>{
  const p=site.humanWaterProject;
  return p?.home===buildingKey(b)&&(p.homeId===undefined||p.homeId===b.waterEntityId);
 });
 const activeIds=new Set(projects.map(site=>site.waterEntityId));
 const archive=(state.causalFacts?.water||[]).filter(f=>f.homeId===b.waterEntityId&&!activeIds.has(f.stationId)).reverse().map(f=>
  `<p data-water-delivery-memory><b>Первая доставка из прежнего водозабора · ${esc(f.station)}</b><br>${resident(f.courierId)} · ${foodAmount(f.amount)} воды</p>`).join('');
 const witnesses=state.causalFacts?.waterWitnesses||[];
 const received=witnesses.filter(f=>f.homeId===b.waterEntityId).reverse().map(f=>
  `<p data-project-water-witness><b>Двор получил воду из общего водозабора · ${esc(f.station)}</b><br>${resident(f.courierId)} · ${foodAmount(f.amount)} воды</p>`).join('');
 const status=archive+received+projects.map(site=>waterProjectProgress(site,b)).join('');
 const request=householdWaterRequest(state,b);
 if(!request)return status;
 const response=gameMode(state)==='awakening'&&state.godhood.stage==='recognized'&&state.resources.faith<1
  ?smallWaterResponseReason(state):null;
 const small=response===null?'':response?`<small>${esc(response)}</small>`:'<button type="button" data-small-water-response>Попросить соседа о воде · бесплатно</button><small>Один малый ответ за бытовой цикл. Вода поступит после доставки.</small>';
 const card=status+waterRequestCard(request)+small;
 if(state.buildings.some(site=>site.humanWaterProject&&site.construction?.kind==='new'))return card+'<p>Другой двор уже строит водозабор.</p>';
 const organizers=state.citizens.filter(c=>!waterProjectOrganizerReason(state,c));
 if(!organizers.length)return card+'<p>Для водозабора нужен свободный взрослый строитель с запасом воды дома.</p>';
 return card+`<label>Организатор водозабора <select data-water-organizer>${organizers.map(c=>`<option value="${c.id}">${esc(displayName(state,c.id))}</option>`).join('')}</select></label> <button data-water-project>Выбрать место</button>`;
}
function showHouseholdInitiative(b){
 const offer=householdInitiative(state,b);
 if(!offer.ok){toast(offer.reason);return;}
 const names=offer.members.map(id=>state.citizens.find(c=>c.id===id)?.name).filter(Boolean);
 renderer.focusOn(offer.x,offer.y);
 openDialog('household-initiative',`<h2>Семья предлагает построить малый двор</h2><p>${esc(names.join(', '))} хотят жить отдельно. Они нашли место рядом с домом · ${offer.x}, ${offer.y}.</p>${costs(offer.cost,false)}<p>Четыре места после стройки. Согласие стоит 0 веры. Свободные взрослые из семьи первыми получают подходящую работу на стройке. Семья переедет, когда сможет закончить текущие дела.</p><button id="approve-household-initiative">Согласовать стройку</button> <button id="cancel-household-initiative">Отложить</button>`);
 $('cancel-household-initiative').onclick=closeDialog;
 $('approve-household-initiative').onclick=()=>{
  const result=approveHouseholdInitiative(state,b,offer);
  closeDialog();
  if(mutate(result,'Семья начала стройку малого двора'))renderHousehold(b);
 };
}
function householdInitiativePanel(b,h){
 if(!isStrictSumer(state))return '';
 const related=state.buildings.filter(site=>site.householdInitiative&&(site===b||householdInitiativeFrom(site.householdInitiative,b)));
 return related.map(site=>{
  const project=site.householdInitiative,active=site.construction?.kind==='new';
  const working=active?state.citizens.filter(c=>c.site===buildingKey(site)&&project.members.includes(c.id)):[];
  const team=working.map(c=>`${esc(displayName(state,c.id))} · ${c.siteDuty==='builder'?'строит':'доставляет материалы'}`).join('<br>');
  const first=state.citizens.find(c=>c.id===project.members[0]);
  const reserved=householdInitiativeReserved(project,first);
  const partner=reserved&&state.citizens.find(c=>c.id===project.members[1]);
  const family=!active&&partner?householdMovingFamily(state,first,partner):null;
  const waiting=family&&householdMoveWaitingStatus(state,site,family);
  const status=active?'Идёт стройка':project.settled?'Семья переехала':reserved?'Дом готов · '+(waiting||'семья ещё не переехала'):
   state.citizens.some(c=>c.home===buildingKey(site))?'Поселилась другая семья':'Дом готов · доступен другим семьям';
  const aid=project.firstNeighborAid;
  const origin=aid&&state.buildings.find(home=>isResidence(home)&&home.waterEntityId===aid.originId&&buildingKey(home)===aid.origin);
  const originText=!aid?'':origin
   ?` · <button type="button" class="resident-link" data-household-aid-origin="${esc(aid.origin)}" data-household-aid-origin-id="${aid.originId}">Двор соседа · ${esc(aid.origin)}</button>`
   :` · Прежний двор соседа · ${esc(aid.origin)}`;
  const witness=aid?`<br><span data-household-first-aid>Первая помощь соседей · ${foodAmount(aid.amount)} ${aid.resource==='water'?'воды':'еды'} · ${resident(aid.courierId)}${originText}</span>`:'';
  const title=`Малый двор · ${site.x}, ${site.y}`;
  const destination=site===b?title:`<button type="button" class="resident-link" data-household-project-home="${buildingKey(site)}">${title}</button>`;
  const source=site===b&&project.sourceId!==undefined&&state.buildings.find(home=>
   isResidence(home)&&home.waterEntityId===project.sourceId&&buildingKey(home)===project.source);
  const sourceText=site!==b?'':source
   ?`<br><button type="button" class="resident-link" data-household-project-home="${esc(project.source)}">Исходный двор · ${esc(project.source)}</button>`
   :`<br>Исходный двор · ${esc(project.source)}`;
  return `<p><b>${destination}</b>${sourceText}<br>${status}${project.autonomous?' · семья начала сама':''}${team?`<br>На семейной стройке<br>${team}`:''}${witness}</p>`;
 }).join('')+
  (h.residents.some(c=>c.partner!==null)?'<button data-household-initiative>Предложение нового двора</button>':'');
}
function eveningGamePanel(b){
 const game=b.eveningGame;
 if(!game)return '';
 const text={waiting:'Сосед идёт в гости',playing:'Играют за доской',finished:'Закончили партию · обоим +2 к настроению',interrupted:'Отложили партию из-за срочного дела'};
 return `<section class="house-food" data-evening-game><b>${game.guestHome?'Игра с соседями':'Вечерняя игра'} · день ${Math.floor(game.startedAt/60)+1}</b><p>${game.players.map(id=>resident(id)).join(' и ')}<br>${text[game.status]}</p></section>`;
}
function arrivalDisputeHTML(house,welcome,residents){
 const dispute=arrivalCustomDispute(state,house,welcome);
 if(dispute)return `<section class="house-food" data-arrival-dispute><b>Спор о воде</b><p>${resident(dispute.host)} и ${resident(dispute.guest)} обсуждают, как поделить воду. Запаса на день пока нет.</p><button data-resolve-arrival-dispute="queue" data-arrival-guest="${dispute.guest}">Согласовать очередь</button> <button data-resolve-arrival-dispute="pause" data-arrival-guest="${dispute.guest}">Отложить возлияние</button></section>`;
 const memory=welcome?.dispute?welcome:householdDisputeMemory(state,residents);
 if(!memory)return '';
 const parties=`${resident(memory.host)} и ${resident(memory.dispute.guest)}`;
 const resolution=memory.dispute.choice==='queue'?'договорились об общей очереди к воде. В свободный вечер могут первыми пригласить друг друга к доске.':'согласились отложить возлияние до пополнения запаса.';
 return `<p data-arrival-dispute-result>${parties} ${resolution}</p>`;
}
function householdNamesHTML(residents){
 const {water,healing,harvest,craft}=householdNameEvidence(state,residents);
 const vow=householdVowEvidence(state,residents);
 const welcome=householdWelcomeEvidence(state,residents);
 if(!water&&!healing&&!vow&&!harvest&&!craft&&!welcome)return '';
 const grain=harvest?`<p data-household-harvest-name><b>Накормивший семью</b><br>${resident(harvest.recipientId)} помнит, как двор ${esc(harvest.home)} получил ${foodAmount(harvest.amount)} зерна с поля ${esc(harvest.field)}. Земледелец — ${resident(harvest.farmerId)}.</p>`:'';
 const guests=welcome?`<p data-household-hospitality-name><b>Соединивший семьи</b><br>${resident(welcome.host)} принял во дворе ${esc(welcome.home)} новых жителей: ${welcome.members.map(id=>resident(id)).join(', ')}.${welcome.custom==='libation'?' Двор поддержал обычай семейного возлияния.':''}</p>`:'';
 const training=craft?`<p data-household-craft-name><b>Помогший стать мастером</b><br>${resident(craft.pupilId)} достиг III уровня на стройке ${esc(craft.site.join(', '))}. Наставник — ${resident(craft.mentorId)}.</p>`:'';
 const promise=vow?`<p><b>${vow.target.delivery?'Сдержавший слово':'Не сдержавший слова'}</b><br>Обет №${vow.vowId} · двор ${esc(vow.target.home)}<br>${vow.target.delivery?`${resident(vow.target.delivery.recipient)} получил обещанный запас. В доставке участвовал ${resident(vow.target.delivery.witness)}.`:esc(VOW_FAILURE_TEXT[vow.target.failure])}</p>`:'';

 return `<section class="house-food" data-household-names><h4>Как семья называет бога</h4>${water?`<p><b>Принёсший воду</b><br>${resident(water.recipientId??water.requesterId)} помнит доставку из водозабора ${esc(water.station)}. Водонос ${resident(water.courierId)} принёс ${foodAmount(water.amount)} воды.</p>`:''}${healing?`<p><b>Сберёгший больного</b><br>${resident(healing.patientId)} помнит, как ${resident(healing.healerId)} помог выйти из тяжёлого состояния.</p>`:''}${promise}${grain}${guests}${training}</section>`;
}
function renderHousehold(b){const panel=$('household-panel');if(!panel)return;const h=household(state,b),diagnostic=householdTab==='food'?supplyOverview(state).houses.find(h=>h.key===buildingKey(b)):null,adult=h.residents.filter(c=>c.age>=16);
 const row=c=>`<article class="house-person"><b>${resident(c)}</b><span>${rounded(c.age)} лет · ${c.age<16?'ребёнок':c.age>=55?'пожилой':'взрослый'}${['home','resting'].includes(c.phase)&&(c.diningUntil||0)>state.simTime?' · ужинает':''}</span><small>Голод ${Math.round(c.hunger||0)}% · здоровье ${Math.round(c.health??100)}% · настроение ${Math.round(residentMood(c,b))}% · вера ${Math.round(c.faith??60)}%</small><small>${c.parents?.length?`Родители: ${c.parents.map(id=>`${resident(id)}${state.citizens.some(p=>p.id===id)?'':state.lifeAnalytics?.people.some(p=>p.id===id&&p.diedTick!==null)?' †':' · запись не сохранилась'}`).join(', ')}`:c.partner!==null?`Супруг(а): ${resident(c.partner)}`:'Основатель / переселенец'}</small></article>`;
 const welcome=householdTab==='family'?lastArrivalWelcome(state,buildingKey(b),h.residents):null;
 const welcomeText=welcome?`<section class="house-food" data-arrival-welcome><b>Память о переселении</b><p>${welcome.host===null?'Этот дом стал первым жильём для семьи.':`${resident(welcome.host)} принял семью.`} Прибыли ${welcome.members.map(id=>resident(id)).join(', ')}.</p><small>На память семья оставила глиняный знак.</small>${welcome.custom==='libation'?'<p data-arrival-custom>Семья сохранила свой обычай. При заселении одну единицу воды выделили на возлияние.</p>':''}</section>`:'';
 const blessingCup=householdTab==='family'&&blessingCupAt(state,b)?'<p data-blessing-cup>Пустая чаша на циновке напоминает о помощи соседей.</p>':'';
 const memorials=householdTab==='family'?familyMemorialsAt(state,b):[];
 const memoryText=memorials.length?`<section class="house-food"><b>Память дома</b><ul>${memorials.map(p=>`<li>${resident(p.id)}${state.citizens.some(c=>c.memorialMove?.id===p.id)?' · памятный предмет в пути':''} · год ${Math.floor(p.diedTick/4)+1} · ${esc(LIFE_CAUSE_NAMES[p.cause])}${p.memorial.skills.map(skill=>` · ${skill.kind==='builder'?'Строитель':'Лекарь'} · ур. ${skill.level}`).join('')}${medicalMemoryHTML(p)}${vowMemoryHTML(p.id)}</li>`).join('')}</ul></section>`:'';
 const residentsAtHome=new Set([...h.residents,...memorials].map(person=>person.id));
 const civicRecords=householdTab==='family'?state.civicOrder?.history.filter(event=>
  event.home===buildingKey(b)&&(residentsAtHome.has(event.person)||residentsAtHome.has(event.guard))).slice(0,3):null;
 const civicNotes=civicRecords?.length?`<section class="house-food"><b>Записи общины</b><ul>${civicRecords.map(event=>
  `<li><button type="button" class="resident-link" data-house-civic-memory="${civicCaseKey(event)}">${civicOutcomes[event.outcome]} · день ${event.endedDay+1}</button></li>`).join('')}</ul></section>`:'';
 const care=b.familyCare,helper=care&&h.residents.find(c=>c.id===care.helper),patient=care&&h.residents.find(c=>c.id===care.target);
 const careText=isStrictSumer(state)?`<section class="house-food"><b>Семейный уход</b>${helper&&patient&&care.day===Math.floor(state.simTime/60)?`<p>${resident(helper)} → ${resident(patient)} · ${care.done?'помощь оказана':'помощь начата'}</p>`:''}<small>С 18:00 до ужина родственники помогают дома больному, пожилому или малышу. На уход нужно 0,25 воды и запас еды на ужин.</small></section>`:'';
 const w=waterSummary(state,b),mats=b.householdStock?.mat||0;
 const furnishing=isStrictSumer(state)?`<p data-home-weave>Циновка · ${mats>=1?'есть':'ожидается'}<br>Навес · ${mats>=2?'есть':'ожидается'}${b.floodDamage?' · доставка после ремонта дома':''}</p>`:'';
 const meal=householdTab==='food'?householdDinner(state.simTime,h.residents,h.food):null;
 const mealSummary=meal?.need?`<p>Прошлый ужин · <b>${meal.lastPercent===null?'пока нет данных':meal.lastPercent===0?'0% порции · пропущен':`${meal.lastPercent}% порции`}</b><br>
 На следующий ужин${isDinnerTime(state.simTime)?' после текущего':''} · <b>${foodAmount(meal.reserve)} из ${foodAmount(meal.need)}</b> ед. дома
 ${meal.remaining>1e-7?`<br>На текущий ужин ещё нужно ${foodAmount(meal.remaining)} ед.`:''}</p>`:'';
 const content=householdTab==='water'?`<div class="house-food"><b>Вода дома: ${foodAmount(w.stock)} / ${foodAmount(w.capacity)}</b><p>В пути: ${foodAmount(w.inTransit)} · принесено: ${foodAmount(w.delivered)}<br>Потребность за день: ${foodAmount(w.demand)} · страдают от жажды: ${w.thirsty}</p><small>Водонос снабжает квартал; при задержке взрослые сами идут к доступному берегу. Вода не заменяет полив полей.</small>${waterDreamPanel(b)}${waterProjectHousehold(b)}</div>`:householdTab==='family'?`<p class="house-occupancy">Живут ${h.residents.length} / ${h.capacity} · свободно ${h.free}</p><p class="house-gathering">Дома ${h.atHome} / ${h.residents.length}${h.dining?` · ужинают ${h.dining}`:''}${h.hungry?` · недоедают ${h.hungry}`:''}<br>Семейный ужин с 20:00, после возвращения домой.</p>${birthFoodHTML(state,b)}${furnishing}${careText}${welcomeText}${arrivalDisputeHTML(b,welcome,h.residents)}${householdNamesHTML(h.residents)}${memoryText}${civicNotes}<button type="button" data-house-shore-route>${shownSupplyRoute?.resource==='shore'&&shownSupplyRoute.key===buildingKey(b)?'Скрыть путь к берегу':'Показать переулок к берегу'}</button>${blessingCup}${householdInitiativePanel(b,h)}${eveningGamePanel(b)}${h.residents.length?`${adult.length?`<h4>Взрослые и родители · ${adult.length}</h4>${adult.map(row).join('')}`:''}${h.children.length?`<h4>Дети · ${h.children.length}</h4>${h.children.map(row).join('')}`:''}`:'<p>Дом пока пуст. Здесь может поселиться новая семья.</p>'}`:`<div class="house-food"><p>${esc(diagnostic?.reason||'')}</p><b>${rounded(h.food)} еды в доме</b><p>Принесено со склада за всё время: ${rounded(h.delivered)}<br>Несут домой: ${rounded(h.inTransit)}<br>Дома ${h.atHome} / ${h.residents.length} · недоедают ${h.hungry}</p>${mealSummary}<small>В 20:00 семья ест только домашние продукты. Еду со склада нужно принести: запас на складе не заменяет ужин. Дети получают половину взрослой порции. Вверху показаны общие запасы, без еды в домах.</small></div>`;
 const selectedOrganizer=panel.querySelector('[data-water-organizer]')?.value;
 const resource=householdTab==='food'||householdTab==='water'?householdTab:null;
 const shown=shownSupplyRoute?.key===buildingKey(b)&&shownSupplyRoute.resource===resource?shownSupplyRoute:null;
 const receipt=b.lastRation,rationOpen=panel.querySelector('[data-home-ration]')?.open;
 const liveRation=shown?.following&&resource==='food'?shown:null;
 const rationStage=liveRation?.delivered
  ?h.dining?'Семья ужинает':'Еда доставлена во двор'
  :liveRation?.route.amount>0?'Еда получена и в пути'
  :liveRation?.route.courier!==undefined?'Носильщик идёт за едой':'Склад и путь к двору';
 const liveCarrier=liveRation&&!liveRation.delivered&&state.citizens.find(c=>c.id===liveRation.route.courier);
 const measure=liveRation?.delivered||liveRation?.route;
 const rationSite=(key,label)=>state.buildings.some(site=>buildingKey(site)===key)
  ?`<button type="button" class="resident-link" data-ration-site="${esc(key)}">${esc(label)}</button>`:esc(label);
 const fieldAmounts=parts=>{
  const fields=new Map();
  for(const {field,amount} of parts||[])fields.set(field,(fields.get(field)||0)+amount);
  return [...fields].map(([field,amount])=>`${rationSite(field,`Поле ${field}`)} · ${foodAmount(amount)} ед.`).join(', ');
 };
 const dinner=b.grainDinner;
 const rationSource=receipt?.source&&state.buildings.find(site=>buildingKey(site)===receipt.source);
 const rationScene=liveRation?`<section class="house-food" aria-label="Рейс за едой">
  <b>${neighborFoodActivity(liveCarrier)||rationStage}</b>
  <p>Получатель · двор ${esc(buildingKey(b))} · ${h.residents.length} жителей</p>
  ${measure?.amount>0?`<p>В меру отложено ${foodAmount(measure.amount)} ед. · ${resident(measure.carrier??measure.courier)}${measure.source?` · источник ${esc(measure.source)}`:''}</p>`:''}
  ${measure?.grain?.length?`<p>Ячмень в пайке · ${fieldAmounts(measure.grain)}</p>`:''}
  ${measure?.remainder!==undefined?`<p>Остаток сразу после выдачи · ${foodAmount(measure.remainder)} ед.</p>`:''}
  <p>Дома ${foodAmount(h.food)} ед. · ${h.dining?`ужинают ${h.dining}`:'ужин с 20:00'}</p>
  ${liveCarrier?'<button type="button" data-focus-ration-carrier>Показать носильщика</button>':''}
 </section>`:'';
 const harvestEvidence=resource==='food'&&b.waterEntityId!==undefined?state.causalFacts?.harvest?.findLast(entry=>
  entry.homeId===b.waterEntityId):null;
 const confirmedField=harvestEvidence&&state.buildings.find(site=>site.type==='field'&&site.grainFieldId===harvestEvidence.fieldId);
 const harvestNote=harvestEvidence?`<p>Подтверждённая доставка с поля ${esc(harvestEvidence.field)} · день ${Math.floor(harvestEvidence.time/60)+1} · ${foodAmount(harvestEvidence.amount)} ед. ячменя. Получил ${resident(harvestEvidence.recipientId)}.</p>
 ${confirmedField?`<button type="button" data-ration-production="${buildingKey(confirmedField)}">Открыть поле из записи</button>`:''}`:'';
 const productionStops=resource==='food'?['field','bakery'].map(type=>
  state.buildings.reduce((nearest,site)=>{
   if(site.type!==type||!isOperational(site))return nearest;
   const distance=target=>Math.hypot(target.x-b.x,target.y-b.y);
   return !nearest||distance(site)<distance(nearest)?site:nearest;
  },null)).filter(Boolean):[];
 const rationNote=resource==='food'?`<details class="house-food" data-home-ration><summary>Выдача еды и ужин</summary>${receipt?.grain?.length?`<p>Ячмень в последней доставке · ${fieldAmounts(receipt.grain)}</p>`:''}${dinner?`<p>Ячмень за семейным ужином · день ${dinner.day+1} · ${fieldAmounts(dinner.fields)}</p>`:''}${receipt?`<p>Последняя доставка · ${Math.floor(receipt.time/60)+1}-й день города · ${foodAmount(receipt.amount)} ед. еды · ${resident(receipt.carrier)}${receipt.source?` · источник: ${rationSite(receipt.source,`${rationSource?BUILDINGS[rationSource.type]?.name||'Постройка':'Бывшая постройка'} ${receipt.source}`)}`:''}${receipt.remainder!==undefined?` · остаток при выдаче ${foodAmount(receipt.remainder)} ед.`:''}.</p>`:'<p>Первая доставка появится здесь после прибытия груза.</p>'}<p>Ужин семьи идёт с 20:00 до 06:00. Домашний запас ${foodAmount(h.food)} ед.</p>${harvestNote}${productionStops.length?`<p>Посмотреть, как город получает еду</p><div class="dialog-actions">${productionStops.map(site=>`<button type="button" data-ration-production="${buildingKey(site)}">${site.type==='field'?'Поле и обмолот':'Помол и выпечка'}</button>`).join('')}</div><small>Готовая еда поступает в общий запас склада.</small>`:''}<p>Табличка Ур III записывает пайки гонцов. В этой долине запись показывает доставку во двор. <a href="https://cdli.earth/cdli-tablet/549" target="_blank" rel="noopener">Табличка в CDLI</a></p></details>`:'';
 const routeControls=resource?`<section class="house-food" aria-label="Путь снабжения"><button type="button" data-house-supply-route>${shown?'Обновить путь':'Показать путь доставки'}</button>
 ${shown?` <button type="button" data-hide-house-route>Скрыть</button><p>${esc(shown.route.status)}${shown.route.amount>0?` · ${foodAmount(shown.route.amount)} ед.`:''}${shown.route.courier!==undefined?` · ${esc(displayName(state,shown.route.courier))}`:''}</p>${shown.source?`<button type="button" data-open-route-source>Открыть источник · ${esc(buildingDefinition(state,shown.source.type)?.name||'Склад')} ${esc(buildingKey(shown.source))}</button>`:''}`:''}</section>`:'';

 if(setHTML(panel,`<div class="house-tabs" role="tablist" aria-label="Дом"><button role="tab" data-house-tab="family" aria-selected="${householdTab==='family'}">${b.type==='communalHouse'?'Жильцы':'Семья'} · ${h.residents.length}</button><button role="tab" data-house-tab="food" aria-selected="${householdTab==='food'}">Еда · ${rounded(h.food)}</button><button role="tab" data-house-tab="water" aria-selected="${householdTab==='water'}">Вода · ${rounded(w.stock)}</button></div><div role="tabpanel">${content}${routeControls}${rationScene}${rationNote}</div>`)){
 if(rationOpen&&panel.querySelector('[data-home-ration]'))panel.querySelector('[data-home-ration]').open=true;
 panel.querySelector('[data-focus-ration-carrier]')?.addEventListener('click',()=>renderer.focusOn(liveCarrier.x,liveCarrier.y));
 panel.querySelector('[data-house-shore-route]')?.addEventListener('click',()=>{
  const key=buildingKey(b);
  if(shownSupplyRoute?.resource==='shore'&&shownSupplyRoute.key===key){
   clearSupplyRoute();renderHousehold(b);return;
  }
  const route=householdShoreRoute(state,b);
  if(!route){toast('От двора пока нет сухого выхода к берегу');return;}
  drawSupplyRoute(key,'shore',route);renderHousehold(b);
 });
 panel.querySelector('[data-house-supply-route]')?.addEventListener('click',()=>showHouseholdRoute(b,resource));
 panel.querySelector('[data-hide-house-route]')?.addEventListener('click',()=>{clearSupplyRoute();renderHousehold(b);});
 panel.querySelector('[data-open-route-source]')?.addEventListener('click',()=>{
  const source=shown.source;clearSupplyRoute();renderer.focusOn(source.x,source.y);
  inspected={x:source.x,y:source.y};detail(source.type,false,source);
 });
 for(const button of panel.querySelectorAll('[data-ration-site]'))button.onclick=()=>{
  const site=state.buildings.find(item=>buildingKey(item)===button.dataset.rationSite);
  if(!site)return;
  clearSupplyRoute();renderer.focusOn(site.x,site.y);
  inspected={x:site.x,y:site.y};detail(site.type,false,site);
 };
 for(const button of panel.querySelectorAll('[data-ration-production]'))button.onclick=()=>{
  const site=[...productionStops,confirmedField].find(item=>item&&buildingKey(item)===button.dataset.rationProduction);
  if(!site||!state.buildings.includes(site))return;
  clearSupplyRoute();renderer.focusOn(site.x,site.y);
  inspected={x:site.x,y:site.y};detail(site.type,false,site);
 };
 for(const button of panel.querySelectorAll('[data-house-civic-memory]')){
  button.onclick=()=>showCivicOrder(button.dataset.houseCivicMemory);
 }
 bindWaterDream(panel);
 const smallResponse=panel.querySelector('[data-small-water-response]');
 if(smallResponse)smallResponse.onclick=()=>{if(mutate(answerWaterRequest(state,b),'Сосед отправился за водой'))renderHousehold(b);};
 for(const button of panel.querySelectorAll('[data-resolve-arrival-dispute]'))button.onclick=()=>{
  if(mutate(resolveArrivalCustomDispute(state,b,welcome,button.dataset.resolveArrivalDispute,Number(button.dataset.arrivalGuest)),'Стороны договорились'))renderHousehold(b);
 };
 panel.querySelectorAll('[data-house-tab]').forEach(el=>el.onclick=()=>{clearSupplyRoute();householdTab=el.dataset.houseTab;renderHousehold(b);});
 for(const button of panel.querySelectorAll('[data-water-project-station]'))button.onclick=()=>{
  const station=state.buildings.find(site=>site.type==='waterpoint'&&site.humanWaterProject&&
   buildingKey(site)===button.dataset.waterProjectStation&&String(site.waterEntityId??'')===button.dataset.waterProjectStationId);
  if(!station)return;
  const {x,y}=station;
  renderer.focusOn(x,y);
  inspected={x,y};
  detail(station.type,false,station);
 };
 for(const button of panel.querySelectorAll('[data-household-project-home]')){
  const key=button.dataset.householdProjectHome;
  const target=state.buildings.find(home=>isResidence(home)&&buildingKey(home)===key);
  button.onclick=()=>{
   if(target&&state.buildings.includes(target))showSupplyHome(key,'family');
  };
 }
 for(const button of panel.querySelectorAll('[data-household-aid-origin]'))button.onclick=()=>{
  const key=button.dataset.householdAidOrigin,[x,y]=key.split(',').map(Number),origin=buildingAt(state,x,y);
  if(isResidence(origin)&&origin.waterEntityId===Number(button.dataset.householdAidOriginId))showSupplyHome(key,'family');
 };
 const initiative=panel.querySelector('[data-household-initiative]');
 if(initiative)initiative.onclick=()=>showHouseholdInitiative(b);
 const organizer=panel.querySelector('[data-water-organizer]');
 if(organizer){
  if([...organizer.options].some(option=>option.value===selectedOrganizer))organizer.value=selectedOrganizer;
  panel.querySelector('[data-water-project]').onclick=()=>{
   const request=householdWaterRequest(state,b);
   if(!request){toast('Условия изменились. Проверь запас воды во дворе');return;}
   if(selection==='waterpoint')choose('waterpoint');
   choose('waterpoint');
   if(selection!=='waterpoint')return;
   waterProjectDraft={requesterId:request.requesterId,organizerId:Number(organizer.value),sourceHome:b};
   $('map-hint').textContent='Водозабор для двора · выбери место у воды · Escape — отмена';
  };
 }
 }
}
function personDetail(c){
 inspectedDeposit=null;
 inspected=null;inspectedPerson=c.id;$('tile-detail').hidden=false;const home=state.buildings.find(b=>buildingKey(b)===c.home),work=[c.workplace,c.guardPost,c.saleJob&&c.saleMarket,c.tradeJob&&c.tradeMarket,c.site,c.work].filter(Boolean).map(key=>state.buildings.find(b=>buildingKey(b)===key)).find(Boolean);
 const workLabel=work&&buildingKey(work)===c.workplace?buildingPresentation(state,work).name:c.saleJob?'Погрузка продажи в караван':c.tradeJob?'Покупки с рынка':work&&buildingKey(work)===c.site?'Стройка · '+buildingPresentation(state,work).name:work?buildingPresentation(state,work).name:c.manualGathering?'Ручной сбор на залежи':'пока не назначена';
 const dryDelivery=c.districtJob&&state.district?.jobs.find(q=>q.id===c.districtJob&&q.fishLot);
 const fishWaybill=dryDelivery?`<p class="detail-meta" data-fish-waybill>Сушёная рыба · партия №${dryDelivery.fishLot.id}<br><a href="#tile-detail" data-inspect="${esc(dryDelivery.source)}">${dryDelivery.targetKind?'Амбар':'Рыбацкий двор'} ${esc(dryDelivery.source)}</a> → <a href="#tile-detail" data-inspect="${esc(dryDelivery.target)}">${dryDelivery.targetKind?'Семья':'Амбар'} ${esc(dryDelivery.target)}</a></p>`:'';
 const basket=c.basketCondition===undefined?'':`<p class="detail-meta">Корзина · ${c.basketCondition?`запас прочности ${c.basketCondition}/6`:'нужны 2 тростника на складе для ремонта'}</p>`;
 const workLink=work?`<a class="person-work-link" href="#tile-detail" data-inspect="${work.x},${work.y}">${esc(workLabel)} ↗</a>`:esc(workLabel);
 const panel=$('tile-detail'),same=panel.querySelector('[data-map-card="resident"]')?.dataset.residentId===String(c.id);
 const moreOpen=same&&panel.querySelector('[data-map-card-memory]')?.open,scroll=same?panel.scrollTop:0;
 const relics=relicStartHTML(state,c),relicsOpen=same&&panel.querySelector('[data-map-card-relics]')?.open;
 const compact=matchMedia('(max-width: 650px)').matches;
 const vitalsOpen=same?panel.querySelector('[data-map-card-vitals]')?.open:!compact;
 const careerOpen=same?panel.querySelector('[data-map-card-career]')?.open:!compact;
 const warnings=[
  (c.hunger??0)>=30&&'Голод',
  (c.thirst??0)>30&&'Жажда',
  (c.health??100)<60&&'Нужно лечение',
  residentMood(c,home)<35&&'Низкое настроение',
  (c.clothing??100)<=25&&'Ветхая одежда'
 ].filter(Boolean);
 const openHelp=new Set(same?[...panel.querySelectorAll('[data-city-vital-help][open]')].map(el=>el.dataset.cityVitalHelp):[]);
 const homeLink=home?`<a href="#tile-detail" data-inspect="${home.x},${home.y}">Двор · ${home.x}, ${home.y} ↗</a>`:'Нет дома';
 const output=c.age>=16?`<div class="map-card-work-rate"><span>Работоспособность</span><b>${Math.round(workRate(c,c.siteDuty||state.buildings.find(b=>buildingKey(b)===c.work)?.type||c.role,home)*100)}%</b></div>`:'';
 if(!setHTML(panel,`<button class="detail-close" aria-label="Закрыть описание">×</button><header class="map-card-heading" data-map-card="resident" data-resident-id="${c.id}">${registerPortrait(c)}<div><span class="eyebrow">ЖИТЕЛЬ ГОРОДА</span><h3>${resident(c)}</h3><p class="map-card-address">${esc(citizenProfessionName(c))} · ${rounded(c.age)} лет</p></div></header><div class="map-card-status">${['home','resting'].includes(c.phase)&&(c.diningUntil||0)>state.simTime?'Ужинает с семьёй':c.age>=3&&c.age<16&&c.phase==='home'&&isWorkday(state.simTime)?'Играет у дома':guardActivity(c)||neighborFoodActivity(c)||phases[c.phase]||'Ожидает назначение'}${c.phase==='festival'?' · готовит праздник общины':''}${c.saleJob?' · продажа в караван':c.tradeJob?' · покупка с рынка':''}${c.siteDuty?` · ${roles[c.siteDuty]||'стройка'}`:''}</div>${warnings.length?`<p class="map-card-warnings">${warnings.join(' · ')}</p>`:''}${kinCard(state,c,tr)}<div class="map-card-links"><div>${uiIcon('house')}<span>Дом</span>${homeLink}</div><div>${uiIcon('pottery')}<span>Работа</span><div>${workLink}</div></div></div><details class="map-card-vitals" data-map-card-vitals${vitalsOpen?' open':''}><summary>Состояние</summary>${residentVitalsHTML(c,state,'map')}${output}<small>Прошлый ужин: ${Math.round((c.lastMealQuality??1)*100)}% порции</small></details><strong class="map-card-cargo">Груз: ${resourceText(c.waterTrip?.load>0?{water:c.waterTrip.load}:c.craftMaterial&&c.craftAmount>0?{[c.craftMaterial]:c.craftAmount}:c.seedFood>0?{food:c.seedFood}:c.clothingLoad>0?{clothing:c.clothingLoad}:c.craftCloth>0?{cloth:c.craftCloth}:c.craftWool>0?{wool:c.craftWool}:c.pantryTrip?{food:c.pantryFood||0}:Object.keys(c.cargo||{}).length?c.cargo:c.buildCargo||{})}</strong>${fishWaybill}${c.pantryTrip&&Object.values(c.cargo||{}).some(n=>n>0)?'<small>Рабочий груз отложен дома и сохранён до возвращения к доставке.</small>':''}<details class="map-card-career" data-map-card-career${careerOpen?' open':''}><summary>Профессия и работа</summary>${roleControl(c,{showReason:true})}</details><div class="map-card-personal"><button type="button" id="person-life">${uiIcon('house')}<span>Семья и родословная</span><span aria-hidden="true">→</span></button><details class="map-card-more" data-map-card-memory${moreOpen?' open':''}><summary>Опыт и личная история</summary><p>${familyDetails(c)}</p>${citizenEpithetHTML(state,c)}${basket}${personalMemoryHTML(state,c.id,resident)}${medicalMemoryHTML(state.lifeAnalytics?.people.find(p=>p.id===c.id))}${vowMemoryHTML(c.id)}${civicMemoryHTML(c.id)}${state.peaceDiscovery?.lastCast?.ids.includes(c.id)?'<p data-peace-memory>«Тишина сердец» принесла облегчение в этом квартале.</p>':''}${state.peaceDiscovery?.keepsakes?.includes(c.id)?'<p data-peace-keepsake>Память о помощи · глиняная фигурка.</p>':''}${c.builderSkill?`<p>Мастерство строителя · ${['','I','II','III'][builderLevel(c)]} · проектов ${c.builderSkill.projects}${c.builderSkill.practice?` · практика с наставником ${(c.builderSkill.practice/PRACTICE_PER_PROJECT).toLocaleString('ru-RU',{maximumFractionDigits:2})} экв. проекта`:''}</p>`:''}<small>Отдано богу ${rounded(c.prayerTotal||0)} веры.</small><p class="role-help">Авто заполняет свободные задачи. Ночью жители идут домой.</p></details>${relics?`<details class="map-card-more" data-map-card-relics${relicsOpen?' open':''}><summary>Поиск реликвий</summary>${relics}</details>`:''}</div>`))return;
 if(openHelp.size)for(const el of panel.querySelectorAll('[data-city-vital-help]'))if(openHelp.has(el.dataset.cityVitalHelp))el.open=true;
 panel.scrollTop=scroll;
 panel.querySelector('[data-kin-tree]').onclick=()=>showLifeAnalytics(c.id);
 panel.querySelector('[data-kin-memory]').onclick=()=>{
  const memory=panel.querySelector('[data-map-card-memory]');
  memory.open=true;
  memory.querySelector('summary').focus({preventScroll:true});
  memory.scrollIntoView({block:'nearest'});
 };
 for(const button of panel.querySelectorAll('[data-life-focus]'))button.onclick=()=>{
  const place=state.buildings.find(item=>buildingKey(item)===button.dataset.lifeFocus);
  if(!place)return;
  renderer.focusOn(place.x,place.y);inspected={x:place.x,y:place.y};
  detail(place.type,false,place);
 };
 for(const button of panel.querySelectorAll('[data-civic-memory]'))button.onclick=()=>showCivicOrder(button.dataset.civicMemory);
 $('tile-detail').querySelector('.detail-close').onclick=()=>{inspectedPerson=null;inspectedDeposit=null;$('tile-detail').hidden=true;};bindManagement($('tile-detail'));if($('person-life'))$('person-life').onclick=()=>showLifeAnalytics(c.id);
}
function confirmRemoval(b,demolition){
 if(!b||(!demolition&&!b.construction))return;
 const expected={building:b,order:b.construction,level:b.level};
 const back=['construction','residents'].includes(modalKind)?modalKind:null,refund=demolition?demolitionRefund(b):cancellationRefund(b);
 openDialog('confirmation',`<span class="eyebrow">${demolition?'СНОС ЗДАНИЯ':'ОТМЕНА ЗАКАЗА'}</span><h2>${demolition?'Снести':'Отменить'}: ${entityName(b)}?</h2><p>Клетка ${b.x}, ${b.y}. ${demolition?'Готовое здание будет удалено. Возврат — половина вложенных материалов; вера и престиж не возвращаются.':b.construction.kind==='upgrade'?'Здание сохранит прежний уровень. Потраченный труд исчезнет.':'Клетка освободится. Потраченный труд исчезнет.'}</p><h3>${demolition?'Возврат за готовую часть':'Полный возврат цены'}</h3>${costs(refund,false)}${demolition&&b.construction?`<h3>Отдельно: отмена улучшения</h3>${costs(cancellationRefund(b),false)}`:''}<p>Материалы сразу вернутся в общие запасы, включая доставленные и находящиеся в пути. Это игровая условность; повторно они не начисляются.</p><div class="dialog-actions"><button class="primary" id="confirm-removal">${demolition?'Снести здание':'Отменить заказ'}</button><button class="secondary" id="keep-building">Оставить</button></div>`);
 $('keep-building').onclick=()=>{closeDialog();if(back)showManagement(back);};$('confirm-removal').onclick=()=>{const result=demolition?demolish(state,b.x,b.y,expected):cancelConstruction(state,b.x,b.y,expected);if(!result.ok){toast(result.reason);return;}closeDialog();mutate(result,demolition?'Здание снесено. Ресурсы возвращены.':'Заказ отменён. Ресурсы возвращены.');if(back)showManagement(back);else if(b.type==='road'){leaveRoadEditor();inspected=null;$('tile-detail').hidden=true;}else{const current=buildingAt(state,b.x,b.y);if(current)detail(current.type,false,current);else{inspected=null;$('tile-detail').hidden=true;}}};
}
const tradeQuantities=new Map();
const caravanPhases={waitingMarket:'Ждёт готового рынка',arriving:'Идёт к рынку',unloading:'Разгружает товары',trading:'Торговля открыта',departing:'Возвращается в путь',blocked:'Ожидает свободную дорогу'};
function salesOverview(port){const orders=(state.trade.sales||[]).filter(q=>q.unitPrice>0&&(!port||q.market===port)),active=orders.filter(q=>q.loaded+q.cancelled<q.amount),summary=salesSummary({trade:{sales:orders}});return `<h4 class="market-flow-title">Продажи · серебро после погрузки</h4><div class="market-flow sale-flow"><span>На складе в резерве <b>${rounded(summary.queued)}</b></span><span>Несут купцам <b>${rounded(summary.inTransit)}</b></span><span>Погружено <b>${rounded(summary.loaded)}</b></span></div><small class="sale-pending">Ожидается серебра: ${summary.pendingSilver}</small>${active.length?`<div class="market-orders">${active.slice(-8).map(q=>`<div>${resourceIcon(q.resource)}<span>${label(q.resource)} · ${q.loaded} / ${q.amount-q.cancelled} у купцов<small>${q.remaining} ждёт на складе · ${q.amount-q.remaining-q.loaded-q.cancelled} несут жители</small></span>${q.remaining?`<button data-cancel-sale="${q.id}">Отменить остаток</button>`:''}</div>`).join('')}</div>`:''}`;}
function bindSaleCancellations(root){for(const button of root.querySelectorAll('[data-cancel-sale]'))button.onclick=()=>{const result=cancelSale(state,Number(button.dataset.cancelSale));if(mutate(result,'Неотправленный товар возвращён в запас. Взятые грузы закончат доставку.')){if(modalKind==='trade')renderTrade();else updateDetail();}};}
function deliveryOverview(port){
 const orders=(state.trade.deliveries||[]).filter(q=>!port||q.market===port),active=orders.filter(o=>o.delivered<o.amount),summary=port?{queued:orders.reduce((n,q)=>n+q.remaining,0),inTransit:orders.reduce((n,q)=>n+q.amount-q.remaining-q.delivered,0),delivered:orders.reduce((n,q)=>n+q.delivered,0)}:logisticsSummary(state);
 return `<h4 class="market-flow-title">Покупки · доставка на склад</h4><div class="market-flow"><span>На торговом дворе <b>${rounded(summary.queued||0)}</b></span><span>В пути <b>${rounded(summary.inTransit||0)}</b></span><span>Доставлено <b>${rounded(summary.delivered||0)}</b></span></div>${active.length&&!state.citizens.some(c=>['auto','carrier'].includes(c.role||'auto'))?'<p class="market-carrier-note">Покупки ждут носильщиков. Вдохнови жителя на роль «Носильщик» или «Авто».</p>':''}${active.length?`<div class="market-orders">${active.slice(-8).map(o=>`<div>${resourceIcon(o.resource)}<span>${label(o.resource)} · ${rounded(o.delivered)} / ${o.amount} на складе<small>${rounded(o.remaining)} на торговом дворе · ${rounded(o.amount-o.remaining-o.delivered)} несут жители</small></span></div>`).join('')}</div>`:''}${salesOverview(port)}`;
}

function donkeyFodderHTML(){
 const offer=donkeyFodderOffer(state);
 if(!offer)return '';
 const {order,ration,wood,stone}=offer;
 const progress=order?`<p>Доставлено ${rounded(order.loaded)} / ${ration} · в резерве ${rounded(order.remaining)} · несут ${rounded(ration-order.loaded-order.cancelled-order.remaining)}${order.cancelled?` · возвращено ${rounded(order.cancelled)}`:''}.</p>`:'';
 return `<section class="management-row" data-donkey-fodder><h3>Корм для вьючных ослов</h3><p>Носильщики доставят ${ration} зерна из свободного запаса. После полной доставки купцы предложат ещё ${wood} дерева и ${stone} камня по обычной цене.</p>${progress}${order?order.remaining>0?`<button type="button" data-cancel-sale="${order.id}">Снять резерв корма</button>`:'' :`<button type="button" data-feed-donkeys ${offer.reason?'disabled':''}>Отправить корм</button>${offer.reason?`<small> ${esc(offer.reason)}</small>`:''}`}</section>`;
}

function tradeContractHTML(){
 const offer=tradeContractOffer(state),last=state.tradeContracts?.at(-1);
 if(!offer&&!last)return '';
 const deadline=tick=>`год ${1+Math.floor(tick/4)}, начало сезона «${SEASONS[tick%4]}»`;
 const status={active:'Действует',fulfilled:'Выполнен',breached:'Срок сорван'};
 const sale=last&&state.trade.sales.find(q=>q.id===last.saleId);
 const delivery=last&&state.trade.deliveries.find(q=>q.id===last.deliveryId);
 const previous=last&&sale?`<p><b>${status[last.status]}</b> · ${esc(last.partner)} · срок — ${deadline(last.deadline)}. Доверие ${tradePartnerTrust(state,last.partner)}.<br>
  Ткань у купцов ${sale.loaded} / ${sale.amount} · в резерве ${sale.remaining} · в пути ${sale.amount-sale.loaded-sale.cancelled-sale.remaining}.
  ${last.status==='breached'&&last.deliveryId===null?'Расчёт камнем после прибытия грузов в пути.':''}
  ${delivery?`На складе города ${rounded(delivery.delivered)} / ${delivery.amount} · ${label(delivery.resource)}.`:''}</p>`:'';
 const next=offer&&(!last||last.visit!==state.trade.visits)?`<p>${esc(offer.partner)} · доверие ${offer.trust} · 4 ткани за ${offer.wood} дерева до срока (${deadline(offer.deadline)}).
  При срыве купцы отдадут 2 камня за каждую принятую ткань, оставшуюся на складе ткань освободят.</p>
  <button data-accept-trade-contract ${offer.reason?'disabled':''}>Подписать договор</button>${offer.reason?`<small> ${esc(offer.reason)}</small>`:''}`:'';
 return `<section class="management-row"><h3>Договор с купцами</h3>${previous}${last?.seal?sealedContractHTML(last):tradeSealReady(state,last)?'<small>Обмен завершён. Писец при амбаре может поставить печать.</small>':''}${next}</section>`;
}

function externalGuestHTML(){
 const g=state.externalGuest,offer=externalMasterOffer(state);
 if(!g&&!offer)return '';
 if(g){
  const learner=state.citizens.find(c=>c.id===g.learner);
  const phase={arriving:'Идёт к дому ученика',staying:g.fed?'Передаёт навык при встрече':'Ждёт ученика дома и воду',
   returning:'Возвращается к торговому двору',departed:'Покинул город'}[g.phase];
  const outcome=g.outcome==='taught'?'Ученик получил практику строителя.':g.outcome==='interrupted'?'Занятие не состоялось.':'';
  const custom={allow:g.outcome==='interrupted'?'Возлияние не состоялось.':'Гостю выделят 1 воду на возлияние, если после пайка останется излишек.',lesson:'Договорились встретиться для урока.',honored:'Лу-Уту совершил возлияние. Двор выделил 1 воду, настроение ученика выросло.',unfulfilled:'Свободной воды для возлияния не было. Мастер продолжил визит без обряда.'}[g.custom]||'';

  return `<section class="management-row"><h3>Приглашённый мастер · ${esc(g.name)}</h3>
   <p>${esc(g.partner)} · ${phase}. ${outcome}<br>Ученик: ${learner?resident(learner):'больше не живёт в городе'} · дом ${g.home}.
   ${g.fed?'Паёк принят.':g.phase==='arriving'||g.phase==='staying'?'В резерве 3 еды, в доме нужно 2 воды.':''}</p>${custom?`<p data-guest-custom>${custom}</p>`:''}</section>`;
 }
 return `<section class="management-row"><h3>Приглашённый мастер · ${esc(offer.name)}</h3>
  <p>Мастер прибыл с купцами. Встретится с местным строителем I уровня у него дома. Для визита нужны ${offer.food} еды и ${offer.water} воды.
  ${offer.learner!==undefined?`Ученик: ${resident(offer.learner)}.`:''}</p>
  <p>Лу-Уту просит одну лишнюю единицу воды на возлияние по своему обычаю. Можно договориться только об уроке.</p>
  <button data-invite-external-master="allow" ${offer.reason?'disabled':''}>Пригласить с возлиянием</button> <button data-invite-external-master="lesson" ${offer.reason?'disabled':''}>Пригласить на урок</button>${offer.reason?`<small> ${esc(offer.reason)}</small>`:''}</section>`;
}

function visitorPanel(kind,title){
 const visit=state.externalVisits?.[kind],offer=visitorOffer(state,kind);
 if(!visit&&!offer)return '';
 if(visit){
  const status=visit.phase==='arriving'?'В пути':visit.phase==='returning'?'Возвращается к купцам':'Покинул город';
  const outcome=visit.outcome==='interrupted'?' Визит прерван, припасы возвращены.':
   visit.outcome==='accepted'?(kind==='pilgrim'?` Сосуд №${visit.offeringId} принят в храм.`:' Ответный дар — одна ткань.'):'';
  return `<section class="management-row"><h3>${title} · ${esc(visit.name)}</h3><p>${esc(visit.partner)} · ${status}.${outcome}</p></section>`;
 }
 const detail=kind==='pilgrim'?'Несёт свой сосуд в храм.':'Возьмёт одну ткань на складе и увезёт купцам.';
 return `<section class="management-row"><h3>${title} · ${esc(offer.name)}</h3><p>${detail} Паёк — ${offer.food} еды.</p>
  <button data-invite-visitor="${kind}" ${offer.reason?'disabled':''}>Принять ${kind==='pilgrim'?'паломника':'посланника'}</button>
  ${offer.reason?`<small>${esc(offer.reason)}</small>`:''}</section>`;
}

function showTrade(){
 openDialog('trade',`<button class="management-close" id="close-trade" aria-label="Вернуться в город">×</button><span class="eyebrow">РЕЧНЫЕ И КАРАВАННЫЕ ПУТИ</span><h2>Торговля</h2><div id="trade-content"></div>`);$('close-trade').onclick=closeDialog;renderTrade();
}
function renderTrade(){
 if(modalKind!=='trade'||!$('trade-content'))return;
 const t=state.trade,c=t.caravan,hasMarket=state.buildings.some(b=>['market','harbor'].includes(b.type)&&b.construction?.kind!=='new');
 $('trade-content').innerHTML=`<div class="trade-wallet"><span>Серебро города <b id="trade-silver">${t.silver}</b></span>${c?`<span>Кошелёк купцов <b>${c.silver}</b></span>`:''}</div><div class="market-status"><b>${esc(marketStatus(state)||'Торговля открыта · товары разгружены')}</b>${c?`<span>${c.transport==='river'?({arriving:'По реке к пристани',unloading:'Швартовка и разгрузка',trading:'Лодка у причала',departing:'Обратный рейс',blocked:'Ждёт снабжения',waitingMarket:'Ждёт пристани'})[c.phase]:caravanPhases[c.phase]||'Караван в пути'}</span>`:''}</div>${c?.transport==='river'?`<p data-river-capacity>Вместимость этого рейса · ×${c.riverCapacity??3} для дерева и камня.</p>`:''}${tradeContractHTML()}${donkeyFodderHTML()}${externalGuestHTML()}${visitorPanel('pilgrim','Паломник')}${visitorPanel('envoy','Посланник')}${deliveryOverview()}${!hasMarket?`<div class="market-needed"><p>Купцам нужен рынок или речная пристань со связью с домами и готовым складом, амбаром или храмом. Купленные товары жители отнесут с рынка на доступный склад.</p><button class="primary" id="place-market">Построить рынок</button></div>`:''}${!c?`<div class="trade-empty"><span>♧</span><h3>Купцы ещё в пути</h3><p>Следующий прибудет: год ${1+Math.floor(t.nextArrival/4)}, ${SEASONS[t.nextArrival%4].toLowerCase()}. При доступной пристани лодки чередуются с караванами. Без рынка купцы приходят только по реке. Пристани нужны склад, дом и дорога; при озере она не работает.</p></div>`:`<p class="trade-visit"><b>${esc(c.name)}</b> · отъезд: год ${1+Math.floor(c.departAt/4)}, ${SEASONS[c.departAt%4].toLowerCase()}<br>Цены — за единицу. Покупки ждут на торговом дворе: носильщики отнесут их на склад. Продажи резервируются; серебро поступает после доставки и погрузки. В окне торговли время на паузе.</p><div class="trade-list">${MATERIALS.filter(k=>!['flax','basket','mat','copper','axe','blade','chisel','timber','joinery'].includes(k)||isStrictSumer(state)).map(k=>{const amount=tradeQuantities.get(k)||10;return `<article class="trade-row" data-trade-row="${k}"><div class="trade-resource">${resourceIcon(k)}<div><h3>${label(k)}</h3><small>У тебя: ${rounded(state.resources[k])} / ${storage(state)} · у купцов: ${c.stock[k]}</small></div></div><div class="trade-prices">Купить: ${c.prices[k].buy} · продать: ${c.prices[k].sell} серебра / ед.</div><div class="trade-actions"><label>Количество <input type="number" data-trade-quantity="${k}" aria-label="Количество: ${label(k)}" min="1" max="1000000" step="1" value="${amount}" inputmode="numeric"></label><button data-trade="buy" data-resource="${k}"></button><button data-trade="sell" data-resource="${k}"></button></div><small class="trade-reason" data-trade-reason="${k}"></small></article>`;}).join('')}</div><p class="trade-help">Запасы и серебро купцов ограничены. На обычной воде лодки привозят втрое больше дерева и камня. В маловодье объём зависит от глубины пристани. Вера и престиж не продаются. Покупка и обратная продажа обходятся в убыток.</p>`}`;
 bindSaleCancellations($('trade-content'));
 const feed=$('trade-content').querySelector('[data-feed-donkeys]');
 if(feed)feed.onclick=()=>{if(mutate(feedDonkeyCaravan(state),'Корм зарезервирован. Носильщики доставят его ослам.'))renderTrade();};
 const sign=$('trade-content').querySelector('[data-accept-trade-contract]');
 if(sign)sign.onclick=()=>{if(mutate(acceptTradeContract(state),'Договор подписан. Ткань зарезервирована.'))renderTrade();};
 for(const button of $('trade-content').querySelectorAll('[data-invite-external-master]'))button.onclick=()=>{
  if(mutate(inviteExternalMaster(state,button.dataset.inviteExternalMaster),'Мастер приглашён. Паёк зарезервирован.'))renderTrade();
 };
 for(const button of $('trade-content').querySelectorAll('[data-invite-visitor]'))button.onclick=()=>{
  if(mutate(inviteVisitor(state,button.dataset.inviteVisitor),'Гость принят. Припасы зарезервированы.'))renderTrade();
 };
 if($('place-market'))$('place-market').onclick=()=>{closeDialog();choose('market');};
 if(!c)return;
 for(const input of $('trade-content').querySelectorAll('[data-trade-quantity]'))input.oninput=()=>{tradeQuantities.set(input.dataset.tradeQuantity,Number(input.value));updateTradeRow(input.dataset.tradeQuantity);};
 for(const button of $('trade-content').querySelectorAll('[data-trade]'))button.onclick=()=>{const k=button.dataset.resource,amount=Number($('trade-content').querySelector(`[data-trade-quantity="${k}"]`).value),result=trade(state,k,button.dataset.trade,amount);if(mutate(result,`${button.dataset.trade==='buy'?'Куплено — ожидает носильщиков на рынке':'Продажа принята — серебро после погрузки'}: ${amount} ${RESOURCE_NAMES[k]}`))renderTrade();};
 for(const k of MATERIALS)updateTradeRow(k);
}
function updateTradeRow(k){
 const row=$('trade-content').querySelector(`[data-trade-row="${k}"]`),amount=Number(row.querySelector('input').value),c=state.trade.caravan;
 for(const side of ['buy','sell']){const b=row.querySelector(`[data-trade="${side}"]`),reason=tradeReason(state,k,side,amount);b.disabled=!!reason;b.title=reason||`${side==='buy'?'Купить':'Продать'} ${amount} ${RESOURCE_NAMES[k]}`;b.textContent=`${side==='buy'?'Купить':'Продать'} · ${Number.isSafeInteger(amount)&&amount>0?amount*c.prices[k][side]:'—'} серебра`;}
 const buyReason=tradeReason(state,k,'buy',amount),sellReason=tradeReason(state,k,'sell',amount);row.querySelector('.trade-reason').textContent=[buyReason&&`Покупка: ${buyReason}`,sellReason&&`Продажа: ${sellReason}`].filter(Boolean).join(' · ');
}
function showFestival(){openDialog('festival',`<button class="management-close" id="close-festival" aria-label="Вернуться в город">×</button><span class="eyebrow">ОБЩИННЫЕ ПРАЗДНИКИ</span><h2 id="festival-title">Ночь огней</h2><img class="intro-art festival-art" src="${CITY_ART.evening}" alt="Иллюстрация общинного праздника"><div id="festival-content"></div>${buildingHistoryHTML('festival')}`);$('close-festival').onclick=closeDialog;renderFestival();}
function renderFestival(){
 if(modalKind!=='festival'||!$('festival-content'))return;
 const f=festivalSummary(state,{paused}),first=f.occasion==='firstBeer',cost=f.cost||{food:12,beer:6,prestige:15},venue=f.venueLabel||(first?'У пивоварни':'У храма');
 dialog.classList.toggle('festival-live',f.active);
 $('festival-title').textContent=f.title||(first?'Первая кружка пива':'Ночь огней');
 setHTML($('festival-content'),`<p>${esc(f.label)}</p><p class="festival-progress" role="status">${esc(f.progress.text)}</p><div class="festival-cost">${['prestige','food','beer'].filter(k=>cost[k]>0).map(k=>`<span>${resourceIcon(k)}${rounded(cost[k])} ${label(k)}</span>`).join('')}</div><p>${first?'Первую настоящую партию отмечают один раз. Один напиток становится угощением; жители сами придут к пивоварне.': 'Жители принесут угощение к храму. После ужина сытые взрослые соберутся во дворе; настроение +8, личная вера +4 у пришедших. Семена и еда на один полный ужин остаются в запасе.'}</p>${f.active?`<p>${esc(venue)}: ${['food','beer'].filter(k=>cost[k]>0).map(k=>`${rounded(f.delivered[k]||0)} / ${cost[k]} ${label(k)}`).join(' · ')}<br>Гостей: ${f.participants}</p>`:''}${f.warning?`<p class="warning-note">${esc(f.warning)}</p>`:''}${f.active?'':`<button class="primary" id="festival-order" ${f.reason?'disabled':''}>Подготовить Ночь огней</button>`}${f.active?`<button class="primary" id="festival-progress-toggle">${paused?(f.stage==='celebrating'?'Продолжить пир':'Продолжить подготовку'):(f.stage==='celebrating'?'Приостановить пир':'Приостановить подготовку')}</button><button class="secondary" id="festival-watch">Смотреть на карте</button><button class="secondary" id="festival-cancel">Закончить / отменить</button><button class="secondary" id="festival-skip-season">Закончить и перейти к следующему сезону</button>`:''}<small class="festival-reason">${esc(f.active?'Припасы доставляются автоматически и при открытом окне. Во время самого пира календарь стоит; люди продолжают праздник. До начала пира отмена возвращает неиспользованные припасы.':f.reason||'Материалы зарезервируются в местных складах; носильщики принесут их по дорогам.')}</small><small class="festival-reason">Песня звучит во время самого пира, когда включён звук. <button class="city-tools-link" data-open-song-encyclopedia>Тексты и значения песен</button></small>`);
 if($('festival-order'))$('festival-order').onclick=()=>{const r=orderFestival(state);if(mutate(r,r.warning||'Жители готовят Ночь огней')){paused=false;save();renderFestival();}};if($('festival-progress-toggle'))$('festival-progress-toggle').onclick=()=>{resetFrameClock();paused=!paused;save();renderFestival();};if($('festival-watch'))$('festival-watch').onclick=()=>{const view=festivalView(state),p=view?.court||view;closeDialog();if(p)renderer.focusOn(p.x,p.y);};if($('festival-skip-season'))$('festival-skip-season').onclick=jumpSeason;if($('festival-cancel'))$('festival-cancel').onclick=()=>{if(mutate(cancelFestival(state),'Праздник завершён, неиспользованные припасы возвращены'))renderFestival();};$('festival-content').querySelector('[data-open-song-encyclopedia]').onclick=showEncyclopedia;
}
async function showEncyclopedia(){
 if(relicControlActive(state)){toast('Сначала заверши путь избранного');return;}
 openDialog('encyclopedia','<button class="management-close" id="close-encyclopedia" aria-label="Вернуться в город">×</button><div id="encyclopedia-root"><span class="eyebrow">ГЛИНЯНЫЕ ТАБЛИЧКИ</span><h2>Энциклопедия</h2><p role="status">Открываем песенные таблички…</p></div>');$('close-encyclopedia').onclick=closeDialog;
 const request=encyclopediaRequest,root=$('encyclopedia-root');
 try{const {renderSongEncyclopedia}=await import('./ui-encyclopedia.js');if(request!==encyclopediaRequest||modalKind!=='encyclopedia')return;const controller=await renderSongEncyclopedia(root,{translateText:language==='en'?translateGameText:undefined,dataUrl:new URL('./assets/encyclopedia/songs.json?v=ceremony-speed-lights-20261028-1',import.meta.url),onPreviewChange:value=>cityAudio.setPreviewing(value)});if(request!==encyclopediaRequest||modalKind!=='encyclopedia'){controller.destroy();return;}encyclopediaUI=controller;}
 catch{if(request!==encyclopediaRequest||modalKind!=='encyclopedia')return;root.innerHTML='<h2>Энциклопедия</h2><p>Не удалось загрузить песенные таблички.</p><button id="encyclopedia-retry">Попробовать снова</button>';$('encyclopedia-retry').onclick=showEncyclopedia;}
}
function showLifeAnalytics(selectedId){
 openDialog('life',`<button class="management-close" id="close-life" aria-label="Вернуться в город">×</button><div id="life-analytics-root"></div>`);$('close-life').onclick=closeDialog;refreshLifeAnalytics(selectedId);
}
function refreshLifeAnalytics(selectedId){
 const root=$('life-analytics-root');if(modalKind!=='life'||!root)return;
 renderLifeAnalytics(root,state,{civicMemory:civicMemoryHTML,onCivicMemory:showCivicOrder,supplyReport:supplyOverview(state),...(selectedId!==undefined?{selectedId}:{}),onFocus:key=>{const b=state.buildings.find(v=>buildingKey(v)===key);if(!b)return;closeDialog();renderer.focusOn(b.x,b.y);inspected={x:b.x,y:b.y};detail(b.type,false,b);}});
}
function showCityOverview(tab='districts',residentView,group){
 openDialog('citytools',`<button class="management-close" id="close-citytools" aria-label="${tr('Вернуться в город','Return to the city')}">×</button><div id="city-tools-root"></div>`);$('close-citytools').onclick=closeDialog;refreshCityOverview(tab,residentView,group);
}
function refreshCityOverview(tab,residentView,group){
 const root=$('city-tools-root');if(modalKind!=='citytools'||!root||root.contains(document.activeElement)&&['SELECT','INPUT'].includes(document.activeElement.tagName))return;
 renderCityTools(root,state,{language,translateText:language==='en'?translateGameText:undefined,...(tab?{tab}:{}),onVitalHome:openVitalHome,onDistrictBuilding:openDistrictBuilding,residentView,group,audioStatus:cityAudio.status,onInannaMeeting:()=>{const result=startInannaMeeting(state);if(!result.ok){toast(result.reason);return;}closeDialog();paused=false;syncCeremonySpeed();const p=state.miracleCelebration.center;renderer.focusOn(p.x,p.y);save();update();},onFireEvacuate:(kiln,home)=>mutate(evacuateFireHome(state,state.buildings.find(b=>buildingKey(b)===kiln),home),'Семья направилась в укрытие'),onKilnExtinguish:key=>mutate(extinguishKilnFire(state,state.buildings.find(b=>buildingKey(b)===key)),'Соседи понесли воду к печи'),onKilnBank:(key,banked)=>mutate(setKilnBanked(state,state.buildings.find(b=>buildingKey(b)===key),banked),banked?'Обжиг остановлен':'Обжиг разрешён'),onAutoHousing:enabled=>mutate(setAutonomousHousing(state,enabled),enabled?'Самостоятельная стройка разрешена':'Самостоятельная стройка выключена'),mapUpgrade:testMapUpgrade,quickBuild,onTestAction:handleTestAction,onHarvest:()=>mutate(callHarvestWorkers(state),'Объявлен призыв на жатву'),onUnload:()=>mutate(callUnloadWorkers(state),'Объявлен призыв на разгрузку'),onRepair:()=>mutate(callRepairWorkers(state),'Объявлен призыв на расчистку каналов'),onRole:(id,role)=>mutate(setCitizenRole(state,id,role),'Работа жителя изменена; взятый груз будет доставлен'),onInspire:(id,profession)=>{const result=inspireCitizen(state,id,profession);mutate(result,result.success?'Житель обрёл новое призвание':'Вдохновение пока не пришло');},onAssign:(id,key)=>mutate(assignWorkplace(state,id,key),'Житель закреплён за зданием'),onRelease:id=>mutate(assignWorkplace(state,id,''),'Житель вернулся к автоматическому распределению'),onFocus:key=>{const road=state.roads.find(r=>r.id===key);if(road){closeDialog();renderer.focusOn(road.x,road.y);roadDetail(road);return;}const b=state.buildings.find(b=>buildingKey(b)===key);if(!b)return;const {x,y}=b;closeDialog();renderer.focusOn(x,y);inspected={x,y};detail(b.type,false,b);},onCitizen:id=>{const c=state.citizens.find(c=>c.id===id);if(!c)return;closeDialog();renderer.focusOn(c.x,c.y);personDetail(c);}});
}
function handleTestAction(action,data){
 if(action==='cat-scene'||action==='earth-scene'){
  const kind=action==='cat-scene'?'cat':'fertility',result=triggerTestMiracleScene(state,kind);if(!result.ok){toast(result.reason);return;}
  closeDialog();paused=false;syncCeremonySpeed();const p=state.miracleCelebration.center;renderer.focusOn(p.x,p.y);renderer.addEffect(kind,p);save();update();return;
 }
 if(action==='quick-build'){const reason=testToolsReason(state);if(reason){toast(reason);return;}quickBuild=!quickBuild;if(quickBuild){testMapUpgrade=false;document.body.classList.remove('test-map-upgrade');}document.body.classList.toggle('quick-build',quickBuild);if(quickBuild){closeDialog();urukUI.open('build');}else refreshCityOverview('testing');toast(quickBuild?'Быстрое строительство включено':'Быстрое строительство выключено');return;}
 if(action==='map-upgrade'){const reason=testToolsReason(state);if(reason){toast(reason);return;}testMapUpgrade=!testMapUpgrade;selection=null;clearRoadRoute();roadMode=false;renderer.setRoadMode(false);$('open-roads').setAttribute('aria-pressed','false');document.body.classList.remove('is-building');$('map-hint').textContent=testMapUpgrade?'Тест: выбери здание для мгновенного улучшения · Esc — выйти':'Выбери здание или жителя';document.body.classList.toggle('test-map-upgrade',testMapUpgrade);if(testMapUpgrade){closeDialog();toast('Тест: кликай здания для мгновенного улучшения. Esc — закончить.');}return;}
 const result=action==='add-citizens'?addTestCitizens(state,Number(data['add-count'])):action==='resources'?grantTestResources(state,data.resource||'all'):action==='event'?triggerTestEvent(state,data.event):action==='upgrade'?instantTestUpgrade(state,data.building):action==='kill'?killTestCitizens(state,data.citizen===''?[]:[Number(data.citizen)]):action==='kill-many'?killTestCitizens(state,Number(data.count)):{ok:false,reason:'Нет такого действия'};
 if(!mutate(result,action==='add-citizens'?`Добавлено жителей: ${result.count} · в шалашах: ${result.sheltered}`:action==='resources'?'Тест: ресурсы добавлены':action==='upgrade'?'Тест: здание улучшено':action==='event'?'Тестовое событие вызвано':'Начались настоящие похороны'))return;
 if(action==='event'){closeDialog();checkDialogs();}else if(action==='kill'||action==='kill-many'){closeDialog();paused=false;const p=state.funeral?.gather;if(p)renderer.focusOn(p.x,p.y);save();update();}
}
function showManagement(kind){openDialog(kind,`<button class="management-close" id="close-management" aria-label="Вернуться в город">×</button><span class="eyebrow">УПРАВЛЕНИЕ ГОРОДОМ</span><h2>${kind==='construction'?'Стройки':'Жители'}</h2><p>${kind==='construction'?'Высокий приоритет обслуживается первым. Уже взятые грузы заканчивают прежнюю доставку.':'Выбери профессию и вдохнови жителя. Цена попытки и шанс видны в карточке жителя. Лекарь учится в храме, призвание даёт +20% к выбранной работе. Дети трудятся с 16 лет; вера тратится при любом исходе. С грузом он сначала закончит доставку.'}</p><div id="management-list"></div>`);$('close-management').onclick=closeDialog;renderManagement();}
function renderManagement(){
 if(!['construction','residents'].includes(modalKind)||!$('management-list')||$('management-list').contains(document.activeElement))return;
 $('management-list').innerHTML=modalKind==='construction'?(orderedSites(state).map(b=>`<article class="management-row"><h3>${entityName(b)} <small>${b.x}, ${b.y} · ${b.construction.kind==='boat'?'перегрузочная лодка':b.construction.kind==='repair'?'ремонт':b.construction.kind==='upgrade'?`улучшение до ${b.construction.target}`:'новая постройка'}</small></h3>${siteStatus(b)}${priorityControl(b)}<div class="row-actions"><button data-inspect="${b.x},${b.y}">На карте</button><button class="danger" data-cancel="${b.x},${b.y}">Отменить заказ</button></div></article>`).join('')||'<p class="empty-state">Все работы завершены. Новые заказы появятся здесь.</p>'):`<p class="role-help">Дети: ${state.citizens.filter(c=>c.age<16).length} · взрослые: ${state.citizens.filter(c=>c.age>=16&&c.age<55).length} · пожилые: ${state.citizens.filter(c=>c.age>=55).length}<br>1 год города = 2 года возраста · труд с 16 лет · семье нужна свободная кровать.</p>${birthFoodHTML(state)}`+state.citizens.map(c=>`<article class="management-row resident-row"><div><h3>${resident(c)}</h3><p>${familyDetails(c)}<br>Голод ${Math.round(c.hunger||0)}% · здоровье ${Math.round(c.health??100)}%<br>Настроение ${Math.round(residentMood(c,b))}% · вера ${Math.round(c.faith??60)}% · труд ${Math.round(workRate(c,c.siteDuty||state.buildings.find(b=>buildingKey(b)===c.work)?.type||c.role,home)*100)}%<br><span class="${c.clothing<=25?'clothing-poor':''}">Одежда ${Math.ceil(c.clothing??100)}% · ${clothingStatus(c)}</span><br>Дом: ${esc(c.home||'—')} · ${['home','resting'].includes(c.phase)&&(c.diningUntil||0)>state.simTime?'Ужинает с семьёй':c.age>=3&&c.age<16&&c.phase==='home'&&isWorkday(state.simTime)?'Играет у дома':guardActivity(c)||neighborFoodActivity(c)||phases[c.phase]||'Ожидает назначение'}${c.phase==='festival'?' · готовит праздник общины':''}${c.saleJob?' · продажа в караван':c.tradeJob?' · покупка с рынка':''}${c.siteDuty?` · ${roles[c.siteDuty]}`:''}</p></div>${roleControl(c)}</article>`).join('');bindManagement($('management-list'));
}
function updatePlacementControls(){const active=!!selection;$('placement-tools').hidden=!active;$('rotate-building').disabled=!active||renderer.mode!=='3d'||!canRotateBuilding(selection);$('rotate-building').title=renderer.mode==='3d'?'Повернуть здание · R / Shift+R':'Поворот здания доступен в 3D';$('placement-angle').textContent=`${placementRotation*90}°`;renderer.placementRotation=placementRotation;}
function rotatePlacement(direction=1){if(!selection||renderer.mode!=='3d')return;placementRotation=nextRotation(selection,placementRotation,direction);updatePlacementControls();}
function buildingAvailabilityReason(type){
 const deposit={logging:'forest',quarry:'stone'}[type];
 if(deposit&&isStrictSumer(state)&&!state.world.deposits.some(d=>d.kind===deposit)){
  return type==='logging'?'На карте нет лесного месторождения. Дерево можно купить на рынке или речной пристани.':'На карте нет каменного месторождения. Камень можно купить на рынке или речной пристани.';
 }
 return buildingKnowledgeReason(state,type);
}
function showFishingSites(){
 const reason=buildingAvailabilityReason('fishing');
 if(reason){toast(reason);return;}
 const net=networkFor(state,{materializeRoads:false});
 const component=p=>net.components.get(p.key);
 const occupied=new Set(state.citizens.map(c=>c.home));
 const homes=net.ports.filter(p=>isResidence(p.building)&&occupied.has(buildingKey(p.building)));
 const stores=new Set(stockStores(state).map(buildingKey));
 const supplied=new Set(net.ports.filter(p=>stores.has(buildingKey(p.building))).map(component).filter(value=>value!==undefined));
 const nearby=new Map();
 for(const home of homes){
  const district=component(home);
  if(!supplied.has(district))continue;
  for(let dy=-10;dy<=10;dy++)for(let dx=-10;dx<=10;dx++){
   const x=home.building.x+dx,y=home.building.y+dy,distance=Math.hypot(dx,dy),key=`${x},${y}`;
   if(distance>= (nearby.get(key)?.distance??Infinity)||canPlace(state,'fishing',x,y))continue;
   const reachable=[[0,0],[1,0],[0,1],[1,1]].some(([a,b])=>net.components.get(`${x+a},${y+b}`)===district);
   if(reachable)nearby.set(key,{x,y,distance});
  }
 }
 const choices=[...nearby.values()].sort((a,b)=>a.distance-b.distance||a.y-b.y||a.x-b.x).slice(0,3);
 openDialog('fishing-sites',`<button class="management-close" id="close-fishing-sites" aria-label="Закрыть площадки">×</button><h2>Площадки рыбацкой хижины</h2>${choices.length?'<p>К этим береговым клеткам есть сухой подход от жилого двора и склада.</p>':'<p>Рядом с дворами и складами свободных площадок не найдено.</p>'}<div class="dialog-actions">${choices.map(({x,y,distance})=>`<button type="button" data-fishing-site="${x},${y}">Клетка ${x}, ${y} · ${rounded(distance)} кл. до двора</button>`).join('')}<button type="button" id="choose-fishing-manually">Выбрать на карте</button></div>`);
 $('close-fishing-sites').onclick=closeDialog;
 function startPlacement(){closeDialog();if(selection!=='fishing')choose('fishing');}
 $('choose-fishing-manually').onclick=startPlacement;
 for(const button of dialog.querySelectorAll('[data-fishing-site]'))button.onclick=()=>{
  const [x,y]=button.dataset.fishingSite.split(',').map(Number);
  startPlacement();renderer.focusOn(x,y);
 };
}
function choose(type){
 waterProjectDraft=null;
 inspectedDeposit=null;
 if(relicControlActive(state)){toast('Сначала верни реликвию в храм');return;}
 testMapUpgrade=false;document.body.classList.remove('test-map-upgrade');
 const knowledge=buildingAvailabilityReason(type);if(knowledge){toast(knowledge);return;}
 if(selection!==type)placementRotation=0;
 showBuildGroup(groupFor(type).id,type);
 inspected=null;clearRoadRoute();roadMode=false;renderer.setRoadMode(false);$('open-roads').setAttribute('aria-pressed','false');selection=selection===type?null:type;document.body.classList.toggle('is-building',!!selection);
 for(const card of document.querySelectorAll('.building-card')){card.classList.toggle('selected',card.dataset.type===selection);card.setAttribute('aria-pressed',String(card.dataset.type===selection));}
 $('map-hint').textContent=selection?`${buildingDefinition(state,selection).name} · ${selection==='bridge'?'выбери воду':selection==='field'?'земля у реки или рядом с наполненным каналом':selection==='canal'?'соединяй соседние клетки от реки':'выбери свободную клетку'} · Escape — отмена`:'Перетаскивание — карта · колесо — масштаб · клик — выбор';
 $('tile-detail').hidden=true;updatePlacementControls();
}
function buildBenefit(type){
 if(type==='communalHouse')return `2 × 2 · ${COMMUNAL_CAPACITY} места · довольство −${COMMUNAL_MOOD_PENALTY} · без рождений`;
 if(type==='watchHouse')return BUILDINGS[type].effect;
 const b=BUILDINGS[type];if(type==='cityWall')return 'Секция стены · перекрывает проход';if(type==='cityGate')return 'Площадка 2 × 2 · проход вдоль оси ворот';if(type==='musicHouse')return 'До 2 музыкантов · литофон и лира · престиж';if(type==='ishtarGate')return 'Площадка 3 × 3 · Покров Инанны';if(type==='pottery')return 'Глина + вода + топливо → керамика · сушка и обжиг';if(type==='brewery')return 'Еда + вода + сосуд → пиво · семена защищены';if(type==='harbor')return 'Главная река · лодки с лесом и камнем · 2 носильщика';if(type==='kiln')return '4 сырца + 3 тростника → 4 обожжённых · нужны работники';if(type==='brickyard')return 'Глина + тростник + вода → 4 сырца · солнечная сушка';if(type==='waterpoint')return 'Водоносам нужен берег · вода кварталу';if(type==='tailor')return '2 ткани → 1 одежда · нужен мастер';if(type==='sheepfold')return '4 овцы · сбор → 2 шерсти / рейс';if(type==='weaver')return '3 шерсти → 1 ткань · товар караванам';if(type==='field')return state.cropCalendar===AUTUMN_CROPS?'Осень: посев · зима: полив · весна: жатва':'Весна: посев · лето: полив · осень: жатва';if(type==='canal')return 'Вода соседним полям · путь от реки';if(type==='levee')return 'Береговой вал · защита от весеннего разлива';if(type==='healer')return 'Лечение · нужен обученный лекарь · 2 места';if(type==='market')return 'Приём караванов · 2 носильщика';if(type==='house')return '+8 мест для жителей';if(type==='ziggurat')return 'Площадка 2 × 2 · великий храм · вера и престиж';if(type==='depot')return 'Местная еда · 2 носильщика · 60 / материал';if(type==='granary')return '+150 / материал · местный склад';if(type==='bridge')return 'Путь и доставка на другой берег';
 if(type==='garden'&&isStrictSumer(state))return 'Двор 2 × 2 · первый урожай через год, полный через три';
 return `${resourceText(b.output)} / рейс${extractionKinds[type]?' · двор 2 × 2':''}${type==='garden'?' · +4 счастья':''}`;
}
const buildSections=new Map();
const craftPanels=new Map();
$('buildings').setAttribute('aria-label','Группы построек');
for(const group of BUILDING_GROUPS){
 const section=document.createElement('details');section.className='building-accordion';
 section.dataset.buildGroup=group.id;section.open=group.id==='life';
 section.innerHTML=`<summary><span>${group.name}</span><small>${group.types.length}</small></summary>`;
 if(group.id==='craft'){
  const tabs=document.createElement('div');tabs.dataset.craftTabs='';section.append(tabs);
  for(const craft of CRAFT_GROUPS){
   const panel=document.createElement('div');panel.className='accordion-buildings';
   panel.dataset.craftGroup=craft.id;section.append(panel);craftPanels.set(craft.id,panel);
  }
 }else{
  const panel=document.createElement('div');panel.className='accordion-buildings';section.append(panel);
 }
 buildSections.set(group.id,section);$('buildings').append(section);
}
let craftTabs;
function showBuildGroup(id,type){
 const section=buildSections.get(id);if(section)section.open=true;
 urukUI?.selectBuildGroup(id);
 if(id==='craft'&&type)craftTabs?.show(type);
}
for(const [i,[type]]of Object.entries(Object.entries(BUILDINGS))){
 const b=buildingDefinition(state,type);
 const el=document.createElement('button');el.className='building-card';el.dataset.type=type;el.title=`Поставить: ${b.name}`;el.setAttribute('aria-pressed','false');
 el.innerHTML=`<span class="building-icon">${uiIcon(type)}</span><span class="build-copy"><strong>${b.name}</strong><span class="build-effect">${buildBenefit(type)}</span><span class="catalog-cost" data-cost="${type}">${costs(b)}</span><span class="build-lock-reason" hidden></span></span><span class="build-hotkey">${Number(i)<9?Number(i)+1:''}</span>`;
 const choice=document.createElement('div');choice.className='building-choice';const info=document.createElement('button');info.className='building-info';info.type='button';info.textContent='?';info.setAttribute('aria-label',`О здании: ${b.name}`);info.setAttribute('aria-controls','tile-detail');info.title=`Описание: ${b.name}`;
 const group=groupFor(type),craft=craftGroupFor(type);
 info.onclick=()=>{showBuildGroup(group.id,type);detail(type,true);};el.onclick=()=>choose(type);choice.append(el,info);
 const panel=craft?craftPanels.get(craft.id):buildSections.get(group.id).querySelector('.accordion-buildings');
 panel.append(choice);
}
craftTabs=bindCraftTabs(buildSections.get('craft'));
function updateDepthTargetPreview(card){
 const preview=card?.querySelector('[data-depth-quote]');
 if(!preview)return;
 preview.hidden=!state.depthSupply;
 if(preview.hidden){quotedDepthTarget=undefined;return;}
 const {kind,building}=depthCastQuote(state,lastMiracleTarget);
 quotedDepthTarget=building;
 const message=kind==='canal'?'Дождь и +1 доля воды в выбранной сети до конца сезона.':kind==='intake'?`Дождь и пополнение запаса водозабора до ${WATERPOINT_CAPACITY}. Воду доставят водоносы.`:'Выбери канал с водой для подпора или водозабор для пополнения запаса. Без цели пойдёт дождь.';
 if(preview.textContent!==message)preview.textContent=message;
}
const cinema=createMiracleCinema(document,tr,()=>cityAudio.enabled);
function makeMiracleCard(id,m){
 const details=document.createElement('details');details.className='miracle-disclosure'+(m.unlockBuilding||m.unlockQuest?' is-sacred':'');details.dataset.miracle=id;
 details.innerHTML=`<summary class="miracle-card" aria-label="${m.name} · описание и применение"><span class="miracle-symbol">${uiIcon(id)}</span><span><strong>${m.name}</strong><small class="miracle-summary-status"></small></span></summary><section class="miracle-explanation" aria-label="${m.name}"><button class="miracle-close" aria-label="Закрыть описание способности">×</button><h3>${m.name}</h3><p class="miracle-description">${m.desc}</p><div class="miracle-facts"><span>${m.cost} веры</span><span>${DOMAIN_NAMES[m.domain]}</span><span>Отдых: ${m.cooldown} сез.</span></div><p class="miracle-unavailable" hidden></p><p data-miracle-history hidden></p>${id==='abundance'?'<p class="abundance-quote" aria-live="polite" hidden></p>':''}${id==='richCatch'?'<p data-rich-catch-quote aria-live="polite" hidden></p>':''}${id==='peace'?'<p data-peace-quote hidden></p>':''}${id==='relicAwakening'?'<p data-depth-quote hidden></p>':''}${id==='earthMemory'?'<p data-land-cast hidden></p>':''}<button class="miracle-cast" id="miracle-${id}">Применить · ${m.cost} веры</button></section>`;
 details.addEventListener('toggle',()=>{if(details.open)for(const other of $('miracles').querySelectorAll('details'))if(other!==details)other.open=false;if(id==='revelation'||id==='healing'||id==='peace'||id==='earthMemory')update();});
 details.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();details.open=false;details.querySelector('summary').focus();}});
 details.querySelector('.miracle-close').onclick=()=>{details.open=false;details.querySelector('summary').focus();};
 const el=details.querySelector('.miracle-cast');
 const previewFilm=document.createElement('button');
 previewFilm.type='button';previewFilm.className='film-preview';
 previewFilm.textContent=renderer.scene?tr('▷ Ролик и эффект бесплатно','▷ Preview film and effect for free'):tr('▷ Смотреть ролик бесплатно','▷ Preview film for free');
 previewFilm.onclick=()=>cinema.play(id,m.name,true,()=>{
  if(renderer.scene){
   details.open=false;
   startLandscape(renderer,id,null,{preview:true});
  }
 });
 el.after(previewFilm);
 if(id==='revelation'){
  const choice=document.createElement('label');
  choice.dataset.revelationBranch='';
  choice.innerHTML=`Ветвь <select aria-label="Ветвь Откровения"><option value="">Выбрать…</option>${Object.entries(REVELATION_BRANCHES).map(([key,branch])=>`<option value="${key}">${branch.label}</option>`).join('')}<option value="prestige">Только +12 престижа</option></select>`;
  el.before(choice);
  choice.querySelector('select').onchange=()=>update();
 }
 if(id==='healing'){
  const agreement=document.createElement('label');
  agreement.dataset.arrivalAgreement='';
  agreement.innerHTML='<input type="checkbox" value="libation"> Оставить воду для семейного возлияния (+1 вода)';
  agreement.hidden=true;
  agreement.querySelector('input').onchange=()=>update();
  const preview=document.createElement('p');
  preview.dataset.arrivalPreview='';
  preview.setAttribute('aria-live','polite');
  preview.hidden=true;
  el.before(agreement,preview);
 }
 el.onclick=()=>{const branch=details.querySelector('[data-revelation-branch] select')?.value;
  let target=lastMiracleTarget;
  if(id==='abundance'&&quotedAbundance)target={...target,...quotedAbundance};
  if(id==='richCatch'&&quotedFishingYard)target={...target,expectedYard:quotedFishingYard};
  if(id==='relicAwakening'&&quotedDepthTarget!==undefined)target={...target,expectedDepthTarget:quotedDepthTarget};
  const result=miracle(state,id,id==='revelation'&&state.revelationEvidence?{branch}:id==='healing'&&state.arrivalHospitality?{count:Number(el.dataset.arrivalCount),home:el.dataset.arrivalHome,homeRef:quotedArrivalHome,custom:el.dataset.arrivalCustom}:id==='peace'&&state.peaceDiscovery?{...lastMiracleTarget,ids:JSON.parse(el.dataset.peaceIds||'[]')}:target,{
   previousCast:Number(el.dataset.castNumber),price:Number(el.dataset.castPrice)
  });if(result.ok){details.open=false;
   save();
   cinema.play(id,m.name,false,()=>{
   miracleWake($('city').parentNode,id);
   const oldTarget=renderer.camera?.target?.clone?.();
   let effectPoint=state.miracleCelebration?.center||lastMiracleTarget;
   blessingPresentation.skip();inannaPresentation.skip();landPresentation.skip();depthPresentation.skip();starPresentation.skip();peacePresentation.skip();arrivalPresentation.skip();windPresentation.skip();abundancePresentation.skip();sunlightPresentation.skip();revelationPresentation.skip();shapingPresentation.skip();if(id==='rain'){creatorPresentation.skip();catchPresentation.skip();rainPresentation.cast(state,lastMiracleTarget,performance.now());}
 else if(id==='richCatch'){creatorPresentation.skip();rainPresentation.skip();earthPresentation.skip();effectPoint=richCatchQuote(state,result.receipt.fishing).yard;catchPresentation.cast(state,effectPoint);}
 else if(id==='inannaProtection'&&state.inannaDiscovery){
  rainPresentation.skip();earthPresentation.skip();catchPresentation.skip();creatorPresentation.skip();
  const gate=inannaGateFor(state),stores=state.buildings.filter(isPestStore);
  if(gate)stores.sort((a,b)=>Math.hypot(a.x-gate.x,a.y-gate.y)-Math.hypot(b.x-gate.x,b.y-gate.y));
  const point=stores[0]||gate;
  if(point){effectPoint=point;renderer.focusOn(point.x,point.y);}
  inannaPresentation.cast({gate,stores});
 }
 else if(id==='earthMemory'&&state.landMemoryCast){
  rainPresentation.skip();earthPresentation.skip();catchPresentation.skip();creatorPresentation.skip();
  const rows=landSceneRows(state,state.landMemoryCast.stories);
  const place=rows.find(row=>row.place)?.place;
  if(place){effectPoint=place;renderer.focusOn(place.x,place.y);}
  landPresentation.cast(rows);
 }
 else if(id==='relicAwakening'&&state.depthSupply){
  rainPresentation.skip();earthPresentation.skip();catchPresentation.skip();creatorPresentation.skip();
  const depth=result.receipt.depth;
  const wave=depth.kind==='intake'?{point:depth}:depth.kind==='canal'?irrigationFor(state).depthWave:null;
  if(wave){effectPoint=wave.point;renderer.focusOn(wave.point.x,wave.point.y);}
  depthPresentation.cast(wave);
 }
 else if(id==='stars'&&state.starObservations){rainPresentation.skip();earthPresentation.skip();catchPresentation.skip();creatorPresentation.skip();starPresentation.cast();}
 else if(id==='peace'&&state.peaceDiscovery){rainPresentation.skip();earthPresentation.skip();catchPresentation.skip();creatorPresentation.skip();peacePresentation.cast();}
 else if(id==='healing'&&result.receipt.population.reserved){rainPresentation.skip();earthPresentation.skip();catchPresentation.skip();creatorPresentation.skip();arrivalPresentation.cast(result.receipt.population.reserved);}
 else if(id==='shaping'&&state.shapingProjects){rainPresentation.skip();earthPresentation.skip();catchPresentation.skip();creatorPresentation.skip();shapingPresentation.cast(state.shapingBatches?.rows.at(-1));}
 else if(id==='revelation'&&state.revelationEvidence){rainPresentation.skip();earthPresentation.skip();catchPresentation.skip();creatorPresentation.skip();revelationPresentation.cast(state,branch==='prestige'?null:state.revelationEvidence.advice);}
 else if(id==='sunlight'&&state.sunlightChapter){rainPresentation.skip();earthPresentation.skip();catchPresentation.skip();creatorPresentation.skip();sunlightPresentation.cast(state);}
 else if(id==='abundance'&&state.abundanceGift){rainPresentation.skip();earthPresentation.skip();catchPresentation.skip();creatorPresentation.skip();abundancePresentation.cast(state);}
 else if(id==='haste'&&state.windDelivery){rainPresentation.skip();earthPresentation.skip();catchPresentation.skip();creatorPresentation.skip();windPresentation.cast(state,lastMiracleTarget);}
 else if(id==='inspiration'&&state.creatorMaterials){rainPresentation.skip();earthPresentation.skip();catchPresentation.skip();creatorPresentation.cast(state);}
 else {if(id==='fertility'){creatorPresentation.skip();catchPresentation.skip();}if(!renderer.scene)renderer.addEffect(id,state.miracleCelebration?.center||lastMiracleTarget);}
   if(id==='bless')blessingPresentation.cast(state,result.receipt.population);
   const targetNow=renderer.camera?.target;
   if(oldTarget&&!oldTarget.equals(targetNow))effectPoint={x:targetNow.x/6,y:targetNow.z/6};
   startLandscape(renderer,id,effectPoint);
   toast(`${m.name} · ${state.name}`);update();checkDialogs();
   });
  }else toast(result.reason);};$('miracles').append(details);return el;
}
for(const [id,m]of Object.entries(MIRACLES))if(shouldShowMiracle(state,id))makeMiracleCard(id,m);
const civicOutcomes={help:'Помощь дошла',theft:'Кража зерна',closed:'Просьба закрыта',reconciled:'Стороны разошлись',assault:'Ранение у амбара',killing:'Гибель у амбара'};
function civicMemoryHTML(id){
 const entries=state.civicOrder?.history.filter(q=>q.person===id||q.guard===id||q.restitution?.author===id).slice(0,5)||[];
 return entries.length?`<section><b>Записи общины</b><ul>${entries.map(q=>`<li><button type="button" class="resident-link" data-civic-memory="${civicCaseKey(q)}">${civicOutcomes[q.outcome]} · год ${q.year}</button></li>`).join('')}</ul></section>`:'';
}
function showCivicOrder(selected,year,crisis){
 const crisisIndex=state.waterCrises?.indexOf(crisis)??-1;
 const civic=state.civicOrder;
 if(!civic)return;
 const law=civic.law,incident=civic.case,authors=state.citizens.filter(c=>c.age>=16&&c.calling==='lawmaker');
 const title=civicCityEpithet(state);
 const selectedEntry=civic.history.find(q=>civicCaseKey(q)===selected);
 const selectedYear=civic.years.find(q=>q.year===year);
 const entries=selectedEntry?[selectedEntry]:civic.history.slice(0,10);
 const storeButton=key=>key&&state.buildings.some(b=>buildingKey(b)===key)?`<button type="button" data-civic-store="${esc(key)}">Склад ${esc(key)}</button>`:'';
 const routeButton=id=>state.district?.jobs.some(job=>job.id===id&&job.delivered+(job.cancelled||0)<job.amount-1e-7)?`<button type="button" data-civic-job="${id}">Маршрут груза</button>`:'';
 const caseHTML=q=>{
  const progress=q.outcome==='theft'?civicRestitution(state,q):null;
  return `<li><b>${civicOutcomes[q.outcome]}</b> · ${resident(q.person)} · двор ${esc(q.home)} · год ${q.year}${q.source?` · ${storeButton(q.source)||esc(q.source)}`:''}${q.guard!==undefined?` · ${resident(q.guard)}`:''}${q.amount?` · ${foodAmount(q.amount)} ед. зерна`:''}
  ${progress?`<p>${q.restitution?`Решение записал ${esc(q.restitution.name)}. `:''}${progress.complete?'Возмещение доставлено.':progress.active?'Перевозка заказана.':'Ожидает возмещения.'} Возмещено ${foodAmount(progress.paid)} из ${foodAmount(q.amount)}. ${routeButton(q.restitution?.job)}</p>${!progress.complete&&!progress.active?(authors.some(c=>c.id===law?.author)?`<button type="button" data-civic-restitution="${civicCaseKey(q)}">Назначить возмещение зерном</button>`:'<small>Нужен действующий законодатель со сводом.</small>'):''}`:''}</li>`;
 };
 openDialog('civic-order',`<button type="button" class="management-close" id="close-civic-order" aria-label="Закрыть свод законов">×</button>
 <span class="eyebrow">ОБЩИНА И ЛЕТОПИСЬ</span><h2>${esc(title||'Законы города')}</h2>
 <details class="food-forecast"><summary>Судебные дела в эпоху III династии Ура</summary><p>Таблички конца III тысячелетия до н. э. сохраняют записи отдельных тяжб и судебных решений. Царские сборники законов составляют отдельный вид источников. Просьбы дворов, игровой штраф и порядок возмещения придуманы для этой долины. <a href="https://cdli.earth/articles/cdln/2015-6" target="_blank" rel="noopener">Исследование судебной таблички Ур III</a></p></details>
 ${selectedYear&&!crisis?yearSummary(selectedYear):''}
 ${crisis?waterCrisisHTML(crisis):''}
 ${!crisis&&state.waterCrises?.length?`<section class="food-forecast"><h3>Решения о поливе</h3>${state.waterCrises.map((record,index)=>`<button type="button" data-open-water-crisis="${index}">День ${record.day+1} · год ${record.year}${record.preferred?` · поле ${esc(record.preferred)}`:''}</button>`).join(' ')}</section>`:''}
 <section class="food-forecast"><h3>Просьбы дворов</h3>${incident?`<p>${resident(incident.person)} просит зерно для двора ${esc(incident.home)}.</p>${incident.guard!==undefined?`<p>${resident(incident.person)} и ${resident(incident.guard)} спорят у склада ${storeButton(incident.source)||esc(incident.source)}.</p><button type="button" id="reconcile-civic">Примирить стороны</button>`:''}<div class="dialog-actions"><button type="button" class="primary" id="send-civic-aid"${civicAidPending(state)?' disabled':''}>${civicAidPending(state)?'Помощь в пути':'Заказать доставку зерна'}</button><button type="button" id="open-civic-home">Путь помощи</button>${storeButton(state.district?.jobs.find(job=>job.id===incident.aid)?.source)}${crisis?.aid?.job===incident.aid?'':routeButton(incident.aid)}</div>`:'<p>Открытых просьб пока нет.</p>'}</section>
 <section class="food-forecast"><h3>Глиняная табличка</h3>
 ${law?`<p>Записал ${esc(law.name)} · год ${law.year}.</p><ol><li>Если двору не хватает зерна, он может попросить общину о помощи.</li><li>Доверяющие своду ждут помощь на день дольше. Из связанного склада заказывают две меры зерна, если есть свободный запас.</li><li>Записанную кражу можно возместить из свободного запаса другого склада.</li></ol>`:'<p>Вдохнови взрослого призванием «Законодатель» в карточке жителя. Он сможет записать свод за 1 глину.</p>'}
 ${authors.filter(c=>c.id!==law?.author).map(c=>{const reason=civicLawReason(state,c.id);return `<p>${esc(displayName(state,c))} · <button type="button" data-publish-law="${c.id}"${reason?' disabled':''}>Записать свод · 1 глина</button>${reason?` <small>${esc(reason)}</small>`:''}</p>`;}).join('')}</section>

 <section class="food-forecast"><h3>${selectedEntry?'Запись общины':'Записи о поступках'}</h3>${entries.length?`<ul>${entries.map(caseHTML).join('')}</ul>`:'<p>Записей пока нет.</p>'}
 ${selectedEntry?'<button type="button" id="all-civic-cases">Все записи</button>':''}
 ${!selectedYear&&civic.years.length?`<h3>Имена лет</h3><ul>${civic.years.map(q=>`<li><button type="button" class="resident-link" data-civic-year="${q.year}">${q.year} · ${esc(q.title)}</button></li>`).join('')}</ul>`:''}</section>`);
 function yearSummary(q){
  const events=civic.history.filter(entry=>entry.year===q.year);
  const outcome=q.title.includes('кровь')?'killing':q.title.includes('уносили')?'theft':q.title.includes('помощь')?'help':null;
  const cause=events.find(entry=>entry.outcome===outcome);
  const ordered=(cause?[cause,...events.filter(entry=>entry!==cause)]:events).slice(0,3);
  const waterCause=q.title===WATER_CRISIS_YEAR_TITLE?waterCrisisForYear(state,q.year):null;
  const lawCause=!waterCause&&!outcome&&civic.law?.year===q.year?civic.law:null;
  return `<section class="food-forecast"><span class="eyebrow">ИТОГ ${q.year}-ГО ГОДА</span><h3>${esc(q.title)}</h3>
  ${waterCause?`<p>Причина имени · распределение полива и подтверждённая выдача зерна двору ${esc(waterCause.aid.home)}.</p><button type="button" data-open-water-crisis="${state.waterCrises.indexOf(waterCause)}">Открыть решение о поливе</button>`:lawCause?`<p>Причина имени: ${resident(lawCause.author)} записал свод законов.</p>`:!cause?`<p>Имя сохранено в летописи. Первичная запись больше недоступна.</p>`:''}
  ${ordered.length?`<ol>${ordered.map(entry=>`<li>${entry===cause?'<b>Причина имени:</b> ':''}${esc(civicOutcomes[entry.outcome])} · ${resident(entry.person)} · <button type="button" data-civic-year-home="${esc(entry.home)}">Двор ${esc(entry.home)}</button></li>`).join('')}</ol>`:''}
  <p><a href="https://cdli.earth/articles/cdlj/2013-1" target="_blank" rel="noopener">Имена лет в Ур III</a> · выбор по событиям дворов — правило игры.</p>
  <button type="button" id="all-civic-cases">Все записи</button></section>`;
 }
 function waterCrisisHTML(record){
  const aid=record.aid,after=aid?.after;
  const fields=record.fields.map(field=>`<li>Поле ${esc(field.key)} · ${field.irrigated?'получило долю':'уступило долю'} · ${field.yield===null?'урожай ещё не созрел':`созрело ${foodAmount(field.yield)} ед.`}${field.harvested===null?'':` · собрано ${foodAmount(field.harvested)} ед.`}</li>`).join('');
  const canLink=!aid&&incident;
  return `<section class="food-forecast"><h3>Решение о поливе · день ${record.day+1}</h3>
   ${selectedYear?`<button type="button" data-civic-year="${selectedYear.year}">← Назад к итогу ${selectedYear.year}-го года</button>`:''}<ul>${fields}</ul>
   ${aid?`<p>Двор ${esc(aid.home)} · ${resident(aid.person)}. Доставлено ${foodAmount(aid.delivered)} из ${foodAmount(aid.ordered)} ед.</p>
   <p>Еда до помощи · ${foodAmount(aid.initialFood)} ед. ${after?`На день ${after.day+1} · ${after.food===null?'двор недоступен':`${foodAmount(after.food)} ед. дома`}${after.hunger===null?'':` · голод жителя ${rounded(after.hunger)}%`}.`:'Повторная проверка через три дня.'}</p>
   ${routeButton(aid.job)}`:'<p>Просьба двора пока не связана с этим решением.</p>'}
   ${canLink?`<button type="button" id="water-crisis-aid">Связать помощь двору ${esc(incident.home)}</button>`:''}</section>`;
 }
 for(const button of dialog.querySelectorAll('[data-open-water-crisis]'))button.onclick=()=>
  showCivicOrder(undefined,year,state.waterCrises[Number(button.dataset.openWaterCrisis)]);
 $('water-crisis-aid')?.addEventListener('click',()=>{
  const record=state.waterCrises?.[crisisIndex];
  if(record!==crisis||state.civicOrder?.case!==incident)return;
  const result=civicAidPending(state,incident)?{ok:true,id:incident.aid}:sendCivicAid(state);
  if(!result.ok){toast(result.reason);return;}
  const job=state.district?.jobs.find(item=>item.id===result.id);
  if(mutate({ok:linkWaterCrisisAid(state,crisis,incident,job),reason:'Заказ помощи недоступен'},'Помощь связана с решением о поливе'))
   showCivicOrder(undefined,year,crisis);
 });
 $('close-civic-order').onclick=closeDialog;
 function inspectCivicBuilding(b){
  closeDialog();clearSupplyRoute();if(selection)choose(selection);
  inspected={x:b.x,y:b.y};renderer.focusOn(b.x,b.y);detail(b.type,false,b);
 }
 for(const button of dialog.querySelectorAll('[data-civic-store]'))button.onclick=()=>{
  const b=state.buildings.find(item=>buildingKey(item)===button.dataset.civicStore);
  if(b)inspectCivicBuilding(b);
 };
 for(const button of dialog.querySelectorAll('[data-civic-job]'))button.onclick=()=>{
  const job=state.district?.jobs.find(item=>item.id===Number(button.dataset.civicJob));
  const route=job&&districtSupplyRoute(state,job);
  if(!route?.points.length){toast('Маршрут груза сейчас недоступен');return;}
  inspectCivicBuilding(route.home);drawSupplyRoute(buildingKey(route.home),'civic',route,route.source);
 };

 for(const button of dialog.querySelectorAll('[data-civic-year]'))button.onclick=()=>showCivicOrder(undefined,Number(button.dataset.civicYear));
 $('all-civic-cases')?.addEventListener('click',()=>showCivicOrder());
 for(const button of dialog.querySelectorAll('[data-civic-year-home]')){
  button.disabled=!state.buildings.some(b=>isResidence(b)&&buildingKey(b)===button.dataset.civicYearHome);
  button.onclick=()=>showSupplyHome(button.dataset.civicYearHome);
 }
 for(const button of dialog.querySelectorAll('[data-civic-restitution]'))button.onclick=()=>{
  if(mutate(orderCivicRestitution(state,button.dataset.civicRestitution),'Возмещение заказано'))showCivicOrder(selected);
 };
 for(const button of dialog.querySelectorAll('[data-publish-law]'))button.onclick=()=>{
  if(mutate(publishCivicLaw(state,Number(button.dataset.publishLaw)),'Свод записан'))showCivicOrder();
 };
 if(incident){
  $('reconcile-civic')?.addEventListener('click',()=>{if(mutate(reconcileCivicConflict(state),'Спор закрыт'))showCivicOrder();});
  $('send-civic-aid').onclick=()=>{if(mutate(sendCivicAid(state),'Носильщики получили заказ'))showCivicOrder();};
  $('open-civic-home').onclick=()=>openHouseholdRoute(incident.home,'food');
 }
}
for(const id of ['open-civic-order','civic-story'])$(id)?.addEventListener('click',showCivicOrder);

$('civic-year-review')?.addEventListener('click',()=>showCivicOrder(undefined,state.civicOrder?.years[0]?.year));
function update(){
 renderMentor();
 const yearReview=$('civic-year-review'),lastYear=state.civicOrder?.years[0];
 if(yearReview){
  yearReview.hidden=!lastYear;
  if(lastYear){
   const label=`Итог ${lastYear.year}-го года`;
   if(yearReview.textContent!==label)yearReview.textContent=label;
   yearReview.title=lastYear.title;
  }
 }
 urukUI?.refresh(state);refreshEventOffer();
 const civicMenu=$('open-civic-order'),civicStory=$('civic-story');
 if(civicMenu&&civicStory){
  civicMenu.hidden=civicStory.hidden=!state.civicOrder;
  const label=civicCityEpithet(state)||'Законы и просьбы дворов';
  if(civicStory.textContent!==label)civicStory.textContent=label;
 }
 godhoodUI.refresh();modeBadge.textContent=gameModeLabel(state,language);
 const soundEnabled=!!cityAudio.enabled;$('toggle-sound').textContent=soundEnabled?'Звук включён':'Звук выключен';$('toggle-sound').setAttribute('aria-pressed',String(soundEnabled));
 for(const card of document.querySelectorAll('.building-card')){const reason=buildingAvailabilityReason(card.dataset.type);card.disabled=!!reason;card.classList.toggle('knowledge-locked',!!reason);card.title=reason||`Поставить: ${buildingDefinition(state,card.dataset.type).name}`;const hint=card.querySelector('.build-lock-reason');hint.hidden=!reason;if(hint.textContent!==reason)hint.textContent=reason;updateBuildingCardName(card,state,translateGameText);}
 for(const id of ['lay-roads','open-roads']){const reason=buildingKnowledgeReason(state,'road');$(id).disabled=!!reason;$(id).title=reason||'Проложить или улучшить путь';}
 $('test-resources').disabled=false;$('test-resources').title='Открыть вкладку тестирования: события, ресурсы, улучшения и похороны';
 document.body.classList.toggle('relic-control-active',relicControlActive(state));for(const el of document.querySelectorAll('.build-panel,#miracles,.time-controls [data-speed],#next-season,#day-cycle,#open-photo'))el.inert=relicControlActive(state);relicUI.refresh();
 const foodReport=renderFoodWarnings();
 refreshPulse(state,foodReport);
 const clayRisk=clayPolicy(state);
 clayAlert.hidden=!clayRisk;
 if(clayRisk){
  const forecast=clayForecast(state);
  const label=clayRisk.remaining?(forecast.days!=null?clayDays(forecast.days,tr):tr('Осталось ','Left ')+Math.ceil(clayRisk.remaining)):tr('Исчерпана','Depleted');
  if(clayAlert.firstChild.lastChild.textContent!==label)clayAlert.firstChild.lastChild.textContent=label;
 }
 refreshCouncil(foodReport);
 const r=state.resources,stats=citySimulation.enabled?readWorkforce(state):workforceStats(state),marketPorters=state.citizens.filter(c=>c.tradeJob||c.saleJob).length,quarterPorters=state.citizens.filter(c=>c.districtJob).length;
 const balance=seasonBalance(state);
 resourceBar.render(state,balance,storage(state),foodReport.forecast.reserve,foodReport);
 $('population').title=`Дети: ${state.citizens.filter(c=>c.age<16).length} · взрослые: ${state.citizens.filter(c=>c.age>=16&&c.age<55).length} · пожилые: ${state.citizens.filter(c=>c.age>=55).length}`;$('population').textContent=`${state.population} / ${state.capacity}`;$('happiness').textContent=`☀ ${Math.round(state.happiness)}%`;$('happiness').style.color=state.happiness<40?'#aa654a':'';
 const efficiency=workers(state,citySimulation.enabled?stats:undefined);const ground=!state.buildings.some(b=>b.type==='granary'&&(!b.construction||b.construction.kind==='upgrade'));$('ground-storage-note').hidden=!ground;$('ground-storage-note').textContent=state.buildings.some(b=>b.starterHut)?'Запасы и припасы хранятся внутри домов':'Без амбара · запасы на земле у разгрузки';$('workers').textContent=`${stats.employed+stats.builders+(stats.carriers??0)+(stats.manualGatherers??0)+marketPorters+quarterPorters} / ${state.population}`;$('labor-meter').style.width=`${efficiency*100}%`;
 $('labor-note').textContent=state.funeral&&state.funeral.scope!=='family'?'Траурная процессия. Назначения и все грузы сохранены; работа продолжится после возвращения.':stats.disconnected?`Нет пути к ${stats.disconnected} рабочим зданиям. Нужен мост или склад на этом берегу.`:`Строители: ${stats.builders} · носильщики: ${stats.carriers??0} · площадки: ${stats.sites} · рынок: ${marketPorters} · склады: ${quarterPorters}. Собирают: ${stats.working} · несут груз: ${stats.carrying}. Ресурсы поступают только после доставки.`;
 $('date').title='Месяц длится одни сутки. На скорости 1× год проходит за 20 минут. За год города жители взрослеют на 2 года, дети работают с 16 лет.';const calendar=calendarAt(state),clock=lightingAt(state.simTime),clockLabels=gameClockLabels(calendar,clock,clockText(state.simTime),language);$('date').textContent=clockLabels.date;$('season-icon').textContent=['❀','☀','❧','❄'][state.season];
 setHTML($('season-track'),monthTrackHTML(state));
 const threatMemory=state.fearCrisis?.last;
 const fearBadge=$('fear-reputation');
 if(fearBadge){
  fearBadge.hidden=!threatMemory;
  if(threatMemory)fearBadge.textContent=`Грозный приказ · ${threatSiteLabel(threatMemory.kind)} ${threatMemory.x}, ${threatMemory.y} · подчинились ${threatMemory.people.length} чел. · напряжение ${fearTension(state)}`;
 }
 $('god-name').textContent=divineNameLabel(state.name,language);$('god-rating').textContent=`Слава ${state.divinity.rating} · вдохновлено ${state.divinity.inspirationSuccesses} · вера людей ${Math.round(beliefMultiplier(state)*60)}%`;setHTML($('god-description'),MOURNING_NAMES.includes(state.name)?'Город помнит тех, кого потерял.<br>Люди называют бога по судьбе своих близких.':Object.values(state.divinity.domains).some(v=>v>0)?'Твоё имя рождается из деяний.<br>Деяния остаются в памяти людей.':'Люди строят город.<br>Ты выбираешь, каким богом стать.');
 $('god-level').textContent=count(state,'ziggurat')?'III · БОГ ВЕЛИКОГО ГОРОДА':state.population>=24?'II · ПОКРОВИТЕЛЬ ГОРОДА':'I · ДУХ ПОСЕЛЕНИЯ';$('pantheon').textContent=`Заслуженные имена · ${new Set([...state.divinity.names,...earnedResultNames(state)]).size}`;
 const weather=weatherAt(state);$('weather').textContent=state.drought?`☀ Засуха · ${state.drought} сез.`:state.rain?`☂ Благодатный дождь · ${state.rain} сез.`:({sunny:'☀ Ясно',cloudy:'☁ Облачно',rain:'☂ Дождь',wind:'≋ Ветер'}[weather.type]);$('weather').classList.toggle('drought',!!state.drought);

 const signature=`${state.news.length}|${state.news[0]?.title}|${state.tick}`;
 if(signature!==newsSignature){newsSignature=signature;const linkedText=residentTextRenderer(state);$('news').innerHTML=state.news.map(n=>`<article class="news-item ${['good','bad','miracle','year','build','info'].includes(n.kind)?n.kind:'info'}"><small>ГОД ${n.year} · ${SEASONS[n.season].toUpperCase()}</small><h3>${linkedText(n.title)}</h3><p>${linkedText(n.text.replace('Приведи кошку или назначь сторожа.','Назначь сторожа: жители пока защищают запасы своими силами.'))}</p></article>`).join('');}
 const g=goals(state),hearth=hearthEndingOffer(state),chapter=campaignChapterView(state);
 const campaign=state.hearthEnding?'<button type="button" data-hearth-ending>Бог очагов · завершено</button>'
  :hearth?'<button type="button" data-hearth-ending>Открыть финал «Бог очагов»</button>'
  :isStrictSumer(state)&&gameMode(state)==='awakening'&&state.godhood.namelessEndingAt===undefined
   ?'<small>Бог очагов · сохрани рассказ о первой помощи в семье после смерти рассказчика. Двору нужны еда на ужин и вода на день.</small>':'';
 const waterEnding=state.waterEnding?'<button type="button" data-water-ending>Бог общей воды · завершено</button>'
  :waterEndingOffer(state)?'<button type="button" data-water-ending>Открыть финал «Бог общей воды»</button>'
  :chapter&&state.godhood.namelessEndingAt===undefined?'<small>Бог общей воды · укрой соседей при разливе и доставь воду двум дворам из одного общего водозабора.</small>':'';
 const craftEnding=state.craftEnding?'<button type="button" data-craft-ending>Бог мастерства · завершено</button>'
  :craftEndingOffer(state)?'<button type="button" data-craft-ending>Открыть финал «Бог мастерства»</button>'
  :chapter&&state.godhood.namelessEndingAt===undefined?'<small>Бог мастерства · обучи строителя следующего поколения до III уровня и прими весь лес по исполненному торговому договору.</small>':'';
 const cityEnding=state.cityEnding?'<button type="button" data-city-ending>Бог города · завершено</button>'
  :cityEndingOffer(state)?'<button type="button" data-city-ending>Открыть финал «Бог города»</button>'
  :chapter&&state.godhood.namelessEndingAt===undefined?'<small>Бог города · заслужи общее имя, сохрани посвящение в действующем храме и исполни обеты двум дворам.</small>':'';
 const foreign=state.foreignName?.endingAt!=null?'<button type="button" data-foreign-ending>Имя за рекой · завершено</button>'
  :foreignEndingOffer(state)?'<button type="button" data-foreign-ending>Открыть финал «Имя за рекой»</button>'
  :chapter&&state.godhood.namelessEndingAt===undefined?`<small>Имя за рекой · ${state.foreignName?'дождись вести в следующий визит того же торгового партнёра.':'прими паломника, сохрани его посвящение и дождись купцов.'}</small>`:'';
 const monument=monumentLifeView(state);
 const monumentHTML=monument?`<section data-monument-life><h4>Жизнь после монумента</h4><p>Зиккурат · ${esc(monument.temple)}</p><ul><li>${monument.dedication?'✓':'○'} Новое посвящение записано хранителем зиккурата</li><li>${monument.vow?'✓':'○'} Новый обет снабжения исполнен</li></ul></section>`:'';
 const chapterHTML=chapter?`<section class="goal" data-campaign-chapter="${chapter.rank}"><div><b>${esc(chapter.title)}</b><p>${esc(chapter.condition)}</p></div></section>`:'';
 setHTML($('goals'),chapterHTML+g.map(v=>`<div class="goal ${v.done?'done':''}"><span>${v.done?'✓':'○'}</span>${v.label}</div>`).join('')+campaign+waterEnding+craftEnding+cityEnding+foreign+monumentHTML);
 const hearthButton=$('goals').querySelector('[data-hearth-ending]');
 if(hearthButton)hearthButton.onclick=showHearthEnding;
 const waterButton=$('goals').querySelector('[data-water-ending]');
 if(waterButton)waterButton.onclick=showWaterEnding;
 const craftButton=$('goals').querySelector('[data-craft-ending]');
 if(craftButton)craftButton.onclick=showCraftEnding;
 const cityButton=$('goals').querySelector('[data-city-ending]');
 if(cityButton)cityButton.onclick=showCityEnding;
 const foreignButton=$('goals').querySelector('[data-foreign-ending]');
 if(foreignButton)foreignButton.onclick=showForeignEnding;
 $('goal-number').textContent=`${g.filter(v=>v.done).length} / ${g.length}`;
 for(const [id,m]of Object.entries(MIRACLES)){
  if(!shouldShowMiracle(state,id)){const old=$(`miracle-${id}`);if(old)old.closest('details').hidden=true;continue;}const el=$(`miracle-${id}`)||makeMiracleCard(id,m),price=miraclePrice(state,id);const gift=id==='abundance'&&state.abundanceGift?abundanceQuote(state,lastMiracleTarget):null;let fishing;const reason=relicControlActive(state)?'Ты ведёшь избранного':miracleKnowledgeReason(state,id)||miracleLockReason(state,id)||((state.miracleCelebration||['cat','fertility'].includes(id))?miracleCelebrationReason(state):'')|| (cityFuneral(state)?'Город провожает умерших':state.lost?'Поселение покинуто':state.event?'Реши событие':state.cooldowns[id]?`Через ${state.cooldowns[id]} сез.`:r.faith<price?`Нужно ${price} веры`:id==='cat'&&catReason(state)?catReason(state):id==='abundance'?(gift?.reason||(!gift&&r.food>=storage(state)?'Амбары полны':'')):id==='richCatch'?(fishing=richCatchQuote(state,lastMiracleTarget)).reason:state.happiness>=100?populationMiracleQuote(state,id)?.reason||'':'');
  if(id==='abundance')quotedAbundance=gift?.store?{expectedStore:gift.store,expectedAmount:gift.amount}:undefined;
  const card=el.closest('details'),branch=card.querySelector('[data-revelation-branch]');
  if(id==='richCatch'){
   quotedFishingYard=fishing?.yard;
   const preview=card.querySelector('[data-rich-catch-quote]');
   preview.hidden=!quotedFishingYard;
   const text=quotedFishingYard?`Рыбацкий двор · ${fishing.yard.x}, ${fishing.yard.y}. Усиленных уловов: ${RICH_CATCH_CHARGES}.`:'';
   if(preview.textContent!==text)preview.textContent=text;
  }
  if(branch)branch.hidden=!state.revelationEvidence;
  const advice=branch&&!branch.hidden&&card.open&&!reason?revelationAdviceQuote(state,branch.querySelector('select').value):null;
  const shaping=id==='shaping'&&state.shapingProjects&&!reason&&card.open?
   shapingBatchQuote(state,lastMiracleTarget,{connected:(from,to)=>connectedStores(state,from,to)}):null;
  const agreement=card.querySelector('[data-arrival-agreement]');
  if(agreement)agreement.hidden=!state.arrivalHospitality||!!state.arrivalGroup;
  const custom=agreement&&!agreement.hidden&&agreement.querySelector('input').checked?'libation':undefined;
  const callQuote=id==='healing'&&state.arrivalHospitality&&card.open&&!reason&&!state.arrivalGroup?arrivalQuote(state,networkFor(state),{custom}):null;
  const arrival=callQuote?.offer;
  if(id==='healing'){
   quotedArrivalHome=arrival?.homeRef;
   if(custom&&arrival)el.dataset.arrivalCustom=custom;
   else delete el.dataset.arrivalCustom;
  }
  const arrivalReason=id==='healing'&&state.arrivalGroup?arrivalTransitLabel(state.arrivalGroup):callQuote?.reason||'';
  const peace=id==='peace'&&state.peaceDiscovery&&card.open&&!reason?peaceQuote(state,lastMiracleTarget):null;
  const land=id==='earthMemory'&&state.landMemoryChapter===1&&card.open&&!reason?landMemoryCastQuote(state):null;
  const landReason=id==='earthMemory'&&state.landMemoryCast?'Дождись последнего сезонного отклика':land&&!land.ids.length?'У сохранённых историй пока нет живых участников':'';
  const transitReason=id==='healing'&&state.arrivalGroup?arrivalReason:'';
  updateMiracleCard(card,state,id,transitReason||reason||advice?.reason||shaping?.reason||arrivalReason||peace?.reason||landReason,gift,arrival);
  const landPreview=card.querySelector('[data-land-cast]');
  if(landPreview){
   landPreview.hidden=!land?.ids.length;
   if(!landPreview.hidden)landPreview.textContent=`Поддержка живых участников · ${land.ids.length} чел. · ещё три сезонных отклика.`;
  }
  if(id==='relicAwakening')updateDepthTargetPreview(card);
  const peacePreview=card.querySelector('[data-peace-quote]');
  if(peacePreview){
   const ids=peace?.ids||[];
   peacePreview.hidden=!ids.length;
   el.dataset.peaceIds=JSON.stringify(ids);
   const text=ids.length?`Радиус ${PEACE_RADIUS} клеток · ${ids.length} из ${PEACE_LIMIT} чел. · +${PEACE_MOOD} настроения. ${ids.map(id=>displayName(state,id)).join(', ')}.`:'';
   if(peacePreview.textContent!==text)peacePreview.textContent=text;
  }
 }
 $('season-countdown').textContent=`Месяц ${calendar.number} / 12 · день ${calendar.day}${ceremonyActive(state)?' · время церемонии':paused?' · пауза':''}`;
 $('pause').textContent=paused?'▶':'Ⅱ';$('pause').setAttribute('aria-label',paused?'Продолжить время':'Приостановить время');$('pause').classList.toggle('active',paused);$('next-season').disabled=seasonJumping||!!seasonJumpReason(state);$('next-season').title=seasonJumpReason(state)||(state.festival||state.miracleCelebration?'Закончить праздник и перейти к следующему сезону':'Перейти к следующему сезону');
 $('day-cycle').textContent=clockLabels.cycle;
 $('day-cycle').setAttribute('aria-label',clockLabels.accessibleCycle+' '+(isWorkday(state.simTime)?tr('Дождаться ужина.','Wait until dinner.'):tr('Дождаться утра.','Wait until morning.')));$('day-cycle').disabled=state.lost&&!state.funeral||!!state.event||ceremonyActive(state);
 $('street-life').textContent=cityFuneral(state)?'Все жители провожают умерших · работы и доставки приостановлены':`Строят ${stats.builders} · доставляют на стройки ${stats.carriers??0} · с рынка ${marketPorters} · между складами ${quarterPorters} · на работе ${stats.working} · с грузом ${stats.carrying} · дома ${stats.atHome}`;
 setHTML($('delivery-log'),state.lastDelivery?`${resident(state.lastDelivery.citizen)} ${state.lastDelivery.source==='market'?'доставил покупку':'доставил'}: ${esc(resourceText(state.lastDelivery.cargo))}`:'Ресурсы поступают, когда груз доходит до склада');
 $('city').parentElement.classList.toggle('is-night',clock.night>.45);updateRationScene();updateDetail();renderManagement();renderSupply();refreshCityOverview();refreshLifeAnalytics();renderFestival();for(const el of document.querySelectorAll('[data-cost]'))setHTML(el,costs(BUILDINGS[el.dataset.cost]));$('open-construction').textContent=`Стройки · ${orderedSites(state).length}`;$('open-trade').textContent=state.trade.caravan?`● Торговля · ${state.trade.silver}`:`Торговля · ${state.trade.silver}`;$('open-trade').classList.toggle('caravan-here',state.trade.caravan?.phase==='trading');$('open-trade').title=marketStatus(state);
}
function openDialog(kind,html){
 if(switchingCity){citySwitchRevision++;cityWriteController?.abort(Error('Загрузка отменена. Текущий город остался открытым.'));}
 savesUI?.destroy();savesUI=null;encyclopediaUI?.destroy();encyclopediaUI=null;encyclopediaRequest++;
 modalKind=kind;dialog.dataset.kind=kind;
 $('dialog-content').innerHTML=`<div class="dialog-inner">${html}</div>`;
 const endingTitle=kind.endsWith('-ending')?dialog.querySelector('h2'):null;
 if(endingTitle){
  endingTitle.id='ending-title';endingTitle.tabIndex=-1;
  dialog.setAttribute('aria-labelledby',endingTitle.id);
 }else dialog.removeAttribute('aria-labelledby');
 if(!dialog.open)dialog.showModal();
 endingTitle?.focus({preventScroll:true});
 dialog.scrollTop=0;$('dialog-content').scrollTop=0;resetFrameClock();
}
function closeDialog(){if(switchingCity){citySwitchRevision++;cityWriteController?.abort(Error('Загрузка отменена. Текущий город остался открытым.'));}savesUI?.destroy();savesUI=null;encyclopediaUI?.destroy();encyclopediaUI=null;encyclopediaRequest++;dialog.close();modalKind=null;delete dialog.dataset.kind;delete dialog.dataset.replace;resetFrameClock();}
function intro(){
 const barley=state.cropCalendar===AUTUMN_CROPS
  ?'Ячмень сеют осенью, зимой он растёт при поливе, весной его жнут. Уже посеянные по прежним правилам поля завершат свой цикл.'
  :'Ячмень сеют весной, летом поливают, осенью жнут.';
 const wood=isStrictSumer(state)&&!state.world.deposits.some(deposit=>deposit.kind==='forest')?'Дерево привозят купцы.':'Дерево добывай в лесах.';
 const stone=isStrictSumer(state)&&!state.world.deposits.some(deposit=>deposit.kind==='stone')?'Камень привозят купцы.':'Камень добывай в карьерах.';
 openDialog('help',language==='en'?`<button type="button" class="management-close" id="close-guide" aria-label="Close guide">×</button><img class="intro-art" src="${CITY_ART.day}" alt="Illustration of a Sumerian city"><span class="eyebrow">NEW BABYLON · LIVING CITY</span><h2>Every city has a life of its own</h2>
 <p>${gameMode(state)==='awakening'?'Give a sign at the spring or help a household fetch water. Once people recognize you, inspire a builder. Two finished projects unlock skill level II and five unlock level III.':'Use faith for miracles and assign residents to build with materials delivered from storage. Blue gifts unlock through milestones such as completing a monument or delivering a relic.'}</p>
 <details class="guide-section"><summary>Residents, jobs and families</summary><p>Workers carry materials to storage. Healers need training at the temple and treat residents with food and reeds. A matching calling gives a 20% work bonus. Children start work at 16. Families eat from household supplies at 20:00. Health, hunger and mood affect work. Families need food and a free bed to have children. Residents age two years per city year. Funerals temporarily interrupt work.</p></details>
 <details class="guide-section"><summary>Water, supplies and crafts</summary><p>Families fetch water from shore. Build a water intake and inspire water carriers to supply the district. Brick yards turn 4 clay, 1 reed and 2 water into 4 mudbricks. Kilns fire 4 mudbricks using 3 reeds. Potters need clay, water and fuel. Brewers need food, water and pottery. Sheep provide wool for weaving and trade.</p></details>
 <details class="guide-section"><summary>First buildings and the calendar</summary><p>Place a field or yard. Workers deliver materials before construction begins. Fishing, orchards and hunting provide food year-round. Build storage as the city grows, a bridge to reach the far bank and a market for caravans. Use roads to improve access. A year has 12 months and four seasons. At 1×, a year takes 20 minutes of uninterrupted play. Aim to complete the ziggurat and maintain a population of at least 30 in year ten or later.</p></details>
 <div class="dialog-actions"><button class="primary" id="start-game">${loaded||state.tick?'Return to the city':'Let there be a city'}</button></div><p class="keyboard-note">1–9: build · Space: pause · Escape: cancel<br>Drag to pan · Scroll to zoom · ◫: full valley</p>`:`<button type="button" class="management-close" id="close-guide" aria-label="Закрыть справку">×</button><img class="intro-art" src="${CITY_ART.day}" alt="Художественный образ шумерского города"><span class="eyebrow">НОВЫЙ ВАВИЛОН · ЖИВОЙ ГОРОД</span><span class="dialog-emblem">✺</span><h2>У каждого города есть жизнь.</h2><p class="mode-intro">${gameMode(state)==='awakening'?'Пробуждение: подай первый знак у источника или выбери доставку воды соседям. Дождись поступка жителя. Первой веры хватит, чтобы вдохновить его строителем. Два завершённых проекта откроют мастерство II уровня, пять — III.':gameMode(state)==='mature'?'Взрослый бог: все здания и обычные способности открыты. Синие дары требуют завершённого монумента или доставленной реликвии. Для чудес нужна вера, для строительства — материалы и работа людей.':'Прежняя история: правила и запасы этого города сохранены.'}</p><details class="guide-section"><summary>Жители, работа и семья</summary><p>Теперь жители действительно работают: выходят из дома, собирают материалы и несут их на склад. Дом лекаря принимает заболевших за еду и тростник. Лекарей нужно отдельно вдохновить и обучить в храме; каждый год с практикой они повышают мастерство, до 5 уровня. Призвание ускоряет свою работу на 20%; дети легче вдохновляются, но трудятся только с 16 лет. Ночью они возвращаются домой и с 20:00 ужинают из домашнего запаса. Голод, здоровье, настроение и вера индивидуальны: самочувствие меняет темп труда, вера жителей усиливает храмовые подношения и даёт ежедневные молитвы. Семьи растят детей: они начинают работать с 16 лет, стареют и оставляют следующее поколение. Один год города равен двум годам возраста. Семье нужны свободная кровать и еда. В отдельном доме у сытых и здоровых семей дети рождаются чаще. Проверить запас для рождения можно во вкладке «Семья». При смерти от старости близкие проводят небольшой обряд; календарь и хозяйство ждут завершения церемонии. При длительном голоде жители умирают: город прерывает работу и провожает умерших к границе долины.</p></details><details class="guide-section"><summary>Вода, запасы и ремёсла</summary><p>Вода хранится в домах: семьи приносят её с берега. Построй береговой водозабор и вдохнови водоносов, чтобы они снабжали квартал. Кирпичный двор получает 4 глины, 1 тростник и 2 воды, формует 4 сырца и сушит на воздухе. Сырец нужен для крупных улучшений и зиккурата; Печь превращает 4 сырца и 3 тростника-топлива в 4 обожжённых кирпича: обжиг 20 с, остывание 8 с. Обожжённый кирпич нужен для III уровня крупных зданий и зиккурата.</p><p>Гончары доставляют глину, воду и топливо, формуют сосуды, сушат и обжигают их. Пивоварне нужны еда, вода и керамическая тара. За престиж можно подготовить общинный праздник: жители сами принесут угощение и соберутся вечером. Обзор города помогает найти проблемы кварталов; фоторежим сохраняет кадр без хода времени.</p><p>Шерстяные ткани производили в Шумере в III тысячелетии до н. э. В игре прядение объединено с ткачеством: овчарня → шерсть → мастерская → ткань для торговли.</p></details><details class="guide-section"><summary>Первые постройки и календарь</summary><div class="instructions"><b>01.</b> Заложи двор или поле: строители принесут материалы и возведут здание.<br><b>02.</b> ${barley} В карточке здания закрепи до двух работников; в карточке жителя можно вернуть «Авто». Вне полевых работ закреплённые земледельцы остаются на своих местах. Рыбалка, сады и охота дают еду круглый год.<br><b>03.</b> ${isStrictSumer(state)?'На старте запасы лежат в жилых дворах. Для расширения хранения построй амбар.':'Храм и амбары хранят все материалы.'}<br><b>04.</b> Улучшения до III уровня тоже требуют доставки и работы. Ночью строители отдыхают.<br><b>05.</b> Поставь мост на воду и осваивай другой берег.<br><b>06.</b> Развивай дороги; вдохновляй жителей. Глину и тростник добывай на отмеченных местах. ${wood} ${stone} Рыбалка и охота дают общую еду. Построй рынок: караваны придут к нему по дорогам и разгрузят товары. Купленные материалы жители отнесут на склад.</div><p>Цель — зиккурат, 30 жителей и десятый год. Год — 12 месяцев и 4 сезона. Каждый месяц длится одни игровые сутки. На 1× от утра до следующего утра проходит 1 минута 40 секунд. За 12 таких суток проходит год — 20 минут без пауз. Кнопка «Следующий сезон» перематывает календарь за одни прожитые сутки и сохраняет час. У ячменя конечный годовой урожай; другие производственные числа указаны за рейс работника.</p></details><div class="dialog-actions"><button class="primary" id="start-game">${loaded||state.tick?'Вернуться в город':'Да будет город'}</button></div><p class="keyboard-note">1–9 — постройки · пробел — пауза · Escape — отмена<br>Перетаскивание — карта · колесо — масштаб · ◫ — вся долина</p>`);
 $('close-guide').onclick=closeDialog;
 const introTitle=$('dialog-content').querySelector('h2');introTitle.tabIndex=-1;introTitle.focus({preventScroll:true});dialog.scrollTop=0;
 $('start-game').onclick=()=>{closeDialog();paused=false;save();update();checkDialogs();};
}
function showHearthEnding(){
 const ending=state.hearthEnding,story=ending||hearthEndingOffer(state);
 if(!story){toast('Условия финала изменились. Проверь семейный двор.');return;}
 openDialog('hearth-ending',`<span class="eyebrow">СЕМЕЙНАЯ ИСТОРИЯ</span><h2>Бог очагов</h2><p>${resident(story.listenerId)} сохранил рассказ о первой помощи, услышанный за ужином от жителя ${resident(story.tellerId)}. После смерти рассказчика память осталась в семье.</p><p>В день этой истории во дворе ${esc(story.home)} хватало еды на ужин и воды на день. Город продолжает жить.</p><div class="dialog-actions">${ending?'<button class="primary" id="hearth-back">Вернуться в город</button>':'<button class="primary" id="hearth-continue">Записать финал и продолжить</button><button id="hearth-back">Вернуться в город</button>'}</div>`);
 $('hearth-back').onclick=closeDialog;
 if($('hearth-continue'))$('hearth-continue').onclick=()=>{
  const result=recordHearthEnding(state);
  if(mutate(result,'Финал «Бог очагов» записан в летопись')){closeDialog();paused=false;update();}
 };
}
function showWaterEnding(){
 const ending=state.waterEnding,story=ending||waterEndingOffer(state);
 if(!story){toast('Условия финала изменились. Проверь водозабор и дворы.');return;}
 openDialog('water-ending',`<span class="eyebrow">ИСТОРИЯ ДВУХ БЕРЕГОВ</span><h2>Бог общей воды</h2><p>Во время разлива двор ${esc(story.shelter.host)} укрыл соседей из двора ${esc(story.shelter.origin)}. После спада воды общий водозабор ${esc(story.station)} остаётся в строю.</p><ul>${story.deliveries.map(row=>`<li>Двор ${esc(row.home)} · ${foodAmount(row.amount)} воды · доставил ${resident(row.courierId)}</li>`).join('')}</ul><div class="dialog-actions">${ending?'<button class="primary" id="water-ending-back">Вернуться в город</button>':'<button class="primary" id="water-ending-continue">Записать финал и продолжить</button><button id="water-ending-back">Вернуться в город</button>'}</div>`);
 $('water-ending-back').onclick=closeDialog;
 if($('water-ending-continue'))$('water-ending-continue').onclick=()=>{
  const result=recordWaterEnding(state);
  if(mutate(result,'Финал «Бог общей воды» записан в летопись')){closeDialog();paused=false;update();}
 };
}
function showCraftEnding(){
 const ending=state.craftEnding,story=ending||craftEndingOffer(state);
 if(!story){toast('Условия финала изменились. Проверь ученика и договор.');return;}
 const contract=state.tradeContracts.find(q=>q.visit===story.visit);
 openDialog('craft-ending',`<span class="eyebrow">ИСТОРИЯ МАСТЕРСТВА</span><h2>Бог мастерства</h2><p>${resident(story.pupilId)} освоил III уровень на стройке ${esc(story.site.join(', '))} вместе с наставником ${resident(story.mentorId)}. На момент финала ученик работал строителем.</p><p>Купцы приняли ткань, а город получил ${contract.wood} дерева. Договор №${story.visit} · ${esc(contract.partner)}.</p><div class="dialog-actions">${ending?'<button class="primary" id="craft-ending-back">Вернуться в город</button>':'<button class="primary" id="craft-ending-continue">Записать финал и продолжить</button><button id="craft-ending-back">Вернуться в город</button>'}</div>`);
 $('craft-ending-back').onclick=closeDialog;
 if($('craft-ending-continue'))$('craft-ending-continue').onclick=()=>{
  const result=recordCraftEnding(state);
  if(mutate(result,'Финал «Бог мастерства» записан в летопись')){closeDialog();paused=false;update();}
 };
}
function showCityEnding(){
 const ending=state.cityEnding,story=ending||cityEndingOffer(state);
 if(!story){toast('Условия финала изменились. Проверь храм и обеты.');return;}
 openDialog('city-ending',`<span class="eyebrow">ИСТОРИЯ ГОРОДА</span><h2>Бог города</h2><p>Дворы знают имя «${esc(story.name)}». В храме ${esc(story.temple)} служил хранитель ${resident(story.keeperId)}. Здесь записали посвящение №${story.offeringId}.</p><ul>${story.vows.map(row=>`<li>Обет №${row.id} · двор ${esc(row.home)} получил обещанный запас</li>`).join('')}</ul><p>Город может продолжить свою историю.</p><div class="dialog-actions">${ending?'<button class="primary" id="city-ending-back">Вернуться в город</button>':'<button class="primary" id="city-ending-continue">Записать финал и продолжить</button><button id="city-ending-back">Вернуться в город</button>'}</div>`);
 $('city-ending-back').onclick=closeDialog;
 if($('city-ending-continue'))$('city-ending-continue').onclick=()=>{
  const result=recordCityEnding(state);
  if(mutate(result,'Финал «Бог города» записан в летопись')){closeDialog();paused=false;update();}
 };
}
function showForeignEnding(){
 const ending=state.foreignName?.endingAt!=null,story=ending?state.foreignName:foreignEndingOffer(state);
 if(!story){toast('Весть из-за реки ещё не получена.');return;}
 const guest=state.externalVisits.pilgrim;
 openDialog('foreign-ending',`<span class="eyebrow">ВЕСТЬ ИЗ-ЗА РЕКИ</span><h2>Имя за рекой</h2><p>${esc(guest.name)} оставил в храме ${esc(guest.destination)} посвящение №${story.offeringId}. Купцы увезли рассказ в визит №${story.sentVisit}.</p><p>В следующий приезд, №${story.reportedVisit}, ${esc(guest.partner)} сообщили, что паломник хранит имя «${esc(story.name)}» в своём городе.</p><div class="dialog-actions">${ending?'<button class="primary" id="foreign-ending-back">Вернуться в город</button>':'<button class="primary" id="foreign-ending-continue">Записать финал и продолжить</button><button id="foreign-ending-back">Вернуться в город</button>'}</div>`);
 $('foreign-ending-back').onclick=closeDialog;
 if($('foreign-ending-continue'))$('foreign-ending-continue').onclick=()=>{
  const result=recordForeignEnding(state);
  if(mutate(result,'Финал «Имя за рекой» записан в летопись')){closeDialog();paused=false;update();}
 };
}
function showNamelessEnding(){
 const reason=namelessEndingReason(state);
 if(reason){toast(reason);return;}
 openDialog('nameless-ending',`<span class="eyebrow">ФИНАЛ ИСТОРИИ</span><h2>Город жил дальше без этого имени</h2><p>Последователей больше нет, и среди живых никто не хранит свидетельство об имени «${esc(state.name)}». Дворы, ремесло и семьи продолжают свою жизнь.</p><p>После завершения можно наблюдать за этим городом или начать новую историю. Этот город останется в сохранениях.</p><div class="dialog-actions"><button class="primary" id="nameless-observe">Завершить и наблюдать</button><button id="nameless-new">Завершить и начать новую историю</button><button id="nameless-back">Вернуться к знаку</button></div>`);
 $('nameless-back').onclick=closeDialog;
 const finish=()=>{const result=recordNamelessEnding(state);if(!mutate(result,'Финал записан в летопись'))return false;closeDialog();return true;};
 $('nameless-observe').onclick=()=>{if(finish()){paused=false;update();}};
 $('nameless-new').onclick=()=>{if(finish())askReset();};
}
function checkDialogs(){
 if(relicControlActive(state))return;
 if(dialog.open||cityFuneral(state)&&!state.event)return;
 if(state.lost||state.godhood?.namelessEndingAt===undefined&&state.won&&!state.continued){
  openDialog('end',`<span class="eyebrow">${state.lost?'ИСТОРИЯ ОСТАЛАСЬ В ГЛИНЕ':'ТВОЯ ПЕРВАЯ ЛЕГЕНДА'}</span><span class="dialog-emblem">${state.lost?'☾':'▲'}</span><h2>${state.lost?'В долине погасли огни.':'Город коснулся неба.'}</h2><p>${state.lost?'Люди покинули город. У новой истории может быть другое начало.':`Долина знает тебя как «${esc(state.name)}». Через руки твоих жителей прошло ${state.deliveries} доставок.`}</p><p id="ending-chronicle" hidden style="white-space:pre-line"></p><div class="dialog-stats"><div><strong>${state.year}</strong><small>ГОД ИСТОРИИ</small></div><div><strong>${state.population}</strong><small>ЖИТЕЛЕЙ</small></div><div><strong>${state.miracleCount}</strong><small>ЧУДЕС</small></div></div><div class="dialog-actions">${state.lost?'':'<button class="primary" id="continue-game">Продолжить историю</button>'}<button class="secondary" id="end-new">Новая долина</button></div>`);
  const chronicle=$('ending-chronicle');
  if(chronicle){
   if(hasEpilogueKey()){chronicle.hidden=false;chronicle.textContent='Писец готовит эпилог…';}
   requestEpilogue(state,{language}).then(story=>{if(!chronicle.isConnected)return;if(story){chronicle.textContent=story;chronicle.hidden=false;}else if(!chronicle.hidden)chronicle.textContent='DeepSeek не вернул эпилог.';}).catch(()=>{if(chronicle.isConnected&&!chronicle.hidden)chronicle.textContent='Эпилог DeepSeek недоступен. Проверь ключ и баланс в своём аккаунте.';});
  }
  if($('continue-game'))$('continue-game').onclick=()=>{state.continued=true;closeDialog();save();update();checkDialogs();};$('end-new').onclick=askReset;return;
 }
 if(state.event&&state.godhood?.namelessEndingAt===undefined)showBlockingEvent(state.event);
}
function eventDecisionHTML(ev,timed){
 const prefix=timed?'event-offer':'event';
 const definition=cityEventDefinition(ev.id),reason=eventReason(state),festival=ev.id==='festival';
 const threat=cityThreatQuote(state);
 const threatDetails=threat?`<p class="warning-note" data-water-threat-details>${esc([threat.text,threat.reason].filter(Boolean).join(' '))}</p>`:'';
 const reconciliation=threat?.people&&fearTension(state)>0?'<p data-water-reconciliation>Поддержка общины снижает напряжение на 1 и даёт бригаде +4 личной веры.</p>':'';
 const threatButton=threat?`<button class="secondary" id="${prefix}-threat" ${threat.reason?'disabled':''}>Принудить бригаду</button>`:'';
 const arrivals=ev.id==='refugees'?refugeeArrivalCount(state):null;
 const description=festival?'Жители доставят угощение к храму и соберутся после вечернего ужина.':
   arrivals===null?ev.text:arrivals?`Можно принять жителей: ${arrivals}. Приём стоит 20 еды.`:'Сейчас нет свободных мест для новых жителей.';
 const eventCost=festival?`<div class="event-costs" role="group" aria-label="Цена праздника">${[['prestige','престижа'],['food','еды'],['beer','пива']].map(([kind,name])=>`<span>${resourceIcon(kind)}<span><b>${FESTIVAL_COST[kind]}</b> ${name}</span></span>`).join('')}</div>`:'';
 const heading=timed?'h3':'h2';
 const art=timed?'':(festival?`<img class="intro-art festival-art" src="${CITY_ART.evening}" alt="Иллюстрация праздника общины">`:'')+`<span class="eyebrow">ГОД ${state.year} · РЕШЕНИЕ ПОКРОВИТЕЛЯ</span><span class="dialog-emblem">${ev.id==='caravan'?'⛵':ev.id==='refugees'?'⌂':'✺'}</span>`;
 return `${art}<${heading} id="${prefix}-title">${esc(ev.title)}</${heading}><p>${esc(description)}</p>${eventCost}${threatDetails}${reconciliation}${reason?`<p class="warning-note">${esc(reason)}</p>`:''}<div class="dialog-actions"><button type="button" class="primary" id="${prefix}-accept" ${reason?'disabled':''}>${esc(definition?.acceptLabel||'Принять решение')}</button><button type="button" class="secondary" id="${prefix}-skip">${esc(definition?.skipLabel||'Отказаться')}</button>${threatButton}</div>`;
}
function bindEventDecisions(ev,timed){
 const prefix=timed?'event-offer':'event';
 for(const choice of ['accept','skip','threat']){
  const button=$(`${prefix}-${choice}`);
  if(!button)continue;
  button.onclick=()=>{
   // A click from an already expired or replaced offer must stay with that offer.
   if(getCityEvent(state)!==ev||eventAutoPause(state)===timed)return;
   const result=resolveEvent(state,choice,ev);
   if(!result.ok){toast(result.reason);update();return;}
   if(!timed)closeDialog();
   if(choice==='accept'&&ev.id==='festival')showFestival();
   save();update();checkDialogs();
  };
 }
}
function changeEventAutoPause(enabled){
 setEventAutoPause(state,enabled);
 try{localStorage.setItem(eventPauseDefaultKey,String(enabled));}catch{}
 if(modalKind==='event'&&!enabled)closeDialog();
 save();update();checkDialogs();
}
function showBlockingEvent(ev){
 openDialog('event',eventDecisionHTML(ev,false)+'<label class="event-pause-setting"><input id="event-modal-auto-pause" type="checkbox" checked><span>Останавливать игру при событиях</span></label>');
 $('event-modal-auto-pause').onchange=e=>changeEventAutoPause(e.currentTarget.checked);
 bindEventDecisions(ev,false);
}
function refreshEventOffer(){
 const card=$('event-offer'),ev=getCityEvent(state);
 const timed=ev&&!eventAutoPause(state)&&!state.lost&&!relicControlActive(state)&&state.godhood?.namelessEndingAt===undefined;
 if(!timed){if(!card.hidden)card.hidden=true;displayedOffer=null;return;}
 const different=displayedOffer!==ev,content=$('event-offer-content'),html=eventDecisionHTML(ev,true);
 if(different)content.replaceChildren();
 if(setHTML(content,html))bindEventDecisions(ev,true);
 displayedOffer=ev;
 const minutes=Math.ceil(eventSecondsLeft(state)*24*60/DAY_SECONDS);
 const remaining=`Осталось ${Math.floor(minutes/60)} ч ${minutes%60} мин игрового времени`;
 const timer=$('event-offer-time');if(timer.textContent!==remaining)timer.textContent=remaining;
 if(card.hidden)card.hidden=false;
}

function canalSpecializationHTML(){
 const risks=canalSiltingForecast(state);
 if(!risks.length)return '<p data-canal-specialization>На действующих каналах ближайшее заиление не уменьшит пропускную способность.</p>';
 return `<section data-canal-specialization><h4>Где расчистить русло заранее</h4><p>Если канал останется в работе, при следующем сезонном заилении он может пропустить меньше воды.</p><ul>${risks.slice(0,3).map(r=>`<li>Канал ${r.x}, ${r.y} · доли воды ${r.current} → ${r.next}${r.queued?' · расчистка заказана':''} <button type="button" data-canal-specialization-target="${r.x},${r.y}">Открыть канал</button></li>`).join('')}</ul>${risks.length>3?`<p>Другие участки под риском · ${risks.length-3}</p>`:''}</section>`;
}
function healingSpecializationHTML(){
 const patients=state.citizens.filter(c=>c.health<60).sort((a,b)=>a.health-b.health||a.id-b.id);
 if(!patients.length)return '<p data-name-specialization="healing">Сейчас у всех жителей здоровье не ниже 60.</p>';
 return `<section data-name-specialization="healing"><h4>Кому сейчас нужна помощь</h4><ul>${patients.slice(0,3).map(c=>`<li>${resident(c)} · здоровье ${foodAmount(c.health)}${c.phase==='treatment'?' · на лечении':c.clinic?' · направляется к лекарю':''}</li>`).join('')}</ul>${patients.length>3?`<p>Другие жители со здоровьем ниже 60 · ${patients.length-3}</p>`:''}</section>`;
}
function harvestSpecializationHTML(){
 const forecast=foodForecast(state,{includeCrops:false});
 const food=forecast.balance < -1e-7?`До жатвы не хватает около ${Math.ceil(-forecast.balance)} еды.`:`Расчётный остаток к жатве ${foodAmount(forecast.balance)} ед. при доставке во дворы.`;
 const missing=Math.max(0,forecast.target-state.resources.food);
 const seeds=missing>1e-7?`Для следующего посева не хватает ${Math.ceil(missing*10)/10} еды на семена.`
  :forecast.target<=1e-7?'Дополнительный семенной резерв пока не нужен.'
  :forecast.protected?`На складе защищено ${foodAmount(forecast.reserve)} семян.`:'Запас для посева есть, но его можно съесть или продать.';
 return `<section data-name-specialization="harvest"><h4>Запас до жатвы</h4><p>${food} ${seeds}</p><button type="button">Открыть снабжение и прогноз</button></section>`;
}
function vowSpecializationHTML(){
 const active=state.supplyVows?.active;
 const text=active?`Обет №${active.id} · осталось ${Math.max(0,(active.deadline-state.simTime)/60).toFixed(1)} игр. дня. Ждут подтверждения доставки дворы ${active.targets.filter(t=>!t.delivery).map(t=>esc(t.home)).join(' · ')}.`:'Сейчас нет действующего обета снабжения.';
 return `<section data-name-specialization="vow"><h4>Обещания перед дворами</h4><p>${text}</p><button type="button">Открыть обеты снабжения</button></section>`;
}
function hospitalitySpecializationHTML(){
 const group=state.arrivalGroup,offer=group?null:arrivalOffer(state,networkFor(state)),home=group?.home||offer?.home;
 const text=group?`${arrivalTransitLabel(group)} · двор ${esc(home)}.`
  :offer?`Двор ${esc(home)} может принять ${offer.beds} чел. с учётом пути, еды и воды.`
  :'Сейчас нет двора, где одновременно хватает мест, воды, доступной еды и есть сухой путь с края долины.';
 return `<section data-name-specialization="hospitality"><h4>Место для новых семей</h4><p>${text}</p>${home?`<button type="button" data-welcome-home="${esc(home)}">Открыть двор</button>`:''}</section>`;
}
function craftSpecializationHTML(){
 const crews=new Map();
 for(const c of state.citizens){
  if(!c.site||c.siteDuty!=='builder'||c.phase!=='constructing')continue;
  if(!crews.has(c.site))crews.set(c.site,[]);
  crews.get(c.site).push(c);
 }
 const pairs=[...crews].map(([site,people])=>({site,pair:builderTeachingPair(state,people)})).filter(({pair})=>pair);
 const candidates=builderTeachingCandidates(state,networkFor(state));
 const suggestions=candidates.length?`<h4>Кого можно свести на стройке</h4><p>У этих строителей разный уровень и есть сухая связь между дворами. Для обучения им нужна общая стройка.</p><ul>${candidates.slice(0,3).map(({mentor,pupil})=>`<li>${resident(mentor)} · ур. ${builderLevel(mentor)} → ${resident(pupil)} · ур. ${builderLevel(pupil)}</li>`).join('')}</ul>${candidates.length>3?`<p>Другие ученики · ${candidates.length-3}</p>`:''}`:'<p>Среди строителей без стройки сейчас нет подходящей пары с сухим путём между дворами.</p>';
 return `<section data-name-specialization="craft"><h4>Где передают мастерство</h4>${pairs.length?`<ul>${pairs.slice(0,3).map(({site,pair})=>`<li>Стройка ${esc(site)} · ${resident(pair.mentor)} обучает ${resident(pair.pupil)}</li>`).join('')}</ul>`:'<p>Сейчас подходящие наставник и ученик не трудятся вместе. Им нужна общая стройка и разный уровень мастерства.</p>'}${pairs.length>3?`<p>Другие пары на стройках · ${pairs.length-3}</p>`:''}<div data-craft-candidates>${suggestions}</div></section>`;
}
function pantheon(){
 const specialNames=state.divinity.names.filter(n=>!Object.values(DIVINE_NAMES).flat().includes(n)&&!Object.values(RESULT_NAMES).includes(n));
 const evidence=waterNameEvidence(state);
 const localName=evidence?`<section class="food-forecast" data-water-result-name><h3>Напоивший дворы</h3><p>Так жители назвали бога после подтверждённых доставок в два двора.</p><ul>${evidence.map(f=>`<li>Двор ${esc(f.home)} · водозабор ${esc(f.station)} · ${foodAmount(f.amount)} воды · принёс ${resident(f.courierId)}</li>`).join('')}</ul>${canalSpecializationHTML()}</section>`:'';
 const care=healingNameEvidence(state);
 const healingName=care?`<section class="food-forecast" data-healing-result-name><h3>Вернувший силы</h3><p>Так жители назвали бога после того, как вдохновлённый лекарь помог больным из двух дворов выйти из тяжёлого состояния.</p><ul>${care.map(f=>`<li>Двор ${esc(f.home)} · ${resident(f.healerId)} помог жителю ${resident(f.patientId)}</li>`).join('')}</ul>${healingSpecializationHTML()}</section>`:'';
 const grain=harvestNameEvidence(state);
 const harvestName=grain?`<section class="food-forecast" data-harvest-result-name><h3>Наполнивший закрома</h3><p>Два двора приняли зерно, которое вырастили вдохновлённые земледельцы.</p><ul>${grain.map(f=>`<li>Двор ${esc(f.home)} · поле ${esc(f.field)} · ${foodAmount(f.amount)} зерна · земледелец ${resident(f.farmerId)}</li>`).join('')}</ul>${harvestSpecializationHTML()}</section>`:'';
 const vows=vowNameEvidence(state);
 const vowName=vows?`<section class="food-forecast" data-vow-result-name><h3>Сдержавший слово</h3><p>Два разных двора получили обещанный запас к сроку.</p><ul>${vows.map(({vowId,target})=>`<li>Обет №${vowId} · двор ${esc(target.home)} · ${resident(target.delivery.recipient)} получил запас на два ужина.</li>`).join('')}</ul>${vowSpecializationHTML()}</section>`:'';
 const guests=hospitalityNameEvidence(state);
 const guestName=guests?`<section class="food-forecast" data-hospitality-result-name><h3>Давший кров</h3><p>Два хозяина приняли новые семьи в разных дворах.</p><ul>${guests.map(f=>`<li>Двор ${esc(f.home)} · хозяин ${resident(f.host)} · приняли ${f.members.map(id=>resident(id)).join(', ')}</li>`).join('')}</ul>${hospitalitySpecializationHTML()}</section>`:'';
 const craft=craftNameEvidence(state);
 const craftName=craft?`<section class="food-forecast" data-craft-result-name><h3>Передавший мастерство</h3><p>Двое учеников из разных дворов стали строителями III уровня после совместного труда.</p><ul>${craft.map(f=>`<li>Двор ${esc(f.home)} · стройка ${esc(f.site.join(', '))} · ${resident(f.mentorId)} обучил жителя ${resident(f.pupilId)}</li>`).join('')}</ul>${craftSpecializationHTML()}</section>`:'';
 openDialog('pantheon',`<button type="button" class="management-close" id="close-pantheon-top" aria-label="Закрыть имена бога">×</button><span class="eyebrow">ИМЕНА РОЖДАЮТСЯ ИЗ ДЕЯНИЙ</span><span class="dialog-emblem">✺</span><h2>${esc(state.name)}</h2><p>${usesResultNames(state)?'Основное имя меняется, когда два независимых двора подтверждают результат в одном направлении. Прошлые имена сохраняются в летописи.':'Чудеса и успешное вдохновение развивают имена. Близкие по силе домены могут дать смешанное имя.'} Чудо даёт +2 славы, успешное вдохновение +3, отказ −1 (не ниже нуля). Потери отражаются в скорбных именах.</p>${localName}${healingName}${harvestName}${vowName}${guestName}${craftName}<div class="domain-list">${Object.entries(DIVINE_NAMES).map(([domain,names])=>`<section><h3>${DOMAIN_NAMES[domain]} <small>${state.divinity.domains[domain]} деяний</small></h3>${names.map(name=>`<span class="divine-name ${state.divinity.names.includes(name)?'earned':''}">${state.divinity.names.includes(name)?'✓':'○'} ${name}</span>`).join('')}</section>`).join('')}</div>${specialNames.length?`<p>Особые имена: ${specialNames.map(esc).join(' · ')}</p>`:''}<div class="dialog-actions"><button class="primary" id="close-pantheon">Вернуться в город</button></div>`);$('close-pantheon').onclick=closeDialog;$('close-pantheon-top').onclick=closeDialog;
 for(const kind of ['harvest','vow']){
  const button=dialog.querySelector(`[data-name-specialization="${kind}"] button`);
  if(button)button.onclick=()=>showSupply();
 }
 const welcome=dialog.querySelector('[data-welcome-home]');
 if(welcome)welcome.onclick=()=>showSupplyHome(welcome.dataset.welcomeHome,'water');
 dialog.querySelectorAll('[data-canal-specialization-target]').forEach(button=>button.onclick=()=>{
  const [x,y]=button.dataset.canalSpecializationTarget.split(',').map(Number),canal=buildingAt(state,x,y);
  if(canal?.type!=='canal')return;
  closeDialog();
  if(selection)choose(selection);
  roadMode=false;renderer.setRoadMode(false);$('open-roads').setAttribute('aria-pressed','false');clearRoadRoute();
  inspected={x,y};renderer.focusOn(x,y);detail('canal',false,canal);
 });
}
function resetCityPresentation(){
 rainPresentation.reset(state);
 earthPresentation.reset(state);
 catchPresentation.reset(state);
 creatorPresentation.reset(state);
 windPresentation.reset(state);
 abundancePresentation.reset(state);
 sunlightPresentation.reset(state);
 revelationPresentation.reset(state);
 shapingPresentation.reset(state);
 arrivalPresentation.reset();
 blessingPresentation.reset(state);
 peacePresentation.reset();
 starPresentation.reset();
 depthPresentation.reset();landPresentation.reset();inannaPresentation.reset();
 waterProjectDraft=null;quickBuild=false;document.body.classList.remove('quick-build');lastMiracleTarget=null;desiredRoles.clear();storeMinimumDraft.clear();tradeQuantities.clear();Object.assign(transferDraft,{source:'',target:'',resource:'food',amount:10});householdTab='family';supplyFilter='all';routeTarget=2;clearRoadRoute();roadMode=false;renderer.setRoadMode(false);selection=null;inspected=null;inspectedPerson=null;inspectedDeposit=null;testMapUpgrade=false;document.body.classList.remove('test-map-upgrade');paused=true;setSpeed(1);closeDialog();$('tile-detail').hidden=true;document.body.classList.remove('is-building');for(const el of document.querySelectorAll('.building-card')){el.classList.remove('selected');el.setAttribute('aria-pressed','false');}placementRotation=0;updatePlacementControls();renderer.state=state;renderer.resetPresentation?.();renderer.effects=[];renderer.ambient=0;renderer.lightMode='auto';renderer.home();shownEvent=null;shownFeast=null;shownMiracle=null;lastBeerStatus=state.firstBeerFeast?.status;newsSignature='';ceremonySpeed(state,1);last=performance.now();
}
async function archiveCurrentCity(){
 if(!loaded)return;
 const current=state;
 await saveLibrary.create(encode(current),`Архив · год ${current.year} · ${SEASONS[current.season]}`,{kind:'archive'});
}
async function replaceCity(next,{fresh=false}={}){
 if(switchingCity)throw Error('Дождись завершения загрузки города.');
 citySimulation.cancel();switchingCity=true;paused=true;saveRevision++;const revision=++citySwitchRevision;
 try{
  await archiveCurrentCity();
  if(revision!==citySwitchRevision)throw Error('Загрузка отменена. Текущий город остался открытым.');
  const nextState=enableCareerRules(useOneDayCalendar(next));
  cityWriteController=new AbortController();
  const backend=await autosave.write(encode(nextState),legacyRaw,cityWriteController.signal);
  cityWriteController=null;state=nextState;loaded=true;legacyRaw=null;resetCityPresentation();markSaved(backend);startLargeCitySimulation();if(citySimulation.enabled)syncCitizens(state);update();
  if(fresh)intro();else{toast('Город загружен. Предыдущая история лежит в архиве. Нажми ▶, чтобы продолжить.');checkDialogs();}
 }finally{cityWriteController=null;switchingCity=false;}
}
async function newGame(mode){
 if(switchingCity)return;
 const buttons=[...document.querySelectorAll('[data-new-mode]')];for(const button of buttons)button.disabled=true;
 try{
  const playtestSeed=new URLSearchParams(location.search).get('playtest-seed');
  const fixedSeed=mode==='awakening'&&playtestSeed!==null&&/^\d{1,10}$/.test(playtestSeed)&&Number(playtestSeed)<=0xffffffff;
  let seed=fixedSeed?Number(playtestSeed):(globalThis.crypto?.getRandomValues(new Uint32Array(1))[0]??(Date.now()>>>0));
  if(!fixedSeed&&seed===state.world?.seed)seed=(seed+1)>>>0;
  const next=createNewCity({mode,seed,centeredStart:true});
  try{if(localStorage.getItem(eventPauseDefaultKey)==='false')setEventAutoPause(next,false);}catch{}
  await replaceCity(next,{fresh:true});
 }
 catch(error){toast(`Новая игра не начата: ${error.message}`);for(const button of buttons)button.disabled=false;}
}
function showSaves(){
 if(relicControlActive(state)){toast('Сначала заверши путь избранного');return;}
 paused=true;save();openDialog('saves','<div id="saves-root"></div>');
 savesUI=createSaveLibraryUI({language,root:$('saves-root'),library:saveLibrary,getState:()=>state,getAutosaveStatus:()=>autosaveStatus,encode,onClose:()=>{closeDialog();update();},onNew:askReset,onLoad:next=>replaceCity(next)});update();
}
function chooseNewMode(replace=false){paused=true;openDialog('mode',modeChooserHTML({replace,language}));dialog.dataset.replace=String(replace);document.querySelectorAll('[data-new-mode]').forEach(button=>button.onclick=()=>newGame(button.dataset.newMode));if($('cancel-mode'))$('cancel-mode').onclick=()=>{closeDialog();checkDialogs();};}
function askReset(){chooseNewMode(true);}
$('building-count').textContent=Object.keys(BUILDINGS).length;
$('open-supply').onclick=showSupply;
$('open-production-chains').onclick=()=>showCityOverview('chains');
renderer.onRoadGround=drawRoadPoint;
$('lay-roads').onclick=()=>{const enable=!renderer.roadDrawMode;clearRoadRoute();if(selection)choose(selection);roadMode=enable;renderer.setRoadMode(enable);renderer.roadDrawMode=enable;$('lay-roads').setAttribute('aria-pressed',String(enable));$('open-roads').setAttribute('aria-pressed','false');$('map-hint').textContent=enable?'Выбери начало дороги · затем конец · Escape — выйти':'Выбери здание или жителя';};
$('open-roads').onclick=()=>{const enable=!roadMode||renderer.roadDrawMode;clearRoadRoute();if(selection)choose(selection);roadMode=enable;renderer.setRoadMode(roadMode);$('open-roads').setAttribute('aria-pressed',String(roadMode));$('map-hint').textContent=roadMode?'Дороги: выбери участок · тонкие линии показывают возможные маршруты · Escape — выйти':'Выбери здание или жителя';};
renderer.onRoadSelect=road=>{if(dialog.open)return;if(routeFrom&&roadMode){routeTo=road.id;inspected=null;renderRoadRoute();}else roadDetail(road);};
$('open-trade').onclick=showTrade;
$('test-resources').textContent=tr('Тестирование','Testing');$('test-resources').onclick=()=>showCityOverview('testing');

function showRelicIntro(){const views=relicQuestViews(state);openDialog('relicIntro',`<button class="management-close" id="close-relic" aria-label="Вернуться в город">×</button><span class="eyebrow">ВОЛЯ БОГА</span><h2>Две реликвии долины</h2><p>Одна лежит на дне оазиса, другая — на суше. Их знаки видишь только ты. За 250 веры веди свободного взрослого мышью, найди предмет и отнеси в готовое святилище или зиккурат. Избранный умеет плыть в оазисе. До возвращения город живёт сам на 1×.</p><div class="relic-actions">${views.map(v=>`<button data-relic-locate="${v.id}">${v.title}${v.phase==='completed'?' · в храме':''}</button>`).join('')}</div><div class="relic-candidate-grid">${state.citizens.filter(c=>c.age>=16&&c.age<55).map(c=>`<details class="relic-candidate"><summary>${registerPortrait(c)}<span>${esc(displayName(state,c.id))}</span></summary>${relicStartHTML(state,c)}</details>`).join('')}</div>`);$('close-relic').onclick=closeDialog;document.querySelectorAll('[data-relic-locate]').forEach(b=>b.onclick=()=>{const v=views.find(v=>v.id===b.dataset.relicLocate);closeDialog();renderer.focusOn(v.searchPoint.x,v.searchPoint.y);});}
const relicButton=document.createElement('button');relicButton.id='open-relic';relicButton.textContent='Реликвии долины';$('open-festival').after(relicButton);relicButton.onclick=showRelicIntro;
$('open-life').onclick=()=>showLifeAnalytics();$('open-construction').onclick=()=>showManagement('construction');$('open-residents').onclick=()=>showCityOverview('citizens');$('open-city-tools').onclick=()=>showCityOverview('ledger');$('open-photo').onclick=()=>photo.enter();$('open-festival').onclick=showFestival;$('toggle-sound').onclick=async()=>{const enabled=await cityAudio.toggle();$('toggle-sound').textContent=enabled?'Звук включён':'Звук выключен';$('toggle-sound').setAttribute('aria-pressed',String(enabled));};
$('rotate-building').onclick=()=>rotatePlacement();
$('open-encyclopedia').onclick=showEncyclopedia;$('open-song-library').onclick=showEncyclopedia;
$('open-saves').onclick=showSaves;$('open-save-library').onclick=showSaves;$('reset').onclick=askReset;$('help').onclick=intro;$('pantheon').onclick=pantheon;
$('pause').onclick=()=>{if(state.lost&&!state.funeral)return;resetFrameClock();paused=!paused;save();update();};
for(const el of document.querySelectorAll('[data-speed]'))el.onclick=()=>setSpeed(Number(el.dataset.speed));setSpeed(speed);
async function jumpSeason(){
 if(seasonJumping)return;const reason=seasonJumpReason(state);if(reason){toast(reason);return;}
 citySimulation.cancel();const before=encode(state);seasonJumping=true;document.body.classList.add('season-jumping');seasonVeil.hidden=false;seasonVeil.textContent='Смена сезона';$('city').parentNode.setAttribute('aria-busy','true');
 try{
  if(modalKind==='festival')closeDialog();
  await new Promise(resolve=>requestAnimationFrame(resolve));seasonVeil.classList.add('visible');
  await new Promise(resolve=>setTimeout(resolve,180));
  const result=await runSeasonJump(state,{onProgress:p=>{seasonVeil.textContent=`Смена сезона · ${Math.round(p*100)}%`;}});
  renderer.resetPresentation?.();if(!result.ok)toast(result.reason);
 }catch(error){console.error('Season transition:',error);state=decode(before)||state;renderer.resetPresentation?.();toast('Переход остановлен. Город восстановлен до перемотки.');}
 finally{
  seasonVeil.classList.remove('visible');await new Promise(resolve=>setTimeout(resolve,260));seasonVeil.hidden=true;seasonJumping=false;document.body.classList.remove('season-jumping');$('city').parentNode.removeAttribute('aria-busy');resetFrameClock();save();update();checkDialogs();
 }
}
$('next-season').setAttribute('aria-label',tr('Следующий сезон','Next season'));$('next-season').onclick=jumpSeason;
$('day-cycle').onclick=()=>{const clock=lightingAt(state.simTime),target=isWorkday(state.simTime)?20.25:6,seconds=((target-clock.hour+24)%24)*DAY_SECONDS/24+.05;advanceTime(state,seconds);renderer.lightMode='auto';save();update();checkDialogs();};
$('zoom-in').onclick=()=>renderer.zoomBy?renderer.zoomBy(.2):renderer.zoom=Math.min(3,renderer.zoom+.2);$('zoom-out').onclick=()=>renderer.zoomBy?renderer.zoomBy(-.2):renderer.zoom=Math.max(.3,renderer.zoom-.2);$('home').onclick=()=>renderer.home();$('overview').onclick=()=>renderer.overview();
dialog.addEventListener('cancel',e=>{e.preventDefault();if(modalKind==='mode'&&dialog.dataset.replace==='true'){closeDialog();return;}if(modalKind?.endsWith('-ending')||['help','reset','pantheon','construction','residents','confirmation','water-project','household-initiative','trade','supply','citytools','festival','life','relicIntro','encyclopedia','saves','civic-order'].includes(modalKind)){closeDialog();checkDialogs();}});
document.addEventListener('keydown',e=>{if(seasonJumping){e.preventDefault();return;}if(relicControlActive(state)){if(e.code==='Space'&&!['INPUT','SELECT','BUTTON'].includes(e.target.tagName)){e.preventDefault();resetFrameClock();paused=!paused;save();update();}return;}if(photo.active||dialog.open||['INPUT','TEXTAREA','SELECT','SUMMARY'].includes(e.target.tagName))return;if(e.code==='KeyR'&&selection){e.preventDefault();rotatePlacement(e.shiftKey?-1:1);return;}if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();resetFrameClock();paused=!paused;save();update();}if(e.key==='Escape'){if(testMapUpgrade){testMapUpgrade=false;document.body.classList.remove('test-map-upgrade');toast('Тестовое улучшение закончено');return;}if(roadMode){leaveRoadEditor();$('tile-detail').hidden=true;}if(selection)choose(selection);else{inspected=null;$('tile-detail').hidden=true;}}if(/^[1-9]$/.test(e.key))choose(Object.keys(BUILDINGS)[Number(e.key)-1]);});
document.addEventListener('visibilitychange',()=>{resetFrameClock();if(document.hidden&&loaded)save();});
let shownEvent=null,shownFeast=null,shownMiracle=null,lastBeerStatus=state.firstBeerFeast?.status;
const ceremonyControls=document.createElement('div');ceremonyControls.className='ceremony-notice';ceremonyControls.hidden=true;
const ceremonyStatus=document.createElement('span');ceremonyStatus.className='ceremony-status';ceremonyStatus.setAttribute('role','status');
const ceremonyNotice=document.createElement('button');ceremonyNotice.type='button';ceremonyNotice.className='ceremony-focus';
const skipCatScene=document.createElement('button');skipCatScene.type='button';skipCatScene.textContent='Пропустить сцену';skipCatScene.hidden=true;
ceremonyControls.append(ceremonyStatus,ceremonyNotice,skipCatScene);$('city').parentNode.append(ceremonyControls);
ceremonyNotice.onclick=()=>{if(state.funeral?.gather){const current=funeralView(state),p=current?.biers?.find(b=>b.visible!==false&&b.carriers?.length)||current?.biers?.find(b=>b.visible!==false&&b.laid)||current?.coffin||state.funeral.gather;renderer.focusOn(p.x,p.y);}else if(state.miracleCelebration){const p=state.miracleCelebration.center;renderer.focusOn(p.x,p.y);}else if(state.festival)showFestival();};
skipCatScene.onclick=()=>{
 const scene=state.miracleCelebration;
 if(scene?.kind!=='cat'||!usesCatDiscovery(state))return;
 advanceMiracleCelebration(state,scene.duration-scene.elapsed);
 syncCeremonySpeed();ceremonyPresentation();save();update();
};
function ceremonyPresentation(){
 const miracleScene=state.miracleCelebration;if(miracleScene&&shownMiracle!==miracleScene){shownMiracle=miracleScene;if(!renderer.landGift&&(miracleScene.kind!=='cat'||!usesCatDiscovery(state)))renderer.focusOn(miracleScene.center.x,miracleScene.center.y);toast(miracleScene.kind==='cat'?(miracleScene.duration===8?'Кошка идёт к новому хранилищу.':'Неожиданный гость: жители встречают кошку!'):'Дыхание земли: жители собираются у чудесного сада!');}if(!miracleScene)shownMiracle=null;
 const currentEvent=getCityEvent(state);
 if(currentEvent!==shownEvent){shownEvent=currentEvent;if(shownEvent)renderer.addEffect(cityEventDefinition(shownEvent.id)?.effectId||'blessing');}
 const q=state.festival;if(q?.stage==='celebrating'&&q!==shownFeast){shownFeast=q;const view=festivalView(state),p=view?.court||view;if(p){renderer.addEffect('festival',{x:p.x,y:p.y});renderer.focusOn(p.x,p.y);}toast(q.occasion==='firstBeer'?'Первая партия пива выпущена! Начался пир у пивоварни.':'Ночь огней началась: жители пируют и танцуют.');}
 if(!q)shownFeast=null;
 if(lastBeerStatus!==state.firstBeerFeast?.status){lastBeerStatus=state.firstBeerFeast?.status;if(lastBeerStatus==='pending')toast('Первая партия пива выпущена! Жители готовят малый пир у пивоварни.');}
 const funeral=state.funeral;
 const text=funeral?funeralStageLabel(funeral):festivalBlessingFrame(festivalView(state))?'Ночь огней · Бог услышал их':ceremonyLabel(state);
 const status=funeral?`${text} · ${speed}× · ${paused?'На паузе':funeral.scope==='family'?'Семейное прощание':'Календарь остановлен до конца процессии'}`:'';
 ceremonyControls.hidden=!text;
 ceremonyControls.classList.toggle('funeral-notice',!!funeral);
 ceremonyStatus.hidden=!funeral;
 if(ceremonyStatus.textContent!==status)ceremonyStatus.textContent=status;
 skipCatScene.hidden=!!funeral||miracleScene?.kind!=='cat'||!usesCatDiscovery(state);
 const action=funeral?'К процессии':`${text} · ${speed}× · ${paused?'Ⅱ участники на паузе':'участники продолжают церемонию'}`;
 if(ceremonyNotice.textContent!==action)ceremonyNotice.textContent=action;
}
function frame(now){
 if(cinema.active){last=now;requestAnimationFrame(frame);return;}
 if(startLargeCitySimulation())syncCitizens(state);
 // Keep camera input responsive while a worker owns the next simulation interval.
 // The next full frame accounts for the complete elapsed time, exactly once.
 const pending=citySimulation.calculating;
 const canOrbit=renderer.drawOrbitFrame&&!document.hidden&&!paused&&!switchingCity&&!seasonJumping&&!photo.active&&!dialog.open&&!state.event&&!ceremonyActive(state);
 if(pending&&!canOrbit){citySimulation.whenReady(()=>requestAnimationFrame(frame));return;}
 if(canOrbit&&(pending||now-last<renderer.orbitUpdateInterval)){
  // Batch elapsed time into the next authoritative step while the player turns.
  const drawn=renderer.drawOrbitFrame(now,citySimulation.enabled?citySimulation.generation:undefined,pending);
  if(pending||drawn){
   // Refresh the HUD between city updates so the production panel and
   // population forecasts do not compete with the whole scene rebuild.
   if(renderer.fastOverview&&now-lastUI>350){update();lastUI=now;}
   refreshCouncil.paint(state);requestAnimationFrame(frame);return;
  }
 }
 const fullFrameStart=performance.now();
 if(shownSupplyRoute&&($('tile-detail').hidden||inspectedPerson!==null||!inspected||inspected.x!==shownSupplyRoute.route.home.x||inspected.y!==shownSupplyRoute.route.home.y))clearSupplyRoute();
 syncCeremonySpeed();
 const elapsedMs=Math.max(0,now-last),dt=Math.min(250,elapsedMs);last=now;
 const windowBlocks=dialog.open&&modalKind!=='festival'&&!ceremonyActive(state),presentationPaused=seasonJumping||document.hidden||photo.active||paused||windowBlocks||!!state.event&&state.godhood?.namelessEndingAt===undefined;
 if(presentationPaused||state.lost&&!state.funeral){citySimulation.cancel();frameClock.reset();}
 if(!presentationPaused&&(!state.lost||state.funeral)){
  const oldTick=state.tick,oldEvent=getCityEvent(state),inannaMeeting=state.miracleCelebration?.kind==='inanna';
  const checkpointDue=now-lastSave>3000,asyncSimulation=citySimulation.active;
  if(asyncSimulation)citySimulation.step(state,frameClock.next(elapsedMs/1000),relicControlActive(state)?1:speed,checkpointDue?()=>save(true):undefined);
  else advanceFrame(state,frameClock.next(elapsedMs/1000),relicControlActive(state)?1:speed);
  if(state.tick!==oldTick||inannaMeeting&&!state.miracleCelebration||oldEvent!==getCityEvent(state)||state.event||state.lost||state.won&&!state.continued){save(true);update();lastUI=now;checkDialogs();}
  if(checkpointDue){if(!asyncSimulation)save(true);lastSave=now;}
 }
 syncCeremonySpeed();ceremonyPresentation();
 const currentStory=miracleStories.find(scene=>scene.active);
 const openingAllowed=!presentationPaused&&!ceremonyActive(state);
 // A new discovery waits for the current scene, even if its usual priority is higher.
 const canShowOpening=scene=>openingAllowed&&(!currentStory||currentStory===scene);
 rainPresentation.tick(state,now,canShowOpening(rainPresentation));
 const storyVisible=!seasonJumping&&!document.hidden&&!photo.active&&!windowBlocks&&!rainPresentation.active;
 const creatorHasPriority=creatorPresentation.active&&!ceremonyActive(state);
 const catchHasPriority=catchPresentation.active&&!ceremonyActive(state);
 earthPresentation.tick(state,dt,{allowOpening:canShowOpening(earthPresentation)&&!catchHasPriority&&!creatorHasPriority,
  visible:storyVisible&&!catchHasPriority&&!creatorHasPriority});
 catchPresentation.tick(state,dt,{allowOpening:canShowOpening(catchPresentation)&&!earthPresentation.active&&!creatorHasPriority,
  visible:storyVisible&&!earthPresentation.active&&!creatorHasPriority&&!ceremonyActive(state)});
 creatorPresentation.tick(state,dt,{allowOpening:canShowOpening(creatorPresentation)&&!earthPresentation.active&&!catchPresentation.active,
  visible:storyVisible&&!earthPresentation.active&&!catchPresentation.active&&!ceremonyActive(state)});
 if(!seasonJumping&&now-lastUI>(canOrbit&&renderer.fastOverview?700:350)){update();lastUI=now;}
 renderer.selectedRoad=inspected?.roadMark&&!$('tile-detail').hidden?inspected.roadMark.id:null;
 renderer.inspected=inspected;renderer.focusCitizenId=inspectedPerson;cityAudio.tick(state,presentationPaused,cityAudioListener(renderer));
 renderer.draw(state,photo.active?null:selection,now,{paused:presentationPaused,interpolationEpoch:citySimulation.enabled&&!presentationPaused&&canOrbit?citySimulation.generation:undefined,rainReaction:rainPresentation.reaction,blessingApproach:presentationPaused?null:blessingPresentation.approach,speed:relicControlActive(state)?1:speed});if(renderer.ctx)drawRelic2D(renderer,state);
 refreshCouncil.paint(state);
 const windVisible=storyVisible&&!earthPresentation.active&&!catchPresentation.active&&!creatorPresentation.active&&!ceremonyActive(state);
 windPresentation.tick(state,dt,{allowOpening:canShowOpening(windPresentation)&&windVisible,visible:windVisible});
 const abundanceVisible=windVisible&&!windPresentation.active;
 abundancePresentation.tick(state,dt,{allowOpening:canShowOpening(abundancePresentation)&&abundanceVisible,visible:abundanceVisible});
 const sunlightVisible=abundanceVisible&&!abundancePresentation.active&&!relicControlActive(state);
 sunlightPresentation.tick(state,dt,{allowOpening:canShowOpening(sunlightPresentation)&&sunlightVisible,visible:sunlightVisible,glowVisible:!document.hidden&&!seasonJumping});
 const revelationVisible=sunlightVisible&&!sunlightPresentation.active;
 revelationPresentation.tick(state,dt,{allowOpening:canShowOpening(revelationPresentation)&&revelationVisible,visible:revelationVisible});
 const shapingVisible=revelationVisible&&!revelationPresentation.active;
 shapingPresentation.tick(state,dt,{allowOpening:canShowOpening(shapingPresentation)&&shapingVisible,visible:shapingVisible,pilesVisible:!document.hidden&&!seasonJumping});
 const arrivalVisible=shapingVisible&&!shapingPresentation.active;
 arrivalPresentation.tick(state,dt,{allowOpening:canShowOpening(arrivalPresentation)&&arrivalVisible,visible:arrivalVisible,markVisible:!document.hidden&&!seasonJumping});
 const blessingVisible=arrivalVisible&&!arrivalPresentation.active;
 blessingPresentation.tick(state,dt,{allowOpening:canShowOpening(blessingPresentation)&&blessingVisible,visible:blessingVisible});
 const peaceVisible=blessingVisible&&!blessingPresentation.active;
 peacePresentation.tick(state,dt,{allowOpening:canShowOpening(peacePresentation)&&peaceVisible,visible:peaceVisible,marksVisible:!document.hidden&&!seasonJumping});
 const starVisible=peaceVisible&&!peacePresentation.active;
 starPresentation.tick(state,dt,{allowOpening:canShowOpening(starPresentation)&&starVisible,visible:starVisible,marksVisible:!document.hidden&&!seasonJumping});
 const inannaVisible=starVisible&&!starPresentation.active&&!relicControlActive(state);
 const landVisible=inannaVisible&&!inannaPresentation.active;
 const depthVisible=landVisible&&!landPresentation.active;
 depthPresentation.tick(state,dt,{allowOpening:canShowOpening(depthPresentation)&&depthVisible,visible:depthVisible,rippleVisible:!document.hidden&&!seasonJumping});
 landPresentation.tick(state,dt,{allowOpening:canShowOpening(landPresentation)&&!depthPresentation.active,visible:landVisible&&!depthPresentation.active});
 inannaPresentation.tick(state,dt,{allowOpening:canShowOpening(inannaPresentation)&&!depthPresentation.active&&!landPresentation.active,visible:inannaVisible&&!depthPresentation.active&&!landPresentation.active});
 renderer.measureWorldFrame?.(performance.now()-fullFrameStart);
 if(citySimulation.active&&(!renderer.drawOrbitFrame||document.hidden))citySimulation.whenReady(()=>requestAnimationFrame(frame));
 else{
  requestAnimationFrame(frame);
 }
}
urukUI=createUrukInterface({language,onLanguageChange:async next=>{
 const wasPaused=paused;
 paused=true;
 if(await save()&&storeGameLanguage(()=>localStorage,next)){
  window.location.reload();
  return true;
 }
 paused=wasPaused;
 return false;
},getState:()=>state,getEventAutoPause:eventAutoPause,onEventAutoPause:changeEventAutoPause,onResize:()=>renderer.resize()});
const refreshPulse=createCityPulse($('city').parentElement,tr,()=>showSupply('all'),()=>{
 const {home}=waterPressure(state.citizens);
 if(!home||!showSupplyHome(home,'water'))showSupply('all');
});
const clayAlert=document.createElement('button');
clayAlert.type='button';
clayAlert.dataset.pulse='clay';
clayAlert.className='urgent';
clayAlert.hidden=true;
clayAlert.innerHTML='<span>'+tr('Мало глины','Low clay')+'<strong></strong></span>';
clayAlert.title=tr('Открыть карьеры и найти новую залежь','Inspect pits and find a new deposit');
clayAlert.onclick=()=>{
 const alert=clayPolicy(state);
 if(alert)refreshCouncil.openProduction(0,buildingKey(alert.pit));
};
$('city').parentElement.querySelector('.city-pulse').append(clayAlert);
const refreshCouncil=createCouncil($('city').parentElement,tr,()=>state,(key,ward)=>{
 if(key==='prod-dryer')return mutate(orderDryer(state,state.buildings.find(b=>buildingKey(b)===ward)),tr('Материалы для сушильни зарезервированы','Drying shelter materials reserved'));
 if(key==='prod-build')return mutate(build(state,'clay',ward.x,ward.y),tr('Карьер заложен. Материалы зарезервированы.','Pit planned. Materials reserved.'));
 if(key==='prod-gather')return mutate(orderManualGathering(state,ward.x,ward.y),tr('Назначен ручной сбор глины','Manual clay gathering ordered'));
 if(key==='aid'){
  const r=setNeighborWaterAid(state,!state.neighborWaterAid);
  mutate(r,state.neighborWaterAid?tr('Соседи помогут с водой','Neighbour aid enabled'):tr('Помощь соседей отключена','Neighbour aid off'));
  return;
 }
 const result=ward!==undefined?setWardOrder(state,key,ward):setCouncilPolicy(state,key,!ordered(state,key));
 if(!result.ok){toast(result.reason);return;}
 invalidateAssignments(state);save();update();
},openDistrictBuilding,()=>showCityOverview('ledger'),renderer);
const resourceBar=createResourceBar($('resources'));
update();requestAnimationFrame(frame);
if(!loaded)chooseNewMode();else{toast(legacyRaw?'Город обновлён: дворы, ремёсла, обзор кварталов и фоторежим. Прежние запасы, семьи, грузы и оплаченные стройки сохранены.':tr('Город и грузы восстановлены. Нажми ▶, когда будешь готов.','City and cargo restored. Press ▶ when ready.'));checkDialogs();}
if(corrupt)setTimeout(()=>toast('Сохранение повреждено или несовместимо. Начата новая история.'),500);
if(!storageOK){$('save-status').textContent='○ Без сохранения';setTimeout(()=>toast('Хранилище браузера недоступно. Прогресс сохранится только до закрытия вкладки.'),1000);}
