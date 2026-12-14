import {
  BloodPressureClassification,
  BloodPressureRecord,
  DailyDiaryLog,
  DiaryByDate,
  FoodItem,
  GpsActivityRecord,
  HealthProfile,
  MEAL_DEFINITIONS,
  MealPlan,
  MenstrualPeriodRecord,
  MenstrualSettings,
  PhotoRecord,
  ShoppingItem,
  ShoppingPeriod,
  TabId,
  ThemeMode,
  WeightRecord,
  WorkoutHistoryRecord,
  WorkoutSheet,
} from '../types/vitaltrack';

const STORAGE_KEYS = {
  MEALS: 'vitaltrack_meals_v1',
  SHOPPING_CHECKED: 'vitaltrack_shopping_checked_v1',
  SHOPPING_EXTRAS: 'vitaltrack_shopping_extras_v1',
  SHOPPING_PERIOD: 'vitaltrack_shopping_period_v1',
  THEME: 'vitaltrack_theme_v1',
  ACTIVE_TAB: 'vitaltrack_active_tab_v1',
  CALORIE_GOAL: 'vitaltrack_calorie_goal_v1',
  CUSTOM_FOODS: 'vitaltrack_custom_foods_v1',
  DIARY_BY_DATE: 'vitaltrack_diary_v1',
  GPS_HISTORY: 'vitaltrack_gps_history_v1',
  WORKOUT_SHEETS: 'vitaltrack_workout_sheets_v1',
  WORKOUT_HISTORY: 'vitaltrack_workout_history_v1',
  HEALTH_PROFILE: 'vitaltrack_health_profile_v1',
  WEIGHT_RECORDS: 'vitaltrack_weight_records_v1',
  PHOTO_RECORDS: 'vitaltrack_photo_records_v1',
  BP_RECORDS: 'vitaltrack_bp_records_v1',
  MENSTRUAL_SETTINGS: 'vitaltrack_menstrual_settings_v1',
  MENSTRUAL_PERIODS: 'vitaltrack_menstrual_periods_v1',
} as const;

export function createEmptyMealPlan(): MealPlan {
  return {
    cafe_manha: [],
    lanche_manha: [],
    almoco: [],
    lanche_tarde: [],
    jantar: [],
    ceia: [],
  };
}

export function createEmptyDailyLog(date: string): DailyDiaryLog {
  return {
    date,
    waterMl: 0,
    meals: {
      cafe_manha: [],
      lanche_manha: [],
      almoco: [],
      lanche_tarde: [],
      jantar: [],
      ceia: [],
    },
  };
}

export function loadMealPlan(): MealPlan {
  const empty = createEmptyMealPlan();
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.MEALS);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<MealPlan>;
    const hydrated = createEmptyMealPlan();
    for (const def of MEAL_DEFINITIONS) {
      const list = parsed?.[def.id];
      if (Array.isArray(list)) {
        hydrated[def.id] = list.filter(
          (item) =>
            item &&
            typeof item.id === 'string' &&
            typeof item.name === 'string' &&
            typeof item.quantity === 'number' &&
            Number.isFinite(item.quantity) &&
            item.quantity > 0 &&
            ['g', 'ml', 'unidade', 'colher'].includes(item.unit)
        );
      }
    }
    return hydrated;
  } catch {
    return empty;
  }
}

export function saveMealPlan(meals: MealPlan): void {
  try {
    localStorage.setItem(STORAGE_KEYS.MEALS, JSON.stringify(meals));
  } catch {
    // Ignore
  }
}

export function loadCheckedMap(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SHOPPING_CHECKED);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveCheckedMap(map: Record<string, boolean>): void {
  try {
    localStorage.setItem(STORAGE_KEYS.SHOPPING_CHECKED, JSON.stringify(map));
  } catch {
    // Ignore
  }
}

export function loadExtraShoppingItems(): ShoppingItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SHOPPING_EXTRAS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item) =>
        item &&
        typeof item.key === 'string' &&
        typeof item.name === 'string' &&
        typeof item.checked === 'boolean'
    );
  } catch {
    return [];
  }
}

export function saveExtraShoppingItems(items: ShoppingItem[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.SHOPPING_EXTRAS, JSON.stringify(items));
  } catch {
    // Ignore
  }
}

export function loadShoppingPeriod(): ShoppingPeriod {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SHOPPING_PERIOD);
    return raw === '30' ? 30 : 7;
  } catch {
    return 7;
  }
}

