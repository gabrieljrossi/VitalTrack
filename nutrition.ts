import { DiaryEntry, FoodItem, Ingredient, UnitType } from '../types/vitaltrack';
import { normalizeFoodName } from './shopping';

export interface NutritionResult {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export function getTodayDateKey(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);
  const year = dt.getFullYear();
  const month = String(dt.getMonth() + 1).padStart(2, '0');
  const day = String(dt.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDateLabel(dateKey: string): {
  title: string;
  subtitle: string;
} {
  const todayKey = getTodayDateKey();
  const yesterdayKey = shiftDateKey(todayKey, -1);
  const tomorrowKey = shiftDateKey(todayKey, 1);

  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);

  const formatted = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  }).format(dt);

  if (dateKey === todayKey) {
    return { title: 'Hoje', subtitle: formatted };
  }
  if (dateKey === yesterdayKey) {
    return { title: 'Ontem', subtitle: formatted };
  }
  if (dateKey === tomorrowKey) {
    return { title: 'Amanhã', subtitle: formatted };
  }

  return {
    title: new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: 'long',
    }).format(dt),
    subtitle: new Intl.DateTimeFormat('pt-BR', {
      weekday: 'long',
      year: 'numeric',
    }).format(dt),
  };
}

export function formatKcal(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    maximumFractionDigits: 0,
  }).format(Math.round(value));
}

export function formatMacro(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 1,
  }).format(Math.round(value * 10) / 10);
}

export function calculateNutritionForFood(
  food: FoodItem,
  quantity: number,
  unit: UnitType
): NutritionResult {
  if (!Number.isFinite(quantity) || quantity <= 0) {
    return { calories: 0, protein: 0, carbs: 0, fat: 0 };
  }

  let effectiveQuantity = quantity;

  if (food.baseUnit === 'unidade' && (unit === 'g' || unit === 'ml')) {
    const unitWeight = food.unitEquivalentGrams ?? 50;
    effectiveQuantity = quantity / unitWeight;
  } else if (
    (food.baseUnit === 'g' || food.baseUnit === 'ml') &&
    unit === 'unidade' &&
    food.unitEquivalentGrams
  ) {
    effectiveQuantity = quantity * food.unitEquivalentGrams;
  } else if (unit === 'colher' && (food.baseUnit === 'g' || food.baseUnit === 'ml')) {
    // 1 colher de sopa média ~ 15 g ou 15 ml
    effectiveQuantity = quantity * 15;
  } else if (unit === 'colher' && food.baseUnit === 'unidade') {
    effectiveQuantity = quantity * 0.3;
  }

  const factor = effectiveQuantity / food.baseAmount;

  return {
    calories: Math.round(food.calories * factor),
    protein: Math.round(food.protein * factor * 10) / 10,
    carbs: Math.round(food.carbs * factor * 10) / 10,
    fat: Math.round(food.fat * factor * 10) / 10,
  };
}

export function searchFoods(foods: FoodItem[], query: string): FoodItem[] {
  const clean = normalizeFoodName(query);
  if (!clean) return foods;

  const tokens = clean.split(' ').filter(Boolean);

  return foods
    .filter((food) => {
      const target = normalizeFoodName(`${food.name} ${food.category}`);
      return tokens.every((token) => target.includes(token));
    })
    .sort((a, b) => {
      const aNorm = normalizeFoodName(a.name);
      const bNorm = normalizeFoodName(b.name);
      const aStarts = aNorm.startsWith(clean) ? 0 : 1;
      const bStarts = bNorm.startsWith(clean) ? 0 : 1;
      if (aStarts !== bStarts) return aStarts - bStarts;
      return a.name.localeCompare(b.name, 'pt-BR');
    });
}

export function findBestFoodMatch(
  ingredientName: string,
  allFoods: FoodItem[]
): FoodItem | null {
  const needle = normalizeFoodName(ingredientName);
  if (!needle) return null;

  // 1. Correspondência exata
  const exact = allFoods.find((f) => normalizeFoodName(f.name) === needle);
  if (exact) return exact;

  // 2. O alimento da tabela contém o termo completo ou vice-versa
  const substringMatch = allFoods.find((f) => {
    const hay = normalizeFoodName(f.name);
    return hay.includes(needle) || needle.includes(hay);
  });
  if (substringMatch) return substringMatch;

  // 3. Correspondência por todas as palavras principais (>= 3 letras)
  const words = needle.split(' ').filter((w) => w.length >= 3);
  if (words.length > 0) {
    let bestFood: FoodItem | null = null;
    let bestScore = 0;

    for (const food of allFoods) {
      const hay = normalizeFoodName(food.name);
      const hits = words.filter((w) => hay.includes(w)).length;
      if (hits > bestScore) {
        bestScore = hits;
        bestFood = food;
      }
    }

    if (bestScore > 0 && bestScore >= Math.ceil(words.length / 2)) {
      return bestFood;
    }
  }

  return null;
}

export function convertIngredientToDiaryEntry(
  ingredient: Ingredient,
  allFoods: FoodItem[],
  entryId: string
): DiaryEntry {
  const matched = findBestFoodMatch(ingredient.name, allFoods);

  if (!matched) {
    return {
      id: entryId,
      foodId: null,
      name: ingredient.name,
      quantity: ingredient.quantity,
      unit: ingredient.unit,
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      unmatchedFromCardapio: true,
    };
  }

  const nutrition = calculateNutritionForFood(
    matched,
    ingredient.quantity,
    ingredient.unit
  );

  return {
    id: entryId,
    foodId: matched.id,
    name: ingredient.name,
    quantity: ingredient.quantity,
    unit: ingredient.unit,
    calories: nutrition.calories,
    protein: nutrition.protein,
    carbs: nutrition.carbs,
    fat: nutrition.fat,
    unmatchedFromCardapio: false,
  };
}
