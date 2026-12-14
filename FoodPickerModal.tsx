import { FormEvent, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  DiaryEntry,
  FOOD_BASE_UNIT_OPTIONS,
  FoodBaseUnit,
  FoodItem,
  MealId,
  MEAL_DEFINITIONS,
  UnitType,
} from '../types/vitaltrack';
import {
  calculateNutritionForFood,
  formatKcal,
  formatMacro,
  searchFoods,
} from '../utils/nutrition';
import { formatQuantity, formatUnitLabel } from '../utils/shopping';

interface FoodPickerModalProps {
  mealId: MealId | null;
  initialMode?: 'search' | 'create';
  editingEntry?: DiaryEntry | null;
  allFoods: FoodItem[];
  onClose: () => void;
  onConfirmEntry: (
    mealId: MealId,
    entryData: Omit<DiaryEntry, 'id'>,
    existingId?: string
  ) => void;
  onCreateCustomFood: (food: Omit<FoodItem, 'id' | 'isCustom'>) => FoodItem;
  onDeleteCustomFood: (foodId: string) => void;
}

type ModalView = 'search' | 'configure' | 'create';

function getAllowedUnitsForFood(food: FoodItem): UnitType[] {
  if (food.baseUnit === 'unidade') {
    return food.unitEquivalentGrams ? ['unidade', 'g'] : ['unidade'];
  }
  if (food.baseUnit === 'ml') {
    return ['ml', 'colher'];
  }
  return ['g', 'colher'];
}

