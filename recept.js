// What the app is about: the kitchen's six places, the things that move between them and the
// recipes. The engine (app.js) knows nothing about food.
//
// A recipe is a list of steps. A step takes one thing (from the bench or from the place where it
// was made) to a place, and the thing becomes something new that stays there. A step without
// `take` is done by pressing the place itself (whisking in the bowl).
// `why` is what Kotten says when the child is about to skip this step: the step and its reason.

export const PLACES = [
  { id: 'kran', name: 'Kranen', img: 'kran' },
  { id: 'skarbrada', name: 'Skärbrädan', img: 'skarbrada' },
  { id: 'skal', name: 'Skålen', img: 'skal' },
  { id: 'stekpanna', name: 'Stekpannan', img: 'stekpanna' },
  { id: 'ugn', name: 'Ugnen', img: 'ugn' },
  { id: 'tallrik', name: 'Tallriken', img: 'tallrik' },
];

// img: the picture. full: the picture shows the place too (the bowl, the pan, the plate), so it
// takes the place's own picture's spot. clean: rinsed, shown with drops.
export const THINGS = {
  tval: { name: 'tvålen', img: 'tval' },
  tomat: { name: 'tomaten', img: 'tomat' },
  'tomat-ren': { name: 'den sköljda tomaten', img: 'tomat', clean: true },
  tomatskivor: { name: 'tomatskivorna', img: 'tomatskivor' },
  brod: { name: 'mackan', img: 'brod', full: true },
  tomatmacka: { name: 'tomatmackan', img: 'tomatmacka', full: true },
  morot: { name: 'moroten', img: 'morot' },
  'morot-ren': { name: 'den sköljda moroten', img: 'morot', clean: true },
  morotsstavar: { name: 'morotsstavarna', img: 'morotsstavar-los' },
  'morotsstavar-klar': { name: 'morotsstavarna', img: 'morotsstavar', full: true },
  agg: { name: 'ägget', img: 'agg' },
  'stektagg-panna': { name: 'ägget i pannan', img: 'stektagg-panna', full: true },
  stektagg: { name: 'det stekta ägget', img: 'stektagg', full: true },
  deg: { name: 'degen', img: 'deg' },
  'bullar-raa': { name: 'bullarna', img: 'bullar-raa' },
  'bullar-ugn': { name: 'bullarna i ugnen', img: 'bullar-ugn', full: true },
  bullar: { name: 'bullarna', img: 'bullar', full: true },
  apple: { name: 'äpplet', img: 'apple' },
  'apple-ren': { name: 'det sköljda äpplet', img: 'apple', clean: true },
  appelbitar: { name: 'äppelbitarna', img: 'appelbitar' },
  'appel-i-skal': { name: 'skålen med äpple', img: 'appel-i-skal', full: true },
  banan: { name: 'bananen', img: 'banan' },
  bananskivor: { name: 'bananskivorna', img: 'bananskivor' },
  fruktsallad: { name: 'fruktsalladen', img: 'fruktsallad', full: true },
  'agg-i-skal': { name: 'skålen med ägg', img: 'agg-i-skal', full: true },
  aggsmet: { name: 'den vispade äggsmeten', img: 'aggsmet', full: true },
  'aggrora-panna': { name: 'äggröran i pannan', img: 'aggrora-panna', full: true },
  aggrora: { name: 'äggröran', img: 'aggrora', full: true },
  mjol: { name: 'mjölet', img: 'mjol' },
  mjolk: { name: 'mjölken', img: 'mjolk' },
  'agg-mjol': { name: 'skålen med ägg och mjöl', img: 'agg-mjol', full: true },
  'smet-ovispad': { name: 'smeten', img: 'pannsmet-ovispad', full: true },
  smet: { name: 'pannkakssmeten', img: 'smet', full: true },
  'pannkaka-panna': { name: 'pannkakan i pannan', img: 'pannkaka-panna', full: true },
  pannkakor: { name: 'pannkakorna', img: 'pannkakor', full: true },
};

const HANDS = { take: 'tval', to: 'kran', becomes: null, text: 'Tvätta händerna.', why: 'Först tvättar vi händerna. Då kommer inga bakterier i maten.' };

