import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Droplets,
  Lightbulb,
  Minus,
  Pencil,
  Plus,
  Trash2,
  Check,
  X,
} from 'lucide-react';
import {
  DailyDiaryLog,
  DiaryEntry,
  FoodItem,
  MEAL_DEFINITIONS,
  MealId,
  MealPlan,
} from '../types/vitaltrack';
import {
  formatDateLabel,
  formatKcal,
  formatMacro,
  getTodayDateKey,
  shiftDateKey,
} from '../utils/nutrition';
import { formatQuantity, formatUnitLabel } from '../utils/shopping';
import { FoodPickerModal } from './FoodPickerModal';

interface DiarioTabProps {
  selectedDate: string;
  onChangeDate: (dateKey: string) => void;
  dailyLog: DailyDiaryLog;
  calorieGoal: number;
  onUpdateCalorieGoal: (goal: number) => void;
  onAdjustWater: (deltaMl: number) => void;
  cardapioMeals: MealPlan;
  allFoods: FoodItem[];
  onSaveDiaryEntry: (
    mealId: MealId,
    entryData: Omit<DiaryEntry, 'id'>,
    existingId?: string
  ) => void;
  onDeleteDiaryEntry: (mealId: MealId, entryId: string) => void;
  onImportMealFromCardapio: (mealId: MealId) => {
    importedCount: number;
    unmatchedCount: number;
  };
  onCreateCustomFood: (food: Omit<FoodItem, 'id' | 'isCustom'>) => FoodItem;
  onDeleteCustomFood: (foodId: string) => void;
}

const HEALTH_TIPS = [
  'Beba um copo de água ao acordar para ativar o metabolismo e facilitar a hidratação ao longo do dia.',
  'Distribua fontes de proteína nas principais refeições para manter a saciedade e preservar massa magra.',
  'Antes de repetir o prato, aguarde alguns minutos e observe os sinais naturais de saciedade.',
  'Tenha uma garrafa de água por perto durante o trabalho ou estudos para evitar confundir sede com fome.',
  'Inclua verduras e legumes variados no almoço e jantar para garantir fibras, vitaminas e minerais.',
  'Manter horários regulares para as refeições ajuda no equilíbrio da energia e no controle calórico diário.',
];

