const NAME_CONNECTORS = new Set(['and', 'with', 'bin', 'ibn', 'the']);

/** Normalize a QUL reciter name for safe image matching. */
export function normalizeReciterName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[([{][^)\]}]*[)\]}]/g, ' ')
    .replace(/["'`’.,\-_]/g, ' ')
    .replace(/[^a-z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Initials shown when no verified profile photo exists for a reciter. */
export function getReciterInitials(name: string, fallback = 'R'): string {
  const words = normalizeReciterName(name)
    .split(' ')
    .filter((word) => word && !NAME_CONNECTORS.has(word));
  const initials = words.slice(0, 2).map((word) => word[0].toUpperCase()).join('');
  return initials || fallback;
}

type NamedReciter = {
  id: number;
  name: string;
  displayName?: string;
};

/** Sort reciters by name and number exact duplicates for display. */
export function sortAndLabelReciters<T extends NamedReciter>(reciters: T[]): T[] {
  const sorted = [...reciters].sort((a, b) => {
    const byName = a.name.localeCompare(b.name, 'en', {
      sensitivity: 'base',
      numeric: true,
    });
    return byName || a.id - b.id;
  });

  const groups = new Map<string, T[]>();
  for (const reciter of sorted) {
    const key = reciter.name.trim().replace(/\s+/g, ' ').toLowerCase();
    const group = groups.get(key);
    if (group) group.push(reciter);
    else groups.set(key, [reciter]);
  }

  for (const group of groups.values()) {
    if (group.length < 2) continue;
    group.forEach((reciter, index) => {
      reciter.displayName = `${reciter.name} ${index + 1}`;
    });
  }

  return sorted;
}
