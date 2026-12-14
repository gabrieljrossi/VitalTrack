import {
  MEAL_DEFINITIONS,
  MealPlan,
  ShoppingItem,
  ShoppingPeriod,
  UnitType,
} from '../types/vitaltrack';

export function normalizeFoodName(name: string): string {
  return name
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function buildIngredientGroupKey(name: string, unit: UnitType): string {
  return `${normalizeFoodName(name)}__${unit}`;
}

export function formatQuantity(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(rounded);
}

export function formatUnitLabel(unit: UnitType, quantity: number): string {
  if (unit === 'g' || unit === 'ml') return unit;
  if (unit === 'unidade') {
    return quantity === 1 ? 'unidade' : 'unidades';
  }
  if (unit === 'colher') {
    return quantity === 1 ? 'colher' : 'colheres';
  }
  return unit;
}

export function generateShoppingList(
  meals: MealPlan,
  period: ShoppingPeriod,
  checkedMap: Record<string, boolean>
): ShoppingItem[] {
  const grouped = new Map<
    string,
    {
      key: string;
      name: string;
      dailyQuantity: number;
      unit: UnitType;
      sourcesCount: number;
    }
  >();

  for (const mealDef of MEAL_DEFINITIONS) {
    const items = meals[mealDef.id] ?? [];
    for (const item of items) {
      const cleanName = item.name.trim().replace(/\s+/g, ' ');
      if (!cleanName || item.quantity <= 0) continue;

      const key = buildIngredientGroupKey(cleanName, item.unit);
      const existing = grouped.get(key);
      if (existing) {
        existing.dailyQuantity += item.quantity;
        existing.sourcesCount += 1;
      } else {
        grouped.set(key, {
          key,
          name: cleanName,
          dailyQuantity: item.quantity,
          unit: item.unit,
          sourcesCount: 1,
        });
      }
    }
  }

  return Array.from(grouped.values())
    .map((entry) => ({
      key: entry.key,
      name: entry.name,
      quantity: Math.round(entry.dailyQuantity * period * 100) / 100,
      unit: entry.unit,
      checked: Boolean(checkedMap[entry.key]),
      isExtra: false,
      sourcesCount: entry.sourcesCount,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}