export function saveShoppingPeriod(period: ShoppingPeriod): void {
  try {
    localStorage.setItem(STORAGE_KEYS.SHOPPING_PERIOD, String(period));
  } catch {
    // Ignore
  }
}

export function loadTheme(): ThemeMode {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.THEME);
    if (raw === 'dark' || raw === 'light') return raw;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-color-scheme: dark)').matches
    ) {
      return 'dark';
    }
    return 'light';
  } catch {
    return 'light';
  }
}

export function saveTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
  } catch {
    // Ignore
  }
}

export function loadActiveTab(): TabId {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ACTIVE_TAB);
    if (
      raw === 'inicio' ||
      raw === 'cardapio' ||
      raw === 'diario' ||
      raw === 'treino' ||
      raw === 'saude'
    ) {
      return raw;
    }
    return 'inicio';
  } catch {
    return 'inicio';
  }
}

export function saveActiveTab(tab: TabId): void {
  try {
    localStorage.setItem(STORAGE_KEYS.ACTIVE_TAB, tab);
  } catch {
    // Ignore
  }
}

export function loadCalorieGoal(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CALORIE_GOAL);
    if (!raw) return 2000;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : 2000;
  } catch {
    return 2000;
  }
}

export function saveCalorieGoal(goal: number): void {
  try {
    localStorage.setItem(STORAGE_KEYS.CALORIE_GOAL, String(Math.round(goal)));
  } catch {
    // Ignore
  }
}

export function loadCustomFoods(): FoodItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CUSTOM_FOODS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item) =>
        item &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        typeof item.baseAmount === 'number' &&
        item.baseAmount > 0 &&
        ['g', 'ml', 'unidade'].includes(item.baseUnit) &&
        typeof item.calories === 'number'
    );
  } catch {
    return [];
  }
}

export function saveCustomFoods(foods: FoodItem[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.CUSTOM_FOODS, JSON.stringify(foods));
  } catch {
    // Ignore
  }
}

export function loadDiaryByDate(): DiaryByDate {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.DIARY_BY_DATE);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};

    const result: DiaryByDate = {};
    for (const [dateKey, value] of Object.entries(parsed)) {
      if (!value || typeof value !== 'object') continue;
      const log = value as Partial<DailyDiaryLog>;
      const base = createEmptyDailyLog(dateKey);
      base.waterMl =
        typeof log.waterMl === 'number' && log.waterMl >= 0 ? log.waterMl : 0;

      for (const def of MEAL_DEFINITIONS) {
        const mealEntries = log.meals?.[def.id];
        if (Array.isArray(mealEntries)) {
          base.meals[def.id] = mealEntries.filter(
            (entry) =>
              entry &&
              typeof entry.id === 'string' &&
              typeof entry.name === 'string' &&
              typeof entry.quantity === 'number' &&
              entry.quantity > 0
          );
        }
      }

      result[dateKey] = base;
    }
    return result;
  } catch {
    return {};
  }
}

export function saveDiaryByDate(diary: DiaryByDate): void {
  try {
    localStorage.setItem(STORAGE_KEYS.DIARY_BY_DATE, JSON.stringify(diary));
  } catch {
    // Ignore
  }
}

export function loadGpsHistory(): GpsActivityRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.GPS_HISTORY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item) =>
        item &&
        typeof item.id === 'string' &&
        ['caminhada', 'corrida', 'ciclismo'].includes(item.modality) &&
        typeof item.durationSec === 'number' &&
        typeof item.distanceKm === 'number'
    );
  } catch {
    return [];
  }
}

export function saveGpsHistory(records: GpsActivityRecord[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.GPS_HISTORY, JSON.stringify(records));
  } catch {
    // Ignore
  }
}

export function loadWorkoutSheets(): WorkoutSheet[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.WORKOUT_SHEETS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (sheet) =>
        sheet &&
        typeof sheet.id === 'string' &&
        typeof sheet.name === 'string' &&
        Array.isArray(sheet.exercises)
    );
  } catch {
    return [];
  }
}

export function saveWorkoutSheets(sheets: WorkoutSheet[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.WORKOUT_SHEETS, JSON.stringify(sheets));
  } catch {
    // Ignore
  }
}

export function loadWorkoutHistory(): WorkoutHistoryRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.WORKOUT_HISTORY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item) =>
        item &&
        typeof item.id === 'string' &&
        typeof item.sheetName === 'string' &&
        typeof item.dateIso === 'string'
    );
  } catch {
    return [];
  }
}

