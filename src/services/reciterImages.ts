import { ImageSourcePropType } from 'react-native';
import { normalizeReciterName } from '../utils/reciters';

// Only verified portraits of the named sheikh are bundled. Reciters without a
// trustworthy photo intentionally fall back to initials in ReciterAvatar.
const IMAGES = {
  abdulBaset: require('../../assets/reciters/abdul-baset-abdus-samad.jpg'),
  mishari: require('../../assets/reciters/mishari-al-afasy.jpg'),
  husary: require('../../assets/reciters/mahmoud-khalil-al-husary.jpg'),
  minshawi: require('../../assets/reciters/muhammad-siddiq-al-minshawi.jpg'),
  saadGhamdi: require('../../assets/reciters/saad-al-ghamdi.jpg'),
  maher: require('../../assets/reciters/maher-al-muaiqly.png'),
  yasser: require('../../assets/reciters/yasser-al-dosari.jpg'),
  sudais: require('../../assets/reciters/abdul-rahman-al-sudais.jpg'),
  shuraim: require('../../assets/reciters/saud-al-shuraim.jpg'),
  qatami: require('../../assets/reciters/nasser-al-qatami.jpg'),
  jaber: require('../../assets/reciters/ali-abdullah-jaber.png'),
  ajmi: require('../../assets/reciters/ahmad-bin-ali-al-ajmi.png'),
  budair: require('../../assets/reciters/salah-al-budair.jpg'),
  juhani: require('../../assets/reciters/abdullah-awad-al-juhani.png'),
  matroud: require('../../assets/reciters/abdullah-matroud.jpg'),
  kalbani: require('../../assets/reciters/adel-kalbani.jpg'),
  sufi: require('../../assets/reciters/abdul-rashid-sufi.png'),
  huthaify: require('../../assets/reciters/ali-al-huthaify.jpg'),
  nauina: require('../../assets/reciters/ahmad-nauina.jpg'),
  ismail: require('../../assets/reciters/mustafa-ismail.jpg'),
} satisfies Record<string, ImageSourcePropType>;

// QUL uses different ids across its audio and resources endpoints. Both sets
// are listed so the same sheikh gets the same photo from either endpoint.
const IMAGES_BY_RECITER_ID: Record<number, ImageSourcePropType> = {
  1: IMAGES.abdulBaset,
  2: IMAGES.abdulBaset,
  949: IMAGES.abdulBaset,
  950: IMAGES.abdulBaset,
  1293: IMAGES.abdulBaset,
  1294: IMAGES.abdulBaset,

  7: IMAGES.mishari,
  173: IMAGES.mishari,
  953: IMAGES.mishari,
  1299: IMAGES.mishari,
  1459: IMAGES.mishari,

  6: IMAGES.husary,
  12: IMAGES.husary,
  122: IMAGES.husary,
  141: IMAGES.husary,
  164: IMAGES.husary,
  955: IMAGES.husary,
  956: IMAGES.husary,
  957: IMAGES.husary,
  1298: IMAGES.husary,
  1304: IMAGES.husary,
  1406: IMAGES.husary,
  1563: IMAGES.husary,

  8: IMAGES.minshawi,
  9: IMAGES.minshawi,
  959: IMAGES.minshawi,
  1301: IMAGES.minshawi,

  13: IMAGES.saadGhamdi,
  954: IMAGES.saadGhamdi,
  1305: IMAGES.saadGhamdi,

  65: IMAGES.maher,
  159: IMAGES.maher,
  948: IMAGES.maher,
  1351: IMAGES.maher,

  97: IMAGES.yasser,
  174: IMAGES.yasser,
  961: IMAGES.yasser,
  1381: IMAGES.yasser,
  1458: IMAGES.yasser,

  3: IMAGES.sudais,
  951: IMAGES.sudais,
  1295: IMAGES.sudais,

  10: IMAGES.shuraim,
  156: IMAGES.shuraim,
  960: IMAGES.shuraim,
  1302: IMAGES.shuraim,

  104: IMAGES.qatami,
  1388: IMAGES.qatami,

  24: IMAGES.jaber,
  69: IMAGES.jaber,
  158: IMAGES.jaber,
  1315: IMAGES.jaber,
  1355: IMAGES.jaber,

  19: IMAGES.ajmi,

  43: IMAGES.budair,
  1330: IMAGES.budair,

  162: IMAGES.juhani,
  1446: IMAGES.juhani,

  124: IMAGES.matroud,
  1408: IMAGES.matroud,

  81: IMAGES.kalbani,
  138: IMAGES.kalbani,
  1366: IMAGES.kalbani,
  1422: IMAGES.kalbani,

  60: IMAGES.sufi,
  110: IMAGES.sufi,
  111: IMAGES.sufi,
  112: IMAGES.sufi,
  137: IMAGES.sufi,
  1346: IMAGES.sufi,
  1394: IMAGES.sufi,
  1395: IMAGES.sufi,
  1396: IMAGES.sufi,
  1421: IMAGES.sufi,

  114: IMAGES.huthaify,
  167: IMAGES.huthaify,
  1398: IMAGES.huthaify,
  1451: IMAGES.huthaify,

  126: IMAGES.nauina,
  1410: IMAGES.nauina,

  88: IMAGES.ismail,
  1373: IMAGES.ismail,
};

