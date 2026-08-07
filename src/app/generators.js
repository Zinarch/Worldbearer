const NAMES_PRE = ['Gar','Thor','El','Bran','Mor','Kael','Ren','Ash','Dun','Val','Cor','Syl','Fen','Hal','Orm','Wyn','Zel','Lor','Sar','Tav','Grim','Ald','Ber','Cad','Dor','Eira','Fal','Gil','Hav','Ith','Jor','Kel','Lir','Mar','Nar','Orl','Per','Quen','Ros','Sul'];
const NAMES_SUF = ['rick','wall','drin','wick','grim','wen','thor','don','mir','ius','ara','iel','oth','wyn','dar','mund','bert','gar','lin','ros','vane','dale','wood','ford','ton','ley','moor','crest','shade','stone'];
const RACES = ['Human','Elf','Dwarf','Halfling','Half-Orc','Gnome','Tiefling','Dragonborn'];
const GENDERS = ['Male','Female'];
const TRAITS = ['Paranoid but loyal','Cheerful and naive','Secretive and calculating','Boisterous and brave','Quiet and observant','Cynical but fair','Generous to a fault','Short-tempered','Deeply religious','Haunted by the past','Fiercely independent','Overly trusting','Cunning and ambitious','Kind but melancholic','Reckless and charming'];
const OCCUPATIONS = ['Blacksmith','Innkeeper','Merchant','Guard','Scholar','Healer','Farmer','Hunter','Sailor','Thief','Bard','Alchemist','Herbalist','Mason','Weaver','Scribe','Brewer','Tanner','Ranger','Priest'];
const QUIRKS = ['Missing two fingers','Has a pet raven','Speaks in rhymes when nervous','Collects old coins','Never sits with back to door','Hums constantly','Covered in tattoos','Wears mismatched boots','Always carries a dagger','Smells of lavender','Has a gold tooth','Stutters around nobility','Refers to self in third person','Never makes eye contact','Obsessed with weather'];


const TAVERN_ADJ = ['Rusty','Golden','Broken','Silent','Crimson','Drunken','Lucky','Iron','Silver','Crooked','Howling','Wandering','Frozen','Burning','Gilded','Wicked','Jolly','Dusty','Sacred','Blind'];
const TAVERN_NOUN = ['Anchor','Dragon','Tankard','Crown','Stag','Wolf','Serpent','Goblet','Raven','Hammer','Harp','Lantern','Shield','Barrel','Phoenix','Skull','Maiden','Boar','Owl','Blade'];
const TAVERN_TYPE = ['a dimly-lit dive','a bustling inn','a high-end establishment','a quiet roadside stop','a rowdy sailors\' haunt','a cozy hearth-warmed hall','a converted warehouse','a treehouse tavern','a floating barge','a subterranean drinking den'];


const SETTLEMENT_PRE = ['North','South','East','West','Old','New','High','Low','Dark','White','Black','Red','Green','Grey','Iron','Stone','Silver','Gold','Frost','Storm'];
const SETTLEMENT_SUF = ['haven','wick','ford','dale','hollow','reach','moor','crest','bridge','bury','hold','gate','watch','fell','point','vale','keep','stead','marsh','port'];
const SETTLEMENT_FEATURES = ['built around an ancient tree','known for its hot springs','sits atop dwarven ruins','surrounded by perpetual fog','famous for its annual festival','controlled by a merchant guild','haunted by a local legend','divided by a deep river','home to a renowned academy','built into a cliffside'];


const HOOKS = ['A child goes missing every full moon','A merchant offers a fortune for a seemingly worthless item','The dead are rising from the old cemetery','A map found in a bottle leads to an uncharted island','Two noble houses are on the brink of war','A dragon has been spotted near the village','The town well has turned the water to blood','A traveling circus hides a dark secret','An ancient sealed door has cracked open','The king\'s advisor is secretly a shapeshifter','A bounty doubles every day the criminal remains free','Strange lights appear over the lake at midnight','A holy relic has been stolen from the temple','The harvest is failing and the druids have gone silent','Refugees arrive from a kingdom no one has heard of'];


const TREASURE_ITEMS = ['a jeweled dagger','an ancient tome','a silver circlet','a crystalline orb','a bone flute','a clockwork bird','an obsidian mirror','a sealed letter','a glowing vial','a runed gauntlet','a feathered cloak','a petrified eye','a golden compass','an ivory chess piece','a singing sword'];
const TREASURE_PROPS = ['glows faintly in darkness','is warm to the touch','whispers when held','is lighter than it should be','bears an unknown crest','smells of ozone','hums a melody','changes color in sunlight','is cold as ice','vibrates near magic'];