export function DiarioTab({
  selectedDate,
  onChangeDate,
  dailyLog,
  calorieGoal,
  onUpdateCalorieGoal,
  onAdjustWater,
  cardapioMeals,
  allFoods,
  onSaveDiaryEntry,
  onDeleteDiaryEntry,
  onImportMealFromCardapio,
  onCreateCustomFood,
  onDeleteCustomFood,
}: DiarioTabProps) {
  const [isEditingGoal, setIsEditingGoal] = useState(false);
  const [goalInput, setGoalInput] = useState(String(calorieGoal));
  const [goalError, setGoalError] = useState('');

  const [tipIndex, setTipIndex] = useState(0);

  const [pickerState, setPickerState] = useState<{
    open: boolean;
    mealId: MealId | null;
    mode: 'search' | 'create';
    editingEntry: DiaryEntry | null;
  }>({
    open: false,
    mealId: null,
    mode: 'search',
    editingEntry: null,
  });

  const [importFeedback, setImportFeedback] = useState<{
    mealId: MealId;
    message: string;
  } | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setTipIndex((prev) => (prev + 1) % HEALTH_TIPS.length);
    }, 8000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!importFeedback) return;
    const timer = window.setTimeout(() => setImportFeedback(null), 4500);
    return () => window.clearTimeout(timer);
  }, [importFeedback]);

  const todayKey = getTodayDateKey();
  const isToday = selectedDate === todayKey;
  const dateInfo = useMemo(() => formatDateLabel(selectedDate), [selectedDate]);

  const totals = useMemo(() => {
    let calories = 0;
    let protein = 0;
    let carbs = 0;
    let fat = 0;

    for (const def of MEAL_DEFINITIONS) {
      const entries = dailyLog.meals[def.id] ?? [];
      for (const entry of entries) {
        calories += entry.calories;
        protein += entry.protein;
        carbs += entry.carbs;
        fat += entry.fat;
      }
    }

    return {
      calories: Math.round(calories),
      protein: Math.round(protein * 10) / 10,
      carbs: Math.round(carbs * 10) / 10,
      fat: Math.round(fat * 10) / 10,
    };
  }, [dailyLog]);

  const remainingKcal = calorieGoal - totals.calories;
  const progressRatio =
    calorieGoal > 0 ? Math.min(totals.calories / calorieGoal, 1) : 0;
  const isOverGoal = remainingKcal < 0;

  function openEditGoal() {
    setGoalInput(String(calorieGoal));
    setGoalError('');
    setIsEditingGoal(true);
  }

  function handleSaveGoal(e: FormEvent) {
    e.preventDefault();
    const parsed = Number(goalInput.replace(',', '.').trim());
    if (!Number.isFinite(parsed) || parsed < 500 || parsed > 10000) {
      setGoalError('Informe uma meta entre 500 e 10.000 kcal.');
      return;
    }
    onUpdateCalorieGoal(Math.round(parsed));
    setIsEditingGoal(false);
    setGoalError('');
  }

  function handleImportClick(mealId: MealId) {
    const result = onImportMealFromCardapio(mealId);
    if (result.importedCount === 0) {
      setImportFeedback({
        mealId,
        message: 'Nenhum alimento cadastrado nesta refeição da aba Cardápio.',
      });
      return;
    }

    const baseMsg =
      result.importedCount === 1
        ? '1 alimento importado do Cardápio.'
        : `${result.importedCount} alimentos importados do Cardápio.`;
    const extraNote =
      result.unmatchedCount > 0
        ? ` (${result.unmatchedCount} sem correspondência na tabela — toque em editar para ajustar kcal.)`
        : '';

    setImportFeedback({
      mealId,
      message: `${baseMsg}${extraNote}`,
    });
  }

  return (
    <section className="space-y-5">
      {/* Navegação de datas e botão + Novo Alimento */}
      <div className="flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center justify-between gap-2 sm:justify-start">
          <button
            type="button"
            onClick={() => onChangeDate(shiftDateKey(selectedDate, -1))}
            aria-label="Dia anterior"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 text-zinc-700 transition-colors hover:bg-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="min-w-[140px] px-2 text-center sm:text-left">
            <h1 className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50">
              {dateInfo.title}
            </h1>
            <p className="text-xs capitalize text-zinc-500 dark:text-zinc-400">
              {dateInfo.subtitle}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onChangeDate(shiftDateKey(selectedDate, 1))}
            aria-label="Próximo dia"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 text-zinc-700 transition-colors hover:bg-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>

          {!isToday && (
            <button
              type="button"
              onClick={() => onChangeDate(todayKey)}
              className="ml-1 min-h-[44px] whitespace-nowrap rounded-xl px-3 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/60"
            >
              Ir para Hoje
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() =>
            setPickerState({
              open: true,
              mealId: null,
              mode: 'create',
              editingEntry: null,
            })
          }
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-zinc-200 bg-zinc-50 px-4 text-xs font-semibold text-zinc-800 transition-colors hover:border-emerald-500 hover:bg-emerald-50 hover:text-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:border-emerald-500 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-300"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Novo Alimento</span>
        </button>
      </div>

      {/* Resumo Superior: Calorias + Hidratação + Dicas */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Card de Meta Calórica e Resumo */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 lg:col-span-7 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Calorias consumidas · Meta diária
              </p>

              {isEditingGoal ? (
                <form
                  onSubmit={handleSaveGoal}
                  className="mt-2 flex flex-wrap items-center gap-2"
                >
                  <label htmlFor="calorie-goal-input" className="sr-only">
                    Nova meta calórica diária
                  </label>
                  <input
                    id="calorie-goal-input"
                    type="text"
                    inputMode="numeric"
                    value={goalInput}
                    onChange={(e) => {
                      setGoalInput(e.target.value);
                      setGoalError('');
                    }}
                    className="font-mono-num min-h-[44px] w-28 rounded-xl border border-emerald-500 bg-zinc-50 px-3 text-base font-bold text-zinc-900 focus:outline-none dark:bg-zinc-950 dark:text-zinc-100"
                    autoFocus
                  />
                  <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    kcal
                  </span>
                  <button
                    type="submit"
                    aria-label="Salvar meta calórica"
                    className="flex min-h-[44px] items-center gap-1 rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700 dark:bg-emerald-500 dark:text-zinc-950"
                  >
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span>Salvar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsEditingGoal(false)}
                    aria-label="Cancelar edição da meta"
                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-zinc-200 text-zinc-500 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                  {goalError && (
                    <p
                      role="alert"
                      className="w-full text-xs font-medium text-rose-600 dark:text-rose-400"
                    >
                      {goalError}
                    </p>
                  )}
                </form>
              ) : (
                <div className="mt-1.5 flex flex-wrap items-baseline gap-2">
                  <span className="font-mono-num text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl dark:text-zinc-50">
                    {formatKcal(totals.calories)}
                  </span>
                  <span className="text-zinc-400 dark:text-zinc-600">/</span>
                  <button
                    type="button"
                    onClick={openEditGoal}
                    title="Clique para editar sua meta calórica diária"
                    className="font-mono-num inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-2 py-1 text-lg font-semibold text-emerald-700 transition-colors hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:text-emerald-400 dark:hover:bg-emerald-950/60"
                  >
                    <span>{formatKcal(calorieGoal)} kcal</span>
                    <Pencil className="h-3.5 w-3.5 opacity-75" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>

            <div className="text-left sm:text-right">
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                {isOverGoal ? 'Acima da meta' : 'Saldo restante'}
              </p>
              <p
                className={`font-mono-num mt-0.5 text-lg font-bold ${
                  isOverGoal
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-emerald-700 dark:text-emerald-400'
                }`}
              >
                {isOverGoal
                  ? `+${formatKcal(Math.abs(remainingKcal))} kcal excedido`
                  : `${formatKcal(remainingKcal)} kcal`}
              </p>
            </div>
          </div>

          {/* Barra de progresso calórico */}
          <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
            <div
              className={`h-full rounded-full transition-transform duration-200 ${
                isOverGoal
                  ? 'bg-amber-500 dark:bg-amber-400'
                  : 'bg-emerald-600 dark:bg-emerald-500'
              }`}
              style={{
                width: '100%',
                transform: `scaleX(${progressRatio})`,
                transformOrigin: 'left',
              }}
            />
          </div>

          {/* Totais de macronutrientes sem caixas excessivas */}
          <div className="font-mono-num mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-zinc-100 pt-3.5 text-xs text-zinc-600 dark:border-zinc-800/80 dark:text-zinc-400">
            <span>
              Proteínas:{' '}
              <strong className="font-semibold text-zinc-900 dark:text-zinc-100">
                {formatMacro(totals.protein)} g
              </strong>
            </span>
            <span>
              Carboidratos:{' '}
              <strong className="font-semibold text-zinc-900 dark:text-zinc-100">
                {formatMacro(totals.carbs)} g
              </strong>
            </span>
            <span>
              Gorduras:{' '}
              <strong className="font-semibold text-zinc-900 dark:text-zinc-100">
                {formatMacro(totals.fat)} g
              </strong>
            </span>
          </div>
        </div>

        {/* Coluna direita: Contador rápido de água + Banner rotativo de dicas */}
        <div className="flex flex-col gap-4 lg:col-span-5">
          {/* Hidratação */}
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
                <Droplets className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  Água hoje
                </p>
                <p className="font-mono-num truncate text-xl font-bold text-zinc-900 dark:text-zinc-50">
                  {formatKcal(dailyLog.waterMl)} ml
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => onAdjustWater(-250)}
                disabled={dailyLog.waterMl <= 0}
                aria-label="Remover 250 ml de água"
                className="font-mono-num flex min-h-[44px] items-center gap-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>250ml</span>
              </button>
              <button
                type="button"
                onClick={() => onAdjustWater(250)}
                aria-label="Adicionar 250 ml de água"
                className="font-mono-num flex min-h-[44px] items-center gap-1 rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>250ml</span>
              </button>
            </div>
          </div>

          {/* Banner rotativo de dicas */}
          <button
            type="button"
            onClick={() =>
              setTipIndex((prev) => (prev + 1) % HEALTH_TIPS.length)
            }
            aria-label="Trocar dica de hidratação e hábitos saudáveis"
            className="flex flex-1 items-start gap-3 rounded-2xl border border-zinc-200 bg-white p-4 text-left transition-colors hover:border-emerald-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-emerald-800"
          >
            <Lightbulb
              className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                Dica de saúde · toque para próxima
              </p>
              <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
                {HEALTH_TIPS[tipIndex]}
              </p>
            </div>
          </button>
        </div>
      </div>

      {/* Blocos cronológicos das 6 refeições */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {MEAL_DEFINITIONS.map((meal) => {
          const entries = dailyLog.meals[meal.id] ?? [];
          const mealCalories = entries.reduce((sum, e) => sum + e.calories, 0);
          const cardapioCount = cardapioMeals[meal.id]?.length ?? 0;

          return (
            <article
              key={meal.id}
              className="flex flex-col rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900"
            >
              {/* Cabeçalho com subtotal de calorias */}
              <div className="flex items-center justify-between gap-3 border-b border-zinc-100 pb-3.5 dark:border-zinc-800/80">
                <div className="min-w-0">
                  <p className="font-mono-num text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    {meal.orderLabel}. Refeição
                  </p>
                  <h2 className="font-display truncate text-lg font-bold text-zinc-900 dark:text-zinc-50">
                    {meal.label} —{' '}
                    <span className="font-mono-num text-emerald-700 dark:text-emerald-400">
                      {formatKcal(mealCalories)} kcal
                    </span>
                  </h2>
                </div>
              </div>

              {/* Lista de itens lançados */}
              <div className="mt-3 flex-1">
                {entries.length === 0 ? (
                  <p className="py-4 text-xs text-zinc-500 dark:text-zinc-400">
                    Nenhum alimento registrado nesta refeição.
                  </p>
                ) : (
                  <ul className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                    {entries.map((entry) => (
                      <li
                        key={entry.id}
                        className="flex items-center justify-between gap-2 py-2.5"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                              {entry.name}
                            </p>
                            <span className="font-mono-num shrink-0 text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                              {formatKcal(entry.calories)} kcal
                            </span>
                          </div>
                          <p className="font-mono-num text-xs text-zinc-500 dark:text-zinc-400">
                            {formatQuantity(entry.quantity)}{' '}
                            {formatUnitLabel(entry.unit, entry.quantity)}
                            {entry.unmatchedFromCardapio
                              ? ' · Ajuste as kcal ao editar'
                              : ` · P ${formatMacro(entry.protein)}g · C ${formatMacro(entry.carbs)}g · G ${formatMacro(entry.fat)}g`}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center">
                          <button
                            type="button"
                            onClick={() =>
                              setPickerState({
                                open: true,
                                mealId: meal.id,
                                mode: 'search',
                                editingEntry: entry,
                              })
                            }
                            aria-label={`Editar ${entry.name}`}
                            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:text-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onDeleteDiaryEntry(meal.id, entry.id)
                            }
                            aria-label={`Excluir ${entry.name}`}
                            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:text-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-rose-400"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Feedback de importação do Cardápio */}
              {importFeedback?.mealId === meal.id && (
                <p
                  role="status"
                  className="mt-2 text-xs font-medium text-emerald-700 dark:text-emerald-400"
                >
                  {importFeedback.message}
                </p>
              )}

              {/* Ações da refeição */}
              <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-zinc-100 pt-3.5 dark:border-zinc-800/80">
                <button
                  type="button"
                  onClick={() =>
                    setPickerState({
                      open: true,
                      mealId: meal.id,
                      mode: 'search',
                      editingEntry: null,
                    })
                  }
                  className="flex min-h-[44px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-emerald-600 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
                >
                  <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Registrar o que comi</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleImportClick(meal.id)}
                  title={
                    cardapioCount > 0
                      ? `Importar ${cardapioCount} item(ns) desta refeição do Cardápio`
                      : 'Nenhum item nesta refeição do Cardápio'
                  }
                  className="flex min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-xs font-semibold text-zinc-700 transition-colors hover:border-emerald-500 hover:bg-emerald-50 hover:text-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:border-emerald-500 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-300"
                >
                  <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Importar do meu Cardápio</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Modal de busca / cálculo / cadastro */}
      {pickerState.open && (
        <FoodPickerModal
          mealId={pickerState.mealId}
          initialMode={pickerState.mode}
          editingEntry={pickerState.editingEntry}
          allFoods={allFoods}
          onClose={() =>
            setPickerState((prev) => ({ ...prev, open: false }))
          }
          onConfirmEntry={(mealId, entryData, existingId) => {
            onSaveDiaryEntry(mealId, entryData, existingId);
            setPickerState((prev) => ({ ...prev, open: false }));
          }}
          onCreateCustomFood={onCreateCustomFood}
          onDeleteCustomFood={onDeleteCustomFood}
        />
      )}
    </section>
  );
}
