import { useState, FormEvent } from 'react';
import { Pencil, Plus, ShoppingCart, Trash2, Check, X } from 'lucide-react';
import {
  Ingredient,
  MEAL_DEFINITIONS,
  MealId,
  MealPlan,
  ShoppingPeriod,
  UNIT_OPTIONS,
  UnitType,
} from '../types/vitaltrack';
import { formatQuantity, formatUnitLabel } from '../utils/shopping';

interface CardapioTabProps {
  meals: MealPlan;
  period: ShoppingPeriod;
  onChangePeriod: (period: ShoppingPeriod) => void;
  onAddIngredient: (
    mealId: MealId,
    ingredient: Omit<Ingredient, 'id'>
  ) => void;
  onUpdateIngredient: (mealId: MealId, ingredient: Ingredient) => void;
  onDeleteIngredient: (mealId: MealId, ingredientId: string) => void;
  onClearMeal: (mealId: MealId) => void;
  onOpenShoppingList: () => void;
}

interface IngredientFormState {
  name: string;
  quantity: string;
  unit: UnitType;
  error: string;
}

const INITIAL_FORM: IngredientFormState = {
  name: '',
  quantity: '',
  unit: 'g',
  error: '',
};

export function CardapioTab({
  meals,
  period,
  onChangePeriod,
  onAddIngredient,
  onUpdateIngredient,
  onDeleteIngredient,
  onClearMeal,
  onOpenShoppingList,
}: CardapioTabProps) {
  const [addingMealId, setAddingMealId] = useState<MealId | null>(null);
  const [addForm, setAddForm] = useState<IngredientFormState>(INITIAL_FORM);

  const [editingItem, setEditingItem] = useState<{
    mealId: MealId;
    id: string;
  } | null>(null);
  const [editForm, setEditForm] = useState<IngredientFormState>(INITIAL_FORM);

  const filledMealsCount = MEAL_DEFINITIONS.filter(
    (def) => (meals[def.id]?.length ?? 0) > 0
  ).length;
  const totalIngredientsCount = MEAL_DEFINITIONS.reduce(
    (sum, def) => sum + (meals[def.id]?.length ?? 0),
    0
  );

  function startAdd(mealId: MealId) {
    setEditingItem(null);
    setAddingMealId(mealId);
    setAddForm(INITIAL_FORM);
  }

  function cancelAdd() {
    setAddingMealId(null);
    setAddForm(INITIAL_FORM);
  }

  function parseQuantity(raw: string): number {
    const normalized = raw.replace(',', '.').trim();
    return Number(normalized);
  }

  function handleAddSubmit(e: FormEvent, mealId: MealId) {
    e.preventDefault();
    const cleanName = addForm.name.trim().replace(/\s+/g, ' ');
    const qty = parseQuantity(addForm.quantity);

    if (!cleanName) {
      setAddForm((prev) => ({
        ...prev,
        error: 'Informe o nome do alimento.',
      }));
      return;
    }

    if (!Number.isFinite(qty) || qty <= 0) {
      setAddForm((prev) => ({
        ...prev,
        error: 'Informe uma quantidade numérica maior que zero.',
      }));
      return;
    }

    onAddIngredient(mealId, {
      name: cleanName,
      quantity: Math.round(qty * 100) / 100,
      unit: addForm.unit,
    });

    setAddForm({ ...INITIAL_FORM, unit: addForm.unit });
  }

  function startEdit(mealId: MealId, item: Ingredient) {
    setAddingMealId(null);
    setEditingItem({ mealId, id: item.id });
    setEditForm({
      name: item.name,
      quantity: String(item.quantity).replace('.', ','),
      unit: item.unit,
      error: '',
    });
  }

  function cancelEdit() {
    setEditingItem(null);
    setEditForm(INITIAL_FORM);
  }

  function handleEditSubmit(e: FormEvent, mealId: MealId, id: string) {
    e.preventDefault();
    const cleanName = editForm.name.trim().replace(/\s+/g, ' ');
    const qty = parseQuantity(editForm.quantity);

    if (!cleanName) {
      setEditForm((prev) => ({
        ...prev,
        error: 'Informe o nome do alimento.',
      }));
      return;
    }

    if (!Number.isFinite(qty) || qty <= 0) {
      setEditForm((prev) => ({
        ...prev,
        error: 'Quantidade deve ser maior que zero.',
      }));
      return;
    }

    onUpdateIngredient(mealId, {
      id,
      name: cleanName,
      quantity: Math.round(qty * 100) / 100,
      unit: editForm.unit,
    });
    setEditingItem(null);
  }

  return (
    <section className="space-y-6">
      {/* Cabeçalho da seção e gerador da lista de compras */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <h1 className="font-display text-balance text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl dark:text-zinc-50">
              Cardápio Diário
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              Espaços livres para registrar exatamente o plano alimentar passado
              pelo seu nutricionista. Tudo é salvo automaticamente no seu
              navegador.
            </p>
            <p className="font-mono-num pt-1 text-xs text-zinc-500 dark:text-zinc-400">
              {filledMealsCount} de 6 refeições preenchidas ·{' '}
              {totalIngredientsCount}{' '}
              {totalIngredientsCount === 1
                ? 'ingrediente cadastrado'
                : 'ingredientes cadastrados'}
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            {/* Seletor de período Semanal / Mensal */}
            <div
              role="group"
              aria-label="Período para lista de compras"
              className="grid grid-cols-2 gap-1 rounded-xl border border-zinc-200 bg-zinc-100 p-1 dark:border-zinc-800 dark:bg-zinc-950"
            >
              <button
                type="button"
                onClick={() => onChangePeriod(7)}
                className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-lg px-3.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                  period === 7
                    ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-50'
                    : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                }`}
              >
                Semanal (7 dias)
              </button>
              <button
                type="button"
                onClick={() => onChangePeriod(30)}
                className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-lg px-3.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                  period === 30
                    ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-50'
                    : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                }`}
              >
                Mensal (30 dias)
              </button>
            </div>

            <button
              type="button"
              onClick={onOpenShoppingList}
              className="flex min-h-[48px] shrink-0 items-center justify-center gap-2.5 whitespace-nowrap rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400 dark:focus-visible:ring-offset-zinc-900"
            >
              <ShoppingCart className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Gerar Lista de Compras</span>
            </button>
          </div>
        </div>
      </div>

      {/* Grade das 6 refeições em ordem cronológica */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {MEAL_DEFINITIONS.map((meal) => {
          const items = meals[meal.id] ?? [];
          const isAdding = addingMealId === meal.id;

          return (
            <article
              key={meal.id}
              className="flex flex-col rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900"
            >
              {/* Cabeçalho do card da refeição */}
              <div className="flex items-start justify-between gap-3 border-b border-zinc-100 pb-3.5 dark:border-zinc-800/80">
                <div className="min-w-0">
                  <p className="font-mono-num text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    {meal.orderLabel}. Refeição
                  </p>
                  <h2 className="font-display truncate text-lg font-bold text-zinc-900 dark:text-zinc-50">
                    {meal.label}
                  </h2>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  {items.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onClearMeal(meal.id)}
                      title={`Limpar ${meal.label}`}
                      aria-label={`Limpar todos os itens de ${meal.label}`}
                      className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:text-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}

                  {!isAdding && (
                    <button
                      type="button"
                      onClick={() => startAdd(meal.id)}
                      aria-label={`Adicionar alimento em ${meal.label}`}
                      className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 transition-colors hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400 dark:hover:bg-emerald-900/60"
                    >
                      <Plus className="h-5 w-5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>

              {/* Lista de ingredientes ou estado vazio */}
              <div className="mt-3.5 flex-1">
                {items.length === 0 && !isAdding ? (
                  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-200 px-4 py-7 text-center dark:border-zinc-800">
                    <p className="text-sm font-medium text-zinc-600 dark:text-zinc-400">
                      Nenhum alimento adicionado
                    </p>
                    <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-500">
                      {meal.placeholderHint}
                    </p>
                    <button
                      type="button"
                      onClick={() => startAdd(meal.id)}
                      className="mt-4 flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl border border-zinc-200 bg-zinc-50 px-4 text-xs font-semibold text-zinc-800 transition-colors hover:border-emerald-500 hover:bg-emerald-50 hover:text-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-zinc-700 dark:bg-zinc-800/60 dark:text-zinc-200 dark:hover:border-emerald-500 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-300"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      <span>Adicionar alimento</span>
                    </button>
                  </div>
                ) : (
                  <ul className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                    {items.map((item) => {
                      const isEditing =
                        editingItem?.mealId === meal.id &&
                        editingItem.id === item.id;

                      if (isEditing) {
                        return (
                          <li key={item.id} className="py-3">
                            <form
                              onSubmit={(e) =>
                                handleEditSubmit(e, meal.id, item.id)
                              }
                              className="space-y-2.5 rounded-xl bg-zinc-50 p-3 dark:bg-zinc-950"
                            >
                              <div>
                                <label className="sr-only">
                                  Nome do alimento
                                </label>
                                <input
                                  type="text"
                                  value={editForm.name}
                                  onChange={(e) =>
                                    setEditForm((prev) => ({
                                      ...prev,
                                      name: e.target.value,
                                      error: '',
                                    }))
                                  }
                                  placeholder="Nome do alimento"
                                  className="min-h-[44px] w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                                  autoFocus
                                />
                              </div>

                              <div className="grid grid-cols-2 gap-2">
                                <input
                                  type="text"
                                  inputMode="decimal"
                                  value={editForm.quantity}
                                  onChange={(e) =>
                                    setEditForm((prev) => ({
                                      ...prev,
                                      quantity: e.target.value,
                                      error: '',
                                    }))
                                  }
                                  placeholder="Qtd"
                                  aria-label="Quantidade"
                                  className="font-mono-num min-h-[44px] w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                                />

                                <select
                                  value={editForm.unit}
                                  onChange={(e) =>
                                    setEditForm((prev) => ({
                                      ...prev,
                                      unit: e.target.value as UnitType,
                                    }))
                                  }
                                  aria-label="Unidade"
                                  className="min-h-[44px] w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 focus:border-emerald-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                                >
                                  {UNIT_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                      {opt.label}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              {editForm.error && (
                                <p
                                  role="alert"
                                  className="text-xs font-medium text-rose-600 dark:text-rose-400"
                                >
                                  {editForm.error}
                                </p>
                              )}

                              <div className="flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={cancelEdit}
                                  className="flex min-h-[44px] items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
                                >
                                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Cancelar</span>
                                </button>
                                <button
                                  type="submit"
                                  className="flex min-h-[44px] items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 text-xs font-semibold text-white hover:bg-emerald-700 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
                                >
                                  <Check
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                  <span>Salvar</span>
                                </button>
                              </div>
                            </form>
                          </li>
                        );
                      }

                      return (
                        <li
                          key={item.id}
                          className="flex items-center justify-between gap-2 py-2.5"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                              {item.name}
                            </p>
                            <p className="font-mono-num text-xs text-zinc-500 dark:text-zinc-400">
                              {formatQuantity(item.quantity)}{' '}
                              {formatUnitLabel(item.unit, item.quantity)}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center">
                            <button
                              type="button"
                              onClick={() => startEdit(meal.id, item)}
                              aria-label={`Editar ${item.name}`}
                              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:text-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                            >
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onDeleteIngredient(meal.id, item.id)
                              }
                              aria-label={`Remover ${item.name}`}
                              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:text-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-rose-400"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}

                {/* Formulário inline para adicionar novo ingrediente */}
                {isAdding && (
                  <form
                    onSubmit={(e) => handleAddSubmit(e, meal.id)}
                    className="mt-3 space-y-2.5 rounded-xl border border-emerald-200 bg-zinc-50 p-3.5 dark:border-emerald-900/60 dark:bg-zinc-950"
                  >
                    <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                      Novo ingrediente
                    </p>
                    <div>
                      <label
                        htmlFor={`add-name-${meal.id}`}
                        className="sr-only"
                      >
                        Nome do alimento
                      </label>
                      <input
                        id={`add-name-${meal.id}`}
                        type="text"
                        value={addForm.name}
                        onChange={(e) =>
                          setAddForm((prev) => ({
                            ...prev,
                            name: e.target.value,
                            error: '',
                          }))
                        }
                        placeholder="Nome do alimento"
                        className="min-h-[44px] w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                        autoFocus
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label
                          htmlFor={`add-qty-${meal.id}`}
                          className="sr-only"
                        >
                          Quantidade numérica
                        </label>
                        <input
                          id={`add-qty-${meal.id}`}
                          type="text"
                          inputMode="decimal"
                          value={addForm.quantity}
                          onChange={(e) =>
                            setAddForm((prev) => ({
                              ...prev,
                              quantity: e.target.value,
                              error: '',
                            }))
                          }
                          placeholder="Quantidade"
                          className="font-mono-num min-h-[44px] w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`add-unit-${meal.id}`}
                          className="sr-only"
                        >
                          Unidade
                        </label>
                        <select
                          id={`add-unit-${meal.id}`}
                          value={addForm.unit}
                          onChange={(e) =>
                            setAddForm((prev) => ({
                              ...prev,
                              unit: e.target.value as UnitType,
                            }))
                          }
                          className="min-h-[44px] w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 focus:border-emerald-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                        >
                          {UNIT_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {addForm.error && (
                      <p
                        role="alert"
                        className="text-xs font-medium text-rose-600 dark:text-rose-400"
                      >
                        {addForm.error}
                      </p>
                    )}

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={cancelAdd}
                        className="min-h-[44px] rounded-lg border border-zinc-200 bg-white px-3.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
                      >
                        Fechar
                      </button>
                      <button
                        type="submit"
                        className="min-h-[44px] rounded-lg bg-emerald-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
                      >
                        Adicionar
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