export function saveWorkoutHistory(records: WorkoutHistoryRecord[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.WORKOUT_HISTORY, JSON.stringify(records));
  } catch {
    // Ignore
  }
}

// Saúde (Etapa 4)
export function loadHealthProfile(): HealthProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.HEALTH_PROFILE);
    if (!raw) return { heightCm: 170, initialWeightKg: 75, targetWeightKg: 70 };
    const parsed = JSON.parse(raw);
    return {
      heightCm: Number(parsed?.heightCm) || 170,
      initialWeightKg: Number(parsed?.initialWeightKg) || 75,
      targetWeightKg: Number(parsed?.targetWeightKg) || 70,
    };
  } catch {
    return { heightCm: 170, initialWeightKg: 75, targetWeightKg: 70 };
  }
}

export function saveHealthProfile(profile: HealthProfile): void {
  try {
    localStorage.setItem(STORAGE_KEYS.HEALTH_PROFILE, JSON.stringify(profile));
  } catch {
    // Ignore
  }
}

export function loadWeightRecords(): WeightRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.WEIGHT_RECORDS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item) =>
        item &&
        typeof item.id === 'string' &&
        typeof item.dateIso === 'string' &&
        typeof item.weightKg === 'number'
    );
  } catch {
    return [];
  }
}

export function saveWeightRecords(records: WeightRecord[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.WEIGHT_RECORDS, JSON.stringify(records));
  } catch {
    // Ignore
  }
}

export function loadPhotoRecords(): PhotoRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PHOTO_RECORDS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item) =>
        item &&
        typeof item.id === 'string' &&
        typeof item.dateIso === 'string' &&
        typeof item.photoDataUrl === 'string'
    );
  } catch {
    return [];
  }
}

export function savePhotoRecords(records: PhotoRecord[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.PHOTO_RECORDS, JSON.stringify(records));
  } catch {
    // Ignore
  }
}

export function loadBloodPressureRecords(): BloodPressureRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.BP_RECORDS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item) =>
        item &&
        typeof item.id === 'string' &&
        typeof item.systolic === 'number' &&
        typeof item.diastolic === 'number'
    );
  } catch {
    return [];
  }
}

export function saveBloodPressureRecords(records: BloodPressureRecord[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.BP_RECORDS, JSON.stringify(records));
  } catch {
    // Ignore
  }
}

export function classifyBloodPressure(
  systolic: number,
  diastolic: number
): BloodPressureClassification {
  if (systolic >= 140 || diastolic >= 90) {
    return 'Hipertensão Estágio 2';
  }
  if ((systolic >= 130 && systolic <= 139) || (diastolic >= 80 && diastolic <= 89)) {
    return 'Hipertensão Estágio 1';
  }
  if ((systolic >= 120 && systolic <= 129) && diastolic < 80) {
    return 'Elevada';
  }
  return 'Normal';
}

export function loadMenstrualSettings(): MenstrualSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.MENSTRUAL_SETTINGS);
    if (!raw) return { enabled: false, cycleLengthDays: 28, periodLengthDays: 5 };
    const parsed = JSON.parse(raw);
    return {
      enabled: Boolean(parsed?.enabled),
      cycleLengthDays: Number(parsed?.cycleLengthDays) || 28,
      periodLengthDays: Number(parsed?.periodLengthDays) || 5,
    };
  } catch {
    return { enabled: false, cycleLengthDays: 28, periodLengthDays: 5 };
  }
}

export function saveMenstrualSettings(settings: MenstrualSettings): void {
  try {
    localStorage.setItem(
      STORAGE_KEYS.MENSTRUAL_SETTINGS,
      JSON.stringify(settings)
    );
  } catch {
    // Ignore
  }
}

export function loadMenstrualPeriods(): MenstrualPeriodRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.MENSTRUAL_PERIODS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item) =>
        item &&
        typeof item.id === 'string' &&
        typeof item.startIso === 'string'
    );
  } catch {
    return [];
  }
}

export function saveMenstrualPeriods(records: MenstrualPeriodRecord[]): void {
  try {
    localStorage.setItem(
      STORAGE_KEYS.MENSTRUAL_PERIODS,
      JSON.stringify(records)
    );
  } catch {
    // Ignore
  }
}

/**
 * Comprime imagem via Canvas para largura máx 600px em JPEG (qualidade 0.8)
 * evitando estouro do localStorage.
 */
export async function compressImageFileToDataUrl(
  file: File,
  maxWidth = 600,
  quality = 0.8
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.onerror = reject;
      img.src = e.target?.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