export const RECIPES = [
  {
    id: 'tomatmacka', name: 'Tomatmacka', intro: 'Nu gör vi en tomatmacka.', done: 'Tomatmackan är klar! Smaklig måltid!',
    bench: ['tval', 'tomat'], start: { tallrik: 'brod' },
    steps: [
      HANDS,
      { take: 'tomat', to: 'kran', becomes: 'tomat-ren', text: 'Skölj tomaten.', why: 'Först sköljer vi tomaten. Då försvinner smuts och jord.' },
      { take: 'tomat-ren', to: 'skarbrada', becomes: 'tomatskivor', text: 'Skär tomaten i skivor.', why: 'Först skär vi tomaten i skivor på skärbrädan.' },
      { take: 'tomatskivor', to: 'tallrik', becomes: 'tomatmacka', text: 'Lägg skivorna på mackan.', why: 'Nu lägger vi tomatskivorna på mackan.' },
    ],
  },
  {
    id: 'morotsstavar', name: 'Morotsstavar', intro: 'Nu gör vi morotsstavar.', done: 'Morotsstavarna är klara! Smaklig måltid!',
    bench: ['tval', 'morot'],
    steps: [
      HANDS,
      { take: 'morot', to: 'kran', becomes: 'morot-ren', text: 'Skölj moroten.', why: 'Först sköljer vi moroten. Då försvinner jorden.' },
      { take: 'morot-ren', to: 'skarbrada', becomes: 'morotsstavar', text: 'Skär moroten i stavar.', why: 'Först skär vi moroten i stavar på skärbrädan.' },
      { take: 'morotsstavar', to: 'tallrik', becomes: 'morotsstavar-klar', text: 'Lägg stavarna på tallriken.', why: 'Nu lägger vi stavarna på tallriken.' },
    ],
  },
  {
    id: 'stektagg', name: 'Stekt ägg', intro: 'Nu steker vi ett ägg.', done: 'Det stekta ägget är klart! Smaklig måltid!',
    bench: ['tval', 'agg'],
    steps: [
      HANDS,
      { take: 'agg', to: 'stekpanna', becomes: 'stektagg-panna', text: 'Knäck ägget i stekpannan.', why: 'Först knäcker vi ägget i stekpannan och steker det.' },
      { take: 'stektagg-panna', to: 'tallrik', becomes: 'stektagg', text: 'Lägg ägget på tallriken.', why: 'Nu lägger vi det stekta ägget på tallriken.' },
    ],
  },
  {
    id: 'bullar', name: 'Bullar', intro: 'Nu bakar vi bullar.', done: 'Bullarna är klara! Smaklig måltid!',
    bench: ['tval', 'deg'],
    steps: [
      HANDS,
      { take: 'deg', to: 'skarbrada', becomes: 'bullar-raa', text: 'Forma bullar av degen.', why: 'Först formar vi bullar av degen på skärbrädan.' },
      { take: 'bullar-raa', to: 'ugn', becomes: 'bullar-ugn', text: 'Grädda bullarna i ugnen.', why: 'Först gräddar vi bullarna i ugnen. Rå deg ska inte ätas.' },
      { take: 'bullar-ugn', to: 'tallrik', becomes: 'bullar', text: 'Lägg bullarna på tallriken.', why: 'Nu lägger vi bullarna på tallriken.' },
    ],
  },
  {
    id: 'fruktsallad', name: 'Fruktsallad', intro: 'Nu gör vi fruktsallad.', done: 'Fruktsalladen är klar! Smaklig måltid!',
    bench: ['tval', 'apple', 'banan'],
    steps: [
      HANDS,
      { take: 'apple', to: 'kran', becomes: 'apple-ren', text: 'Skölj äpplet.', why: 'Först sköljer vi äpplet, för skalet ska vi äta.' },
      { take: 'apple-ren', to: 'skarbrada', becomes: 'appelbitar', text: 'Skär äpplet i bitar.', why: 'Först skär vi äpplet i bitar på skärbrädan.' },
      { take: 'appelbitar', to: 'skal', becomes: 'appel-i-skal', text: 'Lägg äpplet i skålen.', why: 'Först lägger vi äppelbitarna i skålen. Då blir skärbrädan ledig.' },
      { take: 'banan', to: 'skarbrada', becomes: 'bananskivor', text: 'Skala och skär bananen.', why: 'Först skalar vi bananen och skär den i skivor.' },
      { take: 'bananskivor', to: 'skal', becomes: 'fruktsallad', text: 'Lägg bananen i skålen.', why: 'Nu lägger vi bananskivorna i skålen.' },
    ],
  },
  {
    id: 'aggrora', name: 'Äggröra', intro: 'Nu gör vi äggröra.', done: 'Äggröran är klar! Smaklig måltid!',
    bench: ['tval', 'agg'],
    steps: [
      HANDS,
      { take: 'agg', to: 'skal', becomes: 'agg-i-skal', text: 'Knäck ägget i skålen.', why: 'Först knäcker vi ägget i skålen.' },
      { take: null, to: 'skal', becomes: 'aggsmet', text: 'Vispa ägget. Tryck på skålen.', why: 'Först vispar vi ägget. Tryck på skålen.' },
      { take: 'aggsmet', to: 'stekpanna', becomes: 'aggrora-panna', text: 'Stek äggröran i pannan.', why: 'Först steker vi äggröran i pannan.' },
      { take: 'aggrora-panna', to: 'tallrik', becomes: 'aggrora', text: 'Lägg äggröran på tallriken.', why: 'Nu lägger vi äggröran på tallriken.' },
    ],
  },
  {
    id: 'pannkakor', name: 'Pannkakor', intro: 'Nu gör vi pannkakor.', done: 'Pannkakorna är klara! Smaklig måltid!',
    bench: ['tval', 'agg', 'mjol', 'mjolk'],
    steps: [
      HANDS,
      { take: 'agg', to: 'skal', becomes: 'agg-i-skal', text: 'Knäck ägget i skålen.', why: 'Först knäcker vi ägget i skålen.' },
      { take: 'mjol', to: 'skal', becomes: 'agg-mjol', text: 'Häll i mjölet.', why: 'Först häller vi mjölet i skålen.' },
      { take: 'mjolk', to: 'skal', becomes: 'smet-ovispad', text: 'Häll i mjölken.', why: 'Först häller vi mjölken i skålen.' },
      { take: null, to: 'skal', becomes: 'smet', text: 'Vispa smeten. Tryck på skålen.', why: 'Först vispar vi smeten, så att den blir slät. Tryck på skålen.' },
      { take: 'smet', to: 'stekpanna', becomes: 'pannkaka-panna', text: 'Stek pannkakan.', why: 'Först steker vi pannkakan i pannan.' },
      { take: 'pannkaka-panna', to: 'tallrik', becomes: 'pannkakor', text: 'Lägg pannkakan på tallriken.', why: 'Nu lägger vi pannkakan på tallriken.' },
    ],
  },
];

