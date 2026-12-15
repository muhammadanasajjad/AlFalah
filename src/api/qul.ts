import { QUL_API_BASE } from './config';
import { AyahTimestamp, Reciter } from '../types';

interface QulRecitation {
  id: number;
  reciter_name?: string;
  style?: string;
  name?: string;
  translated_name?: { name?: string; language_name?: string };
  [key: string]: unknown;
}

interface SurahAudioDetails {
  audioUrl: string | null;
  timestamps: AyahTimestamp[];
}

const surahAudioCache = new Map<string, SurahAudioDetails>();

const RECITER_IMAGES: Record<string, string> = {
  'abdulbaset abdulsamad': 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/55/Abdelbasset-abdessamad-27.jpg/250px-Abdelbasset-abdessamad-27.jpg',
  'abdul basit abdul samad': 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/55/Abdelbasset-abdessamad-27.jpg/250px-Abdelbasset-abdessamad-27.jpg',
  'abdul basit murattal': 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/55/Abdelbasset-abdessamad-27.jpg/250px-Abdelbasset-abdessamad-27.jpg',
  'abdulbaset abdulsamad murattal': 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/55/Abdelbasset-abdessamad-27.jpg/250px-Abdelbasset-abdessamad-27.jpg',
  'mishari rashid al afasy': 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2a/%D0%9C%D0%B8%D1%88%D0%B0%D1%80%D0%B8_%D0%A0%D0%B0%D1%88%D0%B8%D0%B4.jpg/250px-%D0%9C%D0%B8%D1%88%D0%B0%D1%80%D0%B8_%D0%A0%D0%B0%D1%88%D0%B8%D0%B4.jpg',
  'mishari rashid alafasy': 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2a/%D0%9C%D0%B8%D1%88%D0%B0%D1%80%D0%B8_%D0%A0%D0%B0%D1%88%D0%B8%D0%B4.jpg/250px-%D0%9C%D0%B8%D1%88%D0%B0%D1%80%D0%B8_%D0%A0%D0%B0%D1%88%D0%B8%D0%B4.jpg',
  'mahmoud khalil al husary': 'https://upload.wikimedia.org/wikipedia/commons/9/9a/Hussary.jpg',
  'mahmoud khalil al hussary': 'https://upload.wikimedia.org/wikipedia/commons/9/9a/Hussary.jpg',
  'mohamed siddiq al minshawi': 'https://upload.wikimedia.org/wikipedia/commons/3/3a/Minshawi.jpg',
  'mohamed siddiq el minshawi': 'https://upload.wikimedia.org/wikipedia/commons/3/3a/Minshawi.jpg',
  'abu bakr al shatri': 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/06/%D8%B5%D9%88%D8%B1%D8%A9_%D8%B4%D8%AE%D8%B5%D9%8A%D8%A9_%D8%A3%D8%A8%D9%88_%D8%A8%D9%83%D8%B1_%D8%A7%D9%84%D8%B4%D8%A7%D8%B7%D8%B1%D9%8A.jpg/250px-%D8%B5%D9%88%D8%B1%D8%A9_%D8%B4%D8%AE%D8%B5%D9%8A%D8%A9_%D8%A3%D8%A8%D9%88_%D8%A8%D9%83%D8%B1_%D8%A7%D9%84%D8%B4%D8%A7%D8%B7%D8%B1%D9%8A.jpg',
  'abu bakr ash shatri': 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/06/%D8%B5%D9%88%D8%B1%D8%A9_%D8%B4%D8%AE%D8%B5%D9%8A%D8%A9_%D8%A3%D8%A8%D9%88_%D8%A8%D9%83%D8%B1_%D8%A7%D9%84%D8%B4%D8%A7%D8%B7%D8%B1%D9%8A.jpg/250px-%D8%B5%D9%88%D8%B1%D8%A9_%D8%B4%D8%AE%D8%B5%D9%8A%D8%A9_%D8%A3%D8%A8%D9%88_%D8%A8%D9%83%D8%B1_%D8%A7%D9%84%D8%B4%D8%A7%D8%B7%D8%B1%D9%8A.jpg',
  'saad al ghamdi': 'https://upload.wikimedia.org/wikipedia/commons/4/4c/Saad_el_Ghamidi.jpg',
  'saad el ghamidi': 'https://upload.wikimedia.org/wikipedia/commons/4/4c/Saad_el_Ghamidi.jpg',
  'hani ar rifai': 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/db/Hani_ar-rifai_in_Minsk%2C_Belarus.jpg/250px-Hani_ar-rifai_in_Minsk%2C_Belarus.jpg',
  'maher al muaiqly': 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/90/Maher_Al_Mueaqly.png/250px-Maher_Al_Mueaqly.png',
  'maher al mueaqly': 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/90/Maher_Al_Mueaqly.png/250px-Maher_Al_Mueaqly.png',
  'yasser al dosari': 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/fe/Yasser_Al-Dosari.jpg/250px-Yasser_Al-Dosari.jpg',
  'yasser ad dussary': 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/fe/Yasser_Al-Dosari.jpg/250px-Yasser_Al-Dosari.jpg',
  'nasser al qatami': 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/61/Nasser_Al_Qatami.jpg/250px-Nasser_Al_Qatami.jpg',
  'ali jaber': 'https://upload.wikimedia.org/wikipedia/commons/7/75/Ali_jaber.jpg',
  'ahmad al ajmy': 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/83/Ahmad_bin_Ali_Al-Ajmi.png/250px-Ahmad_bin_Ali_Al-Ajmi.png',
  'ahmed al ajmi': 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/83/Ahmad_bin_Ali_Al-Ajmi.png/250px-Ahmad_bin_Ali_Al-Ajmi.png',
  'salah bukhatir': 'https://upload.wikimedia.org/wikipedia/commons/e/ed/Salah_Bukhatir.jpg',
  'salaah bukhatir': 'https://upload.wikimedia.org/wikipedia/commons/e/ed/Salah_Bukhatir.jpg',
  'abdullah basfar': 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/77/Abdullah_Basfar.jpg/250px-Abdullah_Basfar.jpg',
  'khalifah al tunaiji': 'https://upload.wikimedia.org/wikipedia/commons/5/5b/Khalifa_Altunaiji.jpg',
  'khalifa al tunaiji': 'https://upload.wikimedia.org/wikipedia/commons/5/5b/Khalifa_Altunaiji.jpg',
  'mohamed al tablawi': 'https://upload.wikimedia.org/wikipedia/commons/8/83/Mohamed_Al-Tablawi.jpg',
  'sahl yassin': 'https://upload.wikimedia.org/wikipedia/commons/6/66/Sahl_Yassin.jpg',
  'sudais': 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2b/Abdul-Rahman_Al-Sudais_%28Cropped%2C_2011%29.jpg/250px-Abdul-Rahman_Al-Sudais_%28Cropped%2C_2011%29.jpg',
  'abdur rahman as sudais': 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2b/Abdul-Rahman_Al-Sudais_%28Cropped%2C_2011%29.jpg/250px-Abdul-Rahman_Al-Sudais_%28Cropped%2C_2011%29.jpg',
  'saud al shuraim': 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4c/Saud_al-Shuraim.jpg/250px-Saud_al-Shuraim.jpg',
};