export function FoodPickerModal({
  mealId,
  initialMode = 'search',
  editingEntry = null,
  allFoods,
  onClose,
  onConfirmEntry,
  onCreateCustomFood,
  onDeleteCustomFood,
}: FoodPickerModalProps) {
  const initialFood = useMemo(() => {
    if (!editingEntry?.foodId) return null;
    return allFoods.find((f) => f.id === editingEntry.foodId) ?? null;
  }, [editingEntry, allFoods]);

  const [view, setView] = useState<ModalView>(() => {
    if (editingEntry) return 'configure';
    return initialMode;
  });

  const [query, setQuery] = useState('');
  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(initialFood);

  // Estado de configuração de quantidade (para registro ou edição)
  const [consumedQty, setConsumedQty] = useState<string>(() => {
    if (editingEntry) return String(editingEntry.quantity).replace('.', ',');
    return '';
  });
  const [consumedUnit, setConsumedUnit] = useState<UnitType>(() => {
    if (editingEntry) return editingEntry.unit;
    return 'g';
  });
  const [manualName, setManualName] = useState<string>(
    editingEntry?.name ?? ''
  );
  const [manualKcal, setManualKcal] = useState<string>(
    editingEntry ? String(editingEntry.calories) : '0'
  );
  const [configureError, setConfigureError] = useState('');

  // Estado de criação de alimento personalizado
  const [newName, setNewName] = useState('');
  const [newBaseAmount, setNewBaseAmount] = useState('100');
  const [newBaseUnit, setNewBaseUnit] = useState<FoodBaseUnit>('g');
  const [newCalories, setNewCalories] = useState('');
  const [newProtein, setNewProtein] = useState('');
  const [newCarbs, setNewCarbs] = useState('');
  const [newFat, setNewFat] = useState('');
  const [createError, setCreateError] = useState('');

  const mealLabel =
    MEAL_DEFINITIONS.find((m) => m.id === mealId)?.label ?? 'Refeição';

  const filteredFoods = useMemo(
    () => searchFoods(allFoods, query),
    [allFoods, query]
  );

  const parsedQty = Number(consumedQty.replace(',', '.').trim());
  const validQty = Number.isFinite(parsedQty) && parsedQty > 0 ? parsedQty : 0;

  const liveNutrition = useMemo(() => {
    if (!selectedFood) {
      const kcalNum = Number(manualKcal.replace(',', '.').trim());
      return {
        calories: Number.isFinite(kcalNum) && kcalNum >= 0 ? Math.round(kcalNum) : 0,
        protein: editingEntry?.protein ?? 0,
        carbs: editingEntry?.carbs ?? 0,
        fat: editingEntry?.fat ?? 0,
      };
    }
    return calculateNutritionForFood(selectedFood, validQty, consumedUnit);
  }, [selectedFood, validQty, consumedUnit, manualKcal, editingEntry]);

  function handleSelectFood(food: FoodItem) {
    setSelectedFood(food);
    setConsumedQty(String(food.baseAmount));
    setConsumedUnit(food.baseUnit);
    setConfigureError('');
    setView('configure');
  }

  function handleConfirm(e: FormEvent) {
    e.preventDefault();
    if (!mealId) return;

    if (!Number.isFinite(parsedQty) || parsedQty <= 0) {
      setConfigureError('Informe uma quantidade maior que zero.');
      return;
    }

    const roundedQty = Math.round(parsedQty * 100) / 100;

    if (selectedFood) {
      const nutrition = calculateNutritionForFood(
        selectedFood,
        roundedQty,
        consumedUnit
      );
      onConfirmEntry(
        mealId,
        {
          foodId: selectedFood.id,
          name: selectedFood.name,
          quantity: roundedQty,
          unit: consumedUnit,
          calories: nutrition.calories,
          protein: nutrition.protein,
          carbs: nutrition.carbs,
          fat: nutrition.fat,
          unmatchedFromCardapio: false,
        },
        editingEntry?.id
      );
      return;
    }

    const cleanManualName = manualName.trim().replace(/\s+/g, ' ');
    const parsedManualKcal = Number(manualKcal.replace(',', '.').trim());
    if (!cleanManualName) {
      setConfigureError('Informe o nome do alimento.');
      return;
    }
    if (!Number.isFinite(parsedManualKcal) || parsedManualKcal < 0) {
      setConfigureError('Informe um valor válido de calorias.');
      return;
    }

    onConfirmEntry(
      mealId,
      {
        foodId: null,
        name: cleanManualName,
        quantity: roundedQty,
        unit: consumedUnit,
        calories: Math.round(parsedManualKcal),
        protein: editingEntry?.protein ?? 0,
        carbs: editingEntry?.carbs ?? 0,
        fat: editingEntry?.fat ?? 0,
        unmatchedFromCardapio: true,
      },
      editingEntry?.id
    );
  }

  function handleCreateFoodSubmit(e: FormEvent) {
    e.preventDefault();
    const cleanName = newName.trim().replace(/\s+/g, ' ');
    const baseAmt = Number(newBaseAmount.replace(',', '.').trim());
    const kcal = Number(newCalories.replace(',', '.').trim());
    const prot = newProtein.trim()
      ? Number(newProtein.replace(',', '.').trim())
      : 0;
    const carb = newCarbs.trim()
      ? Number(newCarbs.replace(',', '.').trim())
      : 0;
    const fatVal = newFat.trim() ? Number(newFat.replace(',', '.').trim()) : 0;

    if (!cleanName) {
      setCreateError('Informe o nome do alimento.');
      return;
    }
    if (!Number.isFinite(baseAmt) || baseAmt <= 0) {
      setCreateError('Informe uma porção base maior que zero.');
      return;
    }
    if (!Number.isFinite(kcal) || kcal < 0) {
      setCreateError('Informe as calorias da porção.');
      return;
    }
    if (
      !Number.isFinite(prot) ||
      prot < 0 ||
      !Number.isFinite(carb) ||
      carb < 0 ||
      !Number.isFinite(fatVal) ||
      fatVal < 0
    ) {
      setCreateError('Proteínas, carboidratos e gorduras devem ser positivos.');
      return;
    }

    const created = onCreateCustomFood({
      name: cleanName,
      category: 'Personalizado',
      baseAmount: Math.round(baseAmt * 100) / 100,
      baseUnit: newBaseUnit,
      calories: Math.round(kcal),
      protein: Math.round(prot * 10) / 10,
      carbs: Math.round(carb * 10) / 10,
      fat: Math.round(fatVal * 10) / 10,
    });

    if (mealId) {
      handleSelectFood(created);
    } else {
      onClose();
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={
        view === 'create'
          ? 'Cadastrar novo alimento'
          : `Registrar alimento em ${mealLabel}`
      }
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-zinc-200 bg-white shadow-xl sm:rounded-2xl dark:border-zinc-800 dark:bg-zinc-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Alça mobile */}
        <div className="pt-2.5 sm:hidden" aria-hidden="true">
          <div className="mx-auto h-1.5 w-10 rounded-full bg-zinc-300 dark:bg-zinc-700" />
        </div>

        {/* Cabeçalho do modal */}
        <div className="flex items-center justify-between gap-3 border-b border-zinc-100 px-5 py-3.5 dark:border-zinc-800">
          <div className="flex min-w-0 items-center gap-2">
            {(view === 'configure' && !editingEntry) ||
            (view === 'create' && initialMode === 'search') ? (
              <button
                type="button"
                onClick={() => setView('search')}
                aria-label="Voltar para busca"
                className="flex min-h-[44px] min-w-[44px] -ml-2 items-center justify-center rounded-xl text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                <ArrowLeft className="h-5 w-5" aria-hidden="true" />
              </button>
            ) : null}

            <div className="min-w-0">
              <h2 className="font-display truncate text-base font-bold text-zinc-900 sm:text-lg dark:text-zinc-50">
                {view === 'create'
                  ? 'Novo Alimento'
                  : view === 'configure'
                    ? editingEntry
                      ? `Editar em ${mealLabel}`
                      : `Quantidade · ${mealLabel}`
                    : `Registrar em ${mealLabel}`}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="flex min-h-[44px] min-w-[44px] -mr-2 items-center justify-center rounded-xl text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* VIEW 1: BUSCA INSTANTÂNEA NA TABELA TACO + PERSONALIZADOS */}
        {view === 'search' && (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="space-y-3 border-b border-zinc-100 p-4 dark:border-zinc-800">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Buscar alimento (ex: arroz, frango, ovo, banana...)"
                  aria-label="Buscar alimento na tabela nutricional"
                  className="min-h-[46px] w-full rounded-xl border border-zinc-200 bg-zinc-50 pr-10 pl-10 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-600 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:bg-zinc-900"
                  autoFocus
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Limpar busca"
                    className="absolute top-1/2 right-1 flex min-h-[40px] min-w-[40px] -translate-y-1/2 items-center justify-center rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="flex items-center justify-between gap-2">
                <p className="font-mono-num text-xs text-zinc-500 dark:text-zinc-400">
                  {filteredFoods.length}{' '}
                  {filteredFoods.length === 1
                    ? 'alimento encontrado'
                    : 'alimentos disponíveis'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setNewName(query.trim());
                    setCreateError('');
                    setView('create');
                  }}
                  className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-xl bg-emerald-50 px-3 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-400 dark:hover:bg-emerald-900/60"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Novo Alimento</span>
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-2 py-2">
              {filteredFoods.length === 0 ? (
                <div className="px-4 py-10 text-center">
                  <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                    Nenhum alimento encontrado para "{query}"
                  </p>
                  <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                    Você pode cadastrar este alimento agora mesmo na sua lista
                    pessoal.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setNewName(query.trim());
                      setCreateError('');
                      setView('create');
                    }}
                    className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700 dark:bg-emerald-500 dark:text-zinc-950"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>Cadastrar "{query.trim() || 'Novo Alimento'}"</span>
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
                  {filteredFoods.map((food) => (
                    <li
                      key={food.id}
                      className="flex items-center justify-between gap-1 px-2"
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectFood(food)}
                        className="flex min-h-[56px] flex-1 items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:hover:bg-zinc-800/60"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                            {food.name}
                          </p>
                          <p className="font-mono-num text-xs text-zinc-500 dark:text-zinc-400">
                            {food.category} · {formatQuantity(food.baseAmount)}{' '}
                            {formatUnitLabel(food.baseUnit, food.baseAmount)} ·
                            P {formatMacro(food.protein)}g · C{' '}
                            {formatMacro(food.carbs)}g · G{' '}
                            {formatMacro(food.fat)}g
                          </p>
                        </div>

                        <span className="font-mono-num shrink-0 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                          {formatKcal(food.calories)} kcal
                        </span>
                      </button>

                      {food.isCustom && (
                        <button
                          type="button"
                          onClick={() => onDeleteCustomFood(food.id)}
                          aria-label={`Excluir alimento personalizado ${food.name}`}
                          className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-zinc-400 hover:bg-zinc-100 hover:text-rose-600 dark:text-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-rose-400"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* VIEW 2: INFORMAR QUANTIDADE E CALCULAR CALORIAS PROPORCIONAIS */}
        {view === 'configure' && (
          <form
            onSubmit={handleConfirm}
            className="flex-1 space-y-5 overflow-y-auto p-5"
          >
            {selectedFood ? (
              <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-950">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      {selectedFood.category}
                    </p>
                    <h3 className="font-display mt-0.5 text-base font-bold text-zinc-900 dark:text-zinc-50">
                      {selectedFood.name}
                    </h3>
                    <p className="font-mono-num mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                      Referência: {formatKcal(selectedFood.calories)} kcal por{' '}
                      {formatQuantity(selectedFood.baseAmount)}{' '}
                      {formatUnitLabel(
                        selectedFood.baseUnit,
                        selectedFood.baseAmount
                      )}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setView('search')}
                    className="min-h-[36px] shrink-0 rounded-lg px-2.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/60"
                  >
                    Trocar
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-950">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Item importado sem vínculo na tabela
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery(manualName);
                      setView('search');
                    }}
                    className="min-h-[36px] shrink-0 rounded-lg px-2.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/60"
                  >
                    Vincular na tabela
                  </button>
                </div>
                <div>
                  <label
                    htmlFor="manual-entry-name"
                    className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                  >
                    Nome do alimento
                  </label>
                  <input
                    id="manual-entry-name"
                    type="text"
                    value={manualName}
                    onChange={(e) => setManualName(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-900 focus:border-emerald-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                  />
                </div>
                <div>
                  <label
                    htmlFor="manual-entry-kcal"
                    className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                  >
                    Calorias totais (kcal)
                  </label>
                  <input
                    id="manual-entry-kcal"
                    type="text"
                    inputMode="numeric"
                    value={manualKcal}
                    onChange={(e) => setManualKcal(e.target.value)}
                    className="font-mono-num min-h-[44px] w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-900 focus:border-emerald-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="consumed-qty"
                  className="mb-1.5 block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                >
                  Quantidade consumida
                </label>
                <input
                  id="consumed-qty"
                  type="text"
                  inputMode="decimal"
                  value={consumedQty}
                  onChange={(e) => {
                    setConsumedQty(e.target.value);
                    setConfigureError('');
                  }}
                  placeholder="Ex: 150"
                  className="font-mono-num min-h-[48px] w-full rounded-xl border border-zinc-200 bg-white px-3.5 text-base font-medium text-zinc-900 focus:border-emerald-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                  autoFocus
                />
              </div>

              <div>
                <label
                  htmlFor="consumed-unit"
                  className="mb-1.5 block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                >
                  Unidade
                </label>
                <select
                  id="consumed-unit"
                  value={consumedUnit}
                  onChange={(e) => setConsumedUnit(e.target.value as UnitType)}
                  className="min-h-[48px] w-full rounded-xl border border-zinc-200 bg-white px-3.5 text-sm font-medium text-zinc-900 focus:border-emerald-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                >
                  {(selectedFood
                    ? getAllowedUnitsForFood(selectedFood)
                    : (['g', 'ml', 'unidade', 'colher'] as UnitType[])
                  ).map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Prévia em tempo real antes de confirmar */}
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/30">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-medium text-emerald-800 dark:text-emerald-300">
                  Cálculo proporcional na hora
                </span>
                <span className="font-mono-num text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                  {formatKcal(liveNutrition.calories)} kcal
                </span>
              </div>
              <div className="font-mono-num mt-2.5 grid grid-cols-3 gap-2 border-t border-emerald-200/70 pt-2.5 text-xs text-zinc-700 dark:border-emerald-900/50 dark:text-zinc-300">
                <div>
                  <span className="block text-[11px] text-zinc-500 dark:text-zinc-400">
                    Proteínas
                  </span>
                  <span className="font-semibold">
                    {formatMacro(liveNutrition.protein)} g
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] text-zinc-500 dark:text-zinc-400">
                    Carboidratos
                  </span>
                  <span className="font-semibold">
                    {formatMacro(liveNutrition.carbs)} g
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] text-zinc-500 dark:text-zinc-400">
                    Gorduras
                  </span>
                  <span className="font-semibold">
                    {formatMacro(liveNutrition.fat)} g
                  </span>
                </div>
              </div>
            </div>

            {configureError && (
              <p
                role="alert"
                className="text-xs font-medium text-rose-600 dark:text-rose-400"
              >
                {configureError}
              </p>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[48px] rounded-xl border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 sm:flex-none dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>
                  {editingEntry ? 'Salvar alterações' : 'Confirmar registro'}
                </span>
              </button>
            </div>
          </form>
        )}

        {/* VIEW 3: CADASTRAR NOVO ALIMENTO PERSONALIZADO */}
        {view === 'create' && (
          <form
            onSubmit={handleCreateFoodSubmit}
            className="flex-1 space-y-4 overflow-y-auto p-5"
          >
            <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
              Cadastre alimentos específicos da sua rotina (suplementos, receitas
              caseiras ou produtos industrializados). Eles ficam salvos no seu
              dispositivo.
            </p>

            <div>
              <label
                htmlFor="custom-food-name"
                className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
              >
                Nome do alimento
              </label>
              <input
                id="custom-food-name"
                type="text"
                value={newName}
                onChange={(e) => {
                  setNewName(e.target.value);
                  setCreateError('');
                }}
                placeholder="Ex: Iogurte proteico natural"
                className="min-h-[46px] w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-600 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:bg-zinc-900"
                autoFocus
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="custom-food-base"
                  className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                >
                  Porção base
                </label>
                <input
                  id="custom-food-base"
                  type="text"
                  inputMode="decimal"
                  value={newBaseAmount}
                  onChange={(e) => {
                    setNewBaseAmount(e.target.value);
                    setCreateError('');
                  }}
                  placeholder="100"
                  className="font-mono-num min-h-[46px] w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm text-zinc-900 focus:border-emerald-600 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:bg-zinc-900"
                />
              </div>

              <div>
                <label
                  htmlFor="custom-food-unit"
                  className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                >
                  Unidade da porção
                </label>
                <select
                  id="custom-food-unit"
                  value={newBaseUnit}
                  onChange={(e) =>
                    setNewBaseUnit(e.target.value as FoodBaseUnit)
                  }
                  className="min-h-[46px] w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 focus:border-emerald-600 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:bg-zinc-900"
                >
                  {FOOD_BASE_UNIT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="custom-food-kcal"
                className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
              >
                Calorias na porção base (kcal)
              </label>
              <input
                id="custom-food-kcal"
                type="text"
                inputMode="numeric"
                value={newCalories}
                onChange={(e) => {
                  setNewCalories(e.target.value);
                  setCreateError('');
                }}
                placeholder="Ex: 140"
                className="font-mono-num min-h-[46px] w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm text-zinc-900 focus:border-emerald-600 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:bg-zinc-900"
              />
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label
                  htmlFor="custom-food-prot"
                  className="mb-1 block text-[11px] font-medium text-zinc-600 dark:text-zinc-400"
                >
                  Proteínas (g)
                </label>
                <input
                  id="custom-food-prot"
                  type="text"
                  inputMode="decimal"
                  value={newProtein}
                  onChange={(e) => setNewProtein(e.target.value)}
                  placeholder="0"
                  className="font-mono-num min-h-[44px] w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 focus:border-emerald-600 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:bg-zinc-900"
                />
              </div>
              <div>
                <label
                  htmlFor="custom-food-carb"
                  className="mb-1 block text-[11px] font-medium text-zinc-600 dark:text-zinc-400"
                >
                  Carboidratos (g)
                </label>
                <input
                  id="custom-food-carb"
                  type="text"
                  inputMode="decimal"
                  value={newCarbs}
                  onChange={(e) => setNewCarbs(e.target.value)}
                  placeholder="0"
                  className="font-mono-num min-h-[44px] w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 focus:border-emerald-600 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:bg-zinc-900"
                />
              </div>
              <div>
                <label
                  htmlFor="custom-food-fat"
                  className="mb-1 block text-[11px] font-medium text-zinc-600 dark:text-zinc-400"
                >
                  Gorduras (g)
                </label>
                <input
                  id="custom-food-fat"
                  type="text"
                  inputMode="decimal"
                  value={newFat}
                  onChange={(e) => setNewFat(e.target.value)}
                  placeholder="0"
                  className="font-mono-num min-h-[44px] w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 focus:border-emerald-600 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:bg-zinc-900"
                />
              </div>
            </div>

            {createError && (
              <p
                role="alert"
                className="text-xs font-medium text-rose-600 dark:text-rose-400"
              >
                {createError}
              </p>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={
                  initialMode === 'create'
                    ? onClose
                    : () => setView('search')
                }
                className="min-h-[48px] rounded-xl border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 sm:flex-none dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>Salvar alimento</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
