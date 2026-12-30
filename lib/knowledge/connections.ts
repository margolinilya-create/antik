/** Только сверенные пары. Адреса и подписи берутся из публичных записей при выводе. */
export const articleMarks = new Map([
  ["derby-korona-i-d", "derby-porcelain-factory/korona-zhezly-d"],
  ["mintons-globus-ottisk", "mintons/globus-england"],
  ["royal-copenhagen-initsialy", "royal-copenhagen/tri-volny-korona"],
  ["spode-nomer-uzora", "spode/spode-2004"],
  ["wedgwood-travel-parusnik", "wedgwood/etruria-barlaston"],
]);

export const clueMarks = new Map([
  ["made-in-germany", ["schirnding/made-in-germany"]],
  ["west-germany", ["schirnding/w-germany"]],
  ["germany", ["rosenthal/classic-rose", "rosenthal/studio-line-studio-linie", "hutschenreuther-selb/lev-lhs-bavaria-germany"]],
  ["us-zone", ["hutschenreuther-selb/lev-lhs-bavaria-germany-us-zone", "hutschenreuther-selb/germany-abteilung-fuer-kunst-us-zone"]],
  ["england", ["mintons/globus-england", "paragon/paragon-china-england", "royal-albert/crown-china-england"]],
  ["made-in-england", ["wedgwood/etruria-barlaston", "paragon/royal-paragon", "paragon/doulton-group", "paragon/fine-bone-china"]],
  ["limited-ltd", ["paragon/china-potters-ltd", "royal-albert/ltd-cvety"]],
  ["bone-china", ["royal-albert/bone-china", "paragon/appointment-fine-bone", "paragon/fine-bone-china", "paragon/doulton-group"]],
  ["made-in-ussr", ["polonne/venzel-made-in-ussr-1960-1971", "riga/pff-riga-made-in-ussr-eksport-1950-1960"]],
]);

export function cluesForMark(path: string) {
  return [...clueMarks].filter(([, paths]) => paths.includes(path)).map(([slug]) => slug);
}

export const articleTerms = new Map([
  ["imperatorskiy-farfor-kleyma", ["kobaltovaya-setka", "zavodskaya-marka"]],
  ["sovetskiy-farfor-lfz-dulevo", ["agitatsionnyy-farfor", "bele", "serviz"]],
  ["staraya-gzhel-kak-otlichit", ["kobalt", "glazur", "podglazurnaya-rospis"]],
  ["derby-korona-i-d", ["kleymo", "ruchnaya-rospis"]],
  ["mintons-globus-ottisk", ["ottisk", "zavodskaya-marka"]],
  ["royal-copenhagen-initsialy", ["marka-rospisi", "venzel"]],
  ["spode-nomer-uzora", ["kleymo", "serviz"]],
  ["wedgwood-travel-parusnik", ["perevodnaya-pechat", "nadglazurnaya-rospis"]],
  ["farfor-kto-raspisal-amforu", ["marka-rospisi", "ruchnaya-rospis"]],
  ["farfor-rosenthal-podpis-fritz", ["farforovaya-plastika"]],
  ["beranger-winterhalter-portret", ["farforovaya-miniatyura"]],
  ["foto-dontsa-farfora", ["kleymo", "ottisk"]],
  ["kak-otlichit-podlinnyy-antikvariat", ["novodel", "restavratsiya-farfora"]],
  ["kak-uhazhivat-za-antikvariatom", ["zolochenie", "emalevye-kraski"]],
]);

const readingGroups = [
  ["derby-korona-i-d", "mintons-globus-ottisk", "spode-nomer-uzora", "wedgwood-travel-parusnik"],
  ["royal-copenhagen-initsialy", "farfor-kto-raspisal-amforu", "podpisi-hudozhnikov", "beranger-winterhalter-portret"],
  ["farfor-rosenthal-podpis-fritz", "sravnenie-figur-po-foto", "podpisi-hudozhnikov"],
  ["foto-dontsa-farfora", "mintons-globus-ottisk", "etiketka-na-osnovanii"],
  ["imperatorskiy-farfor-kleyma", "sovetskiy-farfor-lfz-dulevo", "staraya-gzhel-kak-otlichit"],
  ["etiketka-na-osnovanii", "provenans-pochemu-vazhna-istoriya", "kak-otlichit-podlinnyy-antikvariat"],
  ["modern-steklo-galle-podlinnik", "kak-otlichit-podlinnyy-antikvariat", "kak-uhazhivat-za-antikvariatom"],
  ["kak-opredelit-shkolu-ikony", "provenans-pochemu-vazhna-istoriya", "kak-uhazhivat-za-antikvariatom"],
  ["samovary-istoriya-i-vybor", "kleyma-na-russkom-serebre", "kak-uhazhivat-za-antikvariatom"],
];

export function furtherReading(key: string) {
  const keys = new Set(readingGroups.filter(group => group.includes(key)).flat());
  keys.delete(key);
  return [...keys];
}