const ENCOUNTER_CREATURES = ['Goblins','Bandits','Wolves','Skeletons','Kobolds','Orcs','Giant Spiders','Cultists','Harpies','Trolls','Ogre','Ghosts','Lizardfolk','Bugbears','Gnolls','Zombies','Wights','Hobgoblins','Sahuagin','Mercenaries'];
const ENCOUNTER_DISPOSITIONS = ['hostile and aggressive','wary but willing to talk','fleeing from something','setting an ambush','fighting among themselves','guarding a passage','performing a ritual','tending to their wounded','celebrating a victory','lost and desperate'];
const ENCOUNTER_TERRAINS = ['a narrow mountain pass','a dense forest clearing','a crumbling bridge','a fog-shrouded road','a riverbank crossing','an abandoned camp','a rocky canyon','a muddy swamp trail','a windswept hilltop','a collapsed tunnel entrance'];
const ENCOUNTER_TWISTS = ['one of them is a disguised ally','they possess a stolen map','they guard a prisoner','their leader is already dead','they are fleeing a greater threat','they offer a bargain','a third party is watching from hiding','the terrain is unstable','they are under a charm effect','reinforcements are minutes away'];


const DUNGEON_SHAPES = ['A long, narrow corridor opening into a vaulted chamber','A circular room with a domed ceiling','A cramped square room with low ceilings','A cavernous natural cave','An L-shaped passage with alcoves','A hexagonal room with pillars','A flooded rectangular hall','A tiered room with descending steps','A room split by a deep crevasse','A wide gallery lined with columns'];
const DUNGEON_CONTENTS = ['A pressure-plate trap connected to dart launchers','A puzzle lock on the far door','A chest mimicking something mundane','An old campsite with cold ashes','A pool of stagnant water hiding something below','A collapsed statue partially blocking the path','A magical ward glowing on the floor','Empty manacles hanging from the walls','A pedestal with a single item atop it','Fungal growth covering the walls, some luminescent'];
const DUNGEON_SENSES = ['The air is thick with dust and stale','A faint dripping echoes from above','Bioluminescent moss casts blue-green light','The smell of rot grows stronger here','Cold wind whistles through unseen cracks','Distant chanting reverberates off the walls','Complete darkness beyond the torchlight','The floor is slick with condensation','An acrid chemical smell burns the nostrils','Faint scratching sounds come from within the walls'];
const DUNGEON_EXITS = ['A heavy iron door, slightly ajar','A staircase spiraling downward','A narrow crack just wide enough to squeeze through','A wooden door reinforced with bronze bands','A collapsed section revealing a passage beyond','A concealed door behind a tapestry','A ladder descending into darkness','An archway carved with warning glyphs','A portcullis that must be raised','A natural tunnel sloping deeper underground'];


function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function randAge() { return 18 + Math.floor(Math.random() * 50); }
function randGroup() { return Math.floor(Math.random() * 6) + 2; }


function generateNPC() {
  const name = pick(NAMES_PRE) + pick(NAMES_SUF);
  const gender = pick(GENDERS);
  const race = pick(RACES);
  const age = randAge();
  const trait = pick(TRAITS);
  const occupation = pick(OCCUPATIONS);
  const quirk = pick(QUIRKS);
  return { type: 'NPC', text: `${name}\n${gender} ${race}, age ${age}\nTrait: ${trait}\nOccupation: ${occupation}\nQuirk: ${quirk}`, name, data: { race, gender, age, trait, occupation, quirk } };
}


function generateTavern() {
  const name = `The ${pick(TAVERN_ADJ)} ${pick(TAVERN_NOUN)}`;
  const type = pick(TAVERN_TYPE);
  return { type: 'Tavern', text: `${name}\n${type}`, name, data: {} };
}


function generateSettlement() {
  const name = pick(SETTLEMENT_PRE) + pick(SETTLEMENT_SUF);
  const feature = pick(SETTLEMENT_FEATURES);
  return { type: 'Settlement', text: `${name}\nNotable: ${feature}`, name, data: { feature } };
}


function generatePlotHook() {
  return { type: 'Plot Hook', text: pick(HOOKS), name: '', data: {} };
}


function generateTreasure() {
  const item = pick(TREASURE_ITEMS);
  const prop = pick(TREASURE_PROPS);
  return { type: 'Treasure', text: `${item}\nProperty: ${prop}`, name: item, data: { prop } };
}


function generateEncounter() {
  const creatures = pick(ENCOUNTER_CREATURES);
  const count = randGroup();
  const disposition = pick(ENCOUNTER_DISPOSITIONS);
  const terrain = pick(ENCOUNTER_TERRAINS);
  const twist = pick(ENCOUNTER_TWISTS);
  return { type: 'Encounter', text: `${count} ${creatures}\nDisposition: ${disposition}\nTerrain: ${terrain}\nTwist: ${twist}`, name: `${creatures} Encounter`, data: { creatures, count, disposition, terrain, twist } };
}


function generateDungeonRoom() {
  const shape = pick(DUNGEON_SHAPES);
  const contents = pick(DUNGEON_CONTENTS);
  const senses = pick(DUNGEON_SENSES);
  const exit = pick(DUNGEON_EXITS);
  return { type: 'Dungeon Room', text: `${shape}\nContents: ${contents}\nSenses: ${senses}\nExit: ${exit}`, name: '', data: { shape, contents, senses, exit } };
}


export const GENERATORS = {
  'NPC': generateNPC,
  'Tavern': generateTavern,
  'Settlement': generateSettlement,
  'Plot Hook': generatePlotHook,
  'Treasure': generateTreasure,
  'Encounter': generateEncounter,
  'Dungeon Room': generateDungeonRoom
};