function normalizeReciterName(name: string): string {
  return name
    .toLowerCase()
    .replace(/["'`’.-]/g, ' ')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function imageForReciter(name: string): string | null {
  const n = normalizeReciterName(name);
  if (!n) return null;
  const blocked = ['radio', 'archive', 'fatiha', 'random', 'daily', 'madin', 'makkah', 'mecca', 'medina', 'center', 'academy'];
  if (blocked.some((b) => n.includes(b))) return null;
  if (n.includes('murattal') || n.includes('mujawwad') || n.includes('moallim') || n.includes('muallim')) {
    // keep style labels without person photo unless a specific person is matched below
  }
  if (RECITER_IMAGES[n]) return RECITER_IMAGES[n];
  for (const [key, url] of Object.entries(RECITER_IMAGES)) {
    if (n.includes(key) || key.includes(n)) return url;
  }
  return null;
}

export async function fetchReciters(): Promise<Reciter[]> {
  let list: QulRecitation[] = [];

  try {
    const audioRes = await fetch(`${QUL_API_BASE}/audio/surah_recitations`);
    if (audioRes.ok) {
      const audioJson = await audioRes.json();
      list = Array.isArray(audioJson.recitations) ? audioJson.recitations : [];
    }
  } catch {
  }

  if (!list.length) {
    const res = await fetch(`${QUL_API_BASE}/resources/recitations`);
    if (!res.ok) throw new Error(`QUL reciters ${res.status}`);
    const json = await res.json();
    list = Array.isArray(json) ? json : json.recitations || json.resources || json.data || [];
  }

  return list
    .filter((r) => r && r.id)
    .map((r) => {
      const name = r.reciter_name || r.translated_name?.name || r.name || `Reciter ${r.id}`;
      return {
        id: r.id,
        name,
        style: r.style,
        arabicName: typeof r.name === 'string' ? r.name : undefined,
        imageUrl: imageForReciter(String(name)),
        source: 'qul' as const,
      };
    });
}