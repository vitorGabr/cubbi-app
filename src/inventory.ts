export type Item = { id: number; name: string; location: string; borrowedBy: string };

type Storage = {
  getString(key: string): string | undefined;
  set(key: string, value: string): void;
};
const key = 'demo.inventory.v1';
const samples: Item[] = [
  { id: 1, name: 'Passaportes', location: 'Quarto / Guarda-roupa / Caixa azul', borrowedBy: '' },
  { id: 2, name: 'Furadeira', location: 'Garagem / Bancada', borrowedBy: 'Lia' },
  { id: 3, name: 'Adaptador USB-C', location: 'Escritório / Gaveta superior', borrowedBy: '' },
];

export function readItems(store: Storage): Item[] {
  const raw = store.getString(key);
  if (raw === undefined) return samples;
  const data: unknown = JSON.parse(raw);
  if (
    !Array.isArray(data) ||
    !data.every(
      (item) =>
        item &&
        Number.isSafeInteger(item.id) &&
        typeof item.name === 'string' &&
        typeof item.location === 'string' &&
        typeof item.borrowedBy === 'string',
    )
  )
    throw new Error('Inventário inválido');
  return data;
}

export function saveItem(store: Storage, draft: Item) {
  const items = readItems(store);
  const item = {
    ...draft,
    name: draft.name.trim(),
    location: draft.location.trim(),
    borrowedBy: draft.borrowedBy.trim(),
  };
  if (!item.name || !item.location) throw new Error('Informe o nome e o local.');
  if (item.id && !items.some((current) => current.id === item.id))
    throw new Error('Item não encontrado.');
  const updated = item.id
    ? items.map((current) => (current.id === item.id ? item : current))
    : [{ ...item, id: items.reduce((max, current) => Math.max(max, current.id), 0) + 1 }, ...items];
  store.set(key, JSON.stringify(updated));
  return updated;
}

function normalize(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function searchItems(items: Item[], text: string) {
  const query = normalize(text.trim());
  return items.filter((item) =>
    normalize([item.name, item.location, item.borrowedBy].join(' ')).includes(query),
  );
}
