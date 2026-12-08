const buildings={
 house:'House',communalHouse:'Communal house',granary:'Granary and warehouse',depot:'Distribution yard',
 cityWall:'City wall',cityGate:'City gate',watchHouse:'Watch post',musicHouse:'Music yard',
 ishtarGate:'Ishtar Gate',cowshed:'Cowshed',pottery:'Pottery yard',joineryYard:'Joinery yard',
 coppersmith:'Copper workshop',matYard:'Mat weaving yard',basketry:'Basketry yard',
 dairyStore:'Dairy store',linenYard:'Linen yard',bakery:'Communal oven',brewery:'Brewery',
 harbor:'River harbor',kiln:'Kiln',brickyard:'Brick yard',waterpoint:'Water intake',
 tailor:'Clothing workshop',sheepfold:'Sheepfold',weaver:'Weaving workshop',field:'Barley field',
 clay:'Clay pit',reed:'Reed yard',shrine:'Shrine',garden:'Date orchard',bridge:'River bridge',
 fishing:'Fishing hut',hunting:'Hunting lodge',logging:'Woodcutter’s hut',quarry:'Quarry',
 healer:'Healer’s house',levee:'Levee',canal:'Irrigation canal',market:'Market',ziggurat:'Great Ziggurat'
};
export const englishResources={timber:'Imported timber',joinery:'Joinery parts',blade:'Copper knife',chisel:'Copper chisel',copper:'Copper',axe:'Copper axe',mat:'Mat',basket:'Basket',flax:'Flax',milk:'Milk',pottery:'Pottery',beer:'Drink',food:'Food',clay:'Clay',reed:'Reeds',wood:'Wood',stone:'Stone',hides:'Hides',wool:'Wool',cloth:'Cloth',clothing:'Clothing',brick:'Mudbrick',firedBrick:'Fired brick',faith:'Faith',prestige:'Prestige',water:'Water',crop:'Field crop',sheaves:'Sheaves'};
export function buildingLabel(type,russian,language){
 return language==='en'&&buildings[type]||russian;
}