// Exact normalized names cover fallback endpoints and renamed entries without
// allowing broad substring matches that could attach a photo to the wrong
// sheikh or to a mixed/generic recitation.
const IMAGES_BY_NAME: Record<string, ImageSourcePropType> = {
  'abdul baset abdul samad': IMAGES.abdulBaset,
  'abdul baset abdul samad mujawwad': IMAGES.abdulBaset,
  'abdul baset abdul samad murattal': IMAGES.abdulBaset,
  'abdul basit abdus samad': IMAGES.abdulBaset,
  'abdul basit abd us samad murattal': IMAGES.abdulBaset,
  'abdul basit abd us samad mujawwad': IMAGES.abdulBaset,
  'abdulbaset abdulsamad': IMAGES.abdulBaset,

  'mishari al afasy': IMAGES.mishari,
  'mishari rashid al afasy': IMAGES.mishari,
  'mishari rashid al afasy murattal': IMAGES.mishari,
  'mishari ibn rashid al afasy streaming': IMAGES.mishari,

  'mahmoud khalil al husary': IMAGES.husary,
  'mahmoud khalil al husary muallim': IMAGES.husary,
  'mahmoud khalil al husary mujawwad': IMAGES.husary,
  'mahmoud khalil al husary murattal': IMAGES.husary,
  'mahmoud khalil al hussary': IMAGES.husary,
  'mahmoud khaleel al husary': IMAGES.husary,
  'mahmoud husary muallim': IMAGES.husary,
  'mahmoud husary mujawwad': IMAGES.husary,

  'muhammad siddiq al minshawi mujawwad': IMAGES.minshawi,
  'muhammad siddiq al minshawi murattal': IMAGES.minshawi,
  'muhammad siddiq minshawy murattal': IMAGES.minshawi,
  'mohamed siddiq al minshawi murattal': IMAGES.minshawi,

  'saad ghamadi': IMAGES.saadGhamdi,
  'saad al ghamdi murattal': IMAGES.saadGhamdi,

  'maher al muaiqly': IMAGES.maher,
  'maher al muaiqly murattal': IMAGES.maher,
  'maher al mueaqly': IMAGES.maher,

  'yasser ad dussary': IMAGES.yasser,
  'yasser al dosari': IMAGES.yasser,
  'yasser al dosari murattal': IMAGES.yasser,

  'abdul rahman al sudais': IMAGES.sudais,
  'abdul rahman al sudais murattal': IMAGES.sudais,
  'abdur rahman as sudais murattal': IMAGES.sudais,

  'saud al shuraim': IMAGES.shuraim,
  'saud al shuraim murattal': IMAGES.shuraim,
  'saud ash shuraim older recitation': IMAGES.shuraim,

  'nasser al qatami': IMAGES.qatami,

  'abdullah ali jabir': IMAGES.jaber,
  'abdullah ali jabir taraweeh': IMAGES.jaber,
  'ali abdullah jaber': IMAGES.jaber,

  'ahmed ibn ali al ajmy': IMAGES.ajmi,
  'ahmad bin ali al ajmi': IMAGES.ajmi,
  'ahmad al ajmy': IMAGES.ajmi,
  'ahmed al ajmi': IMAGES.ajmi,

  'salah al budair': IMAGES.budair,
  'salah budair': IMAGES.budair,

  'abdullah awad al juhani': IMAGES.juhani,
  'abdullah matroud': IMAGES.matroud,
  'adel kalbani': IMAGES.kalbani,

  'abdur rashid sufi': IMAGES.sufi,
  'abdur rashid sufi soosi': IMAGES.sufi,
  'abdur rashid sufi soosi 2020': IMAGES.sufi,
  'abdur rashid sufi abi al haarith an al kasaa ee': IMAGES.sufi,
  'abdur rashid sufi ad doori an abi amr': IMAGES.sufi,
  'abdur rashid sufi shubah an asim': IMAGES.sufi,

  'ali al huthaify qaloon': IMAGES.huthaify,
  'ali abdur rahman al huthaify': IMAGES.huthaify,

  'ahmad nauina': IMAGES.nauina,
  'mostafa ismaeel': IMAGES.ismail,
  'mustafa ismail': IMAGES.ismail,
};

// Check the raw name as well: normalization intentionally drops bracketed
// text such as "(with Children)", which must not receive a person photo.
const GENERIC_NAME_MARKERS = /\b(with|translation|pickthall|saheeh|muhsin|radio|archiv(?:e|ed)|daily|center|academy|kids|children)\b/i;

export function getReciterImageSource(reciterId: number, name: string): ImageSourcePropType | null {
  if (GENERIC_NAME_MARKERS.test(name)) return null;

  const byId = IMAGES_BY_RECITER_ID[reciterId];
  if (byId) return byId;

  return IMAGES_BY_NAME[normalizeReciterName(name)] ?? null;
}
