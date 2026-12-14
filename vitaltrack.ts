export type TabId = 'inicio' | 'cardapio' | 'diario' | 'treino' | 'saude';

export type ThemeMode = 'light' | 'dark';

export type UnitType = 'g' | 'ml' | 'unidade' | 'colher';

export type FoodBaseUnit = 'g' | 'ml' | 'unidade';

export type MealId =
  | 'cafe_manha'
  | 'lanche_manha'
  | 'almoco'
  | 'lanche_tarde'
  | 'jantar'
  | 'ceia';

export interface MealDefinition {
  id: MealId;
  label: string;
  orderLabel: string;
  placeholderHint: string;
}

export interface Ingredient {
  id: string;
  name: string;
  quantity: number;
  unit: UnitType;
}

export type MealPlan = Record<MealId, Ingredient[]>;

export type ShoppingPeriod = 7 | 30;

export interface ShoppingItem {
  key: string;
  name: string;
  quantity: number | null;
  unit: UnitType | null;
  checked: boolean;
  isExtra: boolean;
  sourcesCount?: number;
}

export interface FoodItem {
  id: string;
  name: string;
  category: string;
  baseAmount: number;
  baseUnit: FoodBaseUnit;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  unitEquivalentGrams?: number;
  isCustom?: boolean;
}

export interface DiaryEntry {
  id: string;
  foodId: string | null;
  name: string;
  quantity: number;
  unit: UnitType;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  unmatchedFromCardapio?: boolean;
}

export type DiaryMealsLog = Record<MealId, DiaryEntry[]>;

export interface DailyDiaryLog {
  date: string;
  waterMl: number;
  meals: DiaryMealsLog;
}

export type DiaryByDate = Record<string, DailyDiaryLog>;

export type TreinoSubTab = 'gps' | 'exercicios';

export type GpsModality = 'caminhada' | 'corrida' | 'ciclismo';

export interface GpsCoord {
  lat: number;
  lng: number;
  timestamp: number;
}

export interface GpsActivityRecord {
  id: string;
  modality: GpsModality;
  dateIso: string;
  durationSec: number;
  distanceKm: number;
  avgSpeedKmh: number;
  paceMinPerKm: number | null;
  calories: number;
  isSimulated: boolean;
}

export interface WorkoutExercise {
  id: string;
  name: string;
  sets: number;
  reps: string;
  weightKg: number;
}

export interface WorkoutSheet {
  id: string;
  name: string;
  exercises: WorkoutExercise[];
}

export interface WorkoutHistoryRecord {
  id: string;
  sheetId: string;
  sheetName: string;
  dateIso: string;
  durationSec: number;
  completedSets: number;
  totalSets: number;
}

export type HealthSubTab = 'peso_fotos' | 'pressao' | 'ciclo';

export interface HealthProfile {
  heightCm: number;
  initialWeightKg: number;
  targetWeightKg: number;
}

export interface WeightRecord {
  id: string;
  dateIso: string;
  weightKg: number;
}

export interface PhotoRecord {
  id: string;
  dateIso: string;
  weightKg: number | null;
  photoDataUrl: string;
  notes?: string;
}

export type BloodPressureClassification =
  | 'Normal'
  | 'Elevada'
  | 'Hipertensão Estágio 1'
  | 'Hipertensão Estágio 2';

export interface BloodPressureRecord {
  id: string;
  dateIso: string;
  systolic: number;
  diastolic: number;
  bpm?: number;
  observation?: string;
  classification: BloodPressureClassification;
}

export interface MenstrualPeriodRecord {
  id: string;
  startIso: string;
  endIso?: string;
  notes?: string;
}

export interface MenstrualSettings {
  enabled: boolean;
  cycleLengthDays: number;
  periodLengthDays: number;
}

export const MEAL_DEFINITIONS: MealDefinition[] = [
  {
    id: 'cafe_manha',
    label: 'Café da Manhã',
    orderLabel: '01',
    placeholderHint: 'Ex: Ovo cozido, aveia, mamão...',
  },
  {
    id: 'lanche_manha',
    label: 'Lanche da Manhã',
    orderLabel: '02',
    placeholderHint: 'Ex: Iogurte natural, banana, castanhas...',
  },
  {
    id: 'almoco',
    label: 'Almoço',
    orderLabel: '03',
    placeholderHint: 'Ex: Arroz integral, peito de frango, brócolis...',
  },
  {
    id: 'lanche_tarde',
    label: 'Lanche da Tarde',
    orderLabel: '04',
    placeholderHint: 'Ex: Pão integral, queijo cottage, maçã...',
  },
  {
    id: 'jantar',
    label: 'Jantar',
    orderLabel: '05',
    placeholderHint: 'Ex: Filé de tilápia, batata doce, salada...',
  },
  {
    id: 'ceia',
    label: 'Ceia',
    orderLabel: '06',
    placeholderHint: 'Ex: Chá de camomila, pasta de amendoim...',
  },
];

export const UNIT_OPTIONS: { value: UnitType; label: string }[] = [
  { value: 'g', label: 'g' },
  { value: 'ml', label: 'ml' },
  { value: 'unidade', label: 'unidade' },
  { value: 'colher', label: 'colher' },
];

export const FOOD_BASE_UNIT_OPTIONS: { value: FoodBaseUnit; label: string }[] =
  [
    { value: 'g', label: 'g (gramas)' },
    { value: 'ml', label: 'ml (mililitros)' },
    { value: 'unidade', label: 'unidade' },
  ];

export const GPS_MODALITY_OPTIONS: {
  id: GpsModality;
  label: string;
  simSpeedKmh: number;
}[] = [
  { id: 'caminhada', label: 'Caminhada', simSpeedKmh: 5.4 },
  { id: 'corrida', label: 'Corrida', simSpeedKmh: 10.2 },
  { id: 'ciclismo', label: 'Ciclismo', simSpeedKmh: 21.0 },
];