// The four levels. `pick`: which recipes a round can hold.
export const LEVELS = [
  {
    n: 1, name: 'Följ receptet', short: 'Kotten visar vilket steg som är nu.',
    intro: 'Följ receptet. Kotten visar vilket steg som är nu.',
    learned: 'Det här kan du nu: följa ett recept, ett steg i taget.',
    pick: ['tomatmacka', 'morotsstavar', 'stektagg', 'bullar'],
  },
  {
    n: 2, name: 'Läs receptet', short: 'Du läser receptet själv.',
    intro: 'Nu läser du receptet själv. Gör stegen i rätt ordning.',
    learned: 'Det här kan du nu: läsa ett recept med bilder och göra stegen i rätt ordning.',
    pick: ['fruktsallad', 'aggrora', 'pannkakor', 'tomatmacka', 'bullar'],
  },
  {
    n: 3, name: 'Kom ihåg', short: 'Receptet vänds – kommer du ihåg?',
    intro: 'Titta noga på receptet. Sedan vänder Kotten på kortet. Kommer du ihåg stegen?',
    learned: 'Det här kan du nu: komma ihåg ett recept och laga maten i rätt ordning.',
    pick: ['tomatmacka', 'morotsstavar', 'bullar', 'fruktsallad', 'aggrora', 'stektagg'],
  },
  {
    n: 4, name: 'Skriv receptet', short: 'Lägg stegen i ordning – Kotten lagar.',
    intro: 'Nu skriver du receptet! Lägg korten i rätt ordning och tryck på Laga.',
    learned: 'Det här kan du nu: skriva ett recept, steg för steg, så att någon annan kan följa det.',
    pick: ['tomatmacka', 'morotsstavar', 'stektagg', 'bullar', 'aggrora'],
  },
];

export const ROUND = 4; // dishes in a round

// Everything else Kotten says. Every line is a recorded file (ljud/<id>.mp3, id from lineId).
const NUMBERS = ['ett', 'två', 'tre', 'fyra', 'fem', 'sex', 'sju'];
export const SAY = {
  nastan: 'Nästan! Titta på receptet.',
  inteAn: 'Inte än!',
  valj: 'Välj först vad du ska ta. Dra det till rätt plats.',
  vand: 'Nu ligger receptet upp och ner. Vad kommer först?',
  titta: 'Här är receptet igen.',
  lagaStart: 'Nu lagar Kotten efter ditt recept.',
  lagaFel: NUMBERS.map((w) => `Oj! Steg ${w} blev fel.`),
  enGang: 'En gång till! Den här övar vi igen.',
  rundaKlar: 'Bra jobbat! Du har lagat fyra rätter.',
  bygg: 'Tryck på korten i rätt ordning. Det första steget först.',
};

// A recorded line's file name, made from its text (the same here and when the files are made)
export function lineId(text) {
  return text.toLowerCase()
    .replace(/[åä]/g, 'a').replace(/ö/g, 'o').replace(/é/g, 'e')
    .replace(/[^a-z0-9]+/g, '-').slice(0, 60).replace(/^-+|-+$/g, '');
}

// Every line the app can say, for making the files
export function allLines() {
  const out = new Set();
  const add = (t) => out.add(t);
  for (const v of Object.values(SAY)) (Array.isArray(v) ? v : [v]).forEach(add);
  for (const l of LEVELS) { add(l.intro); add(l.learned); }
  for (const r of RECIPES) {
    add(r.intro); add(r.done);
    for (const s of r.steps) { add(s.text); add(s.why); }
  }
  return [...out];
}
