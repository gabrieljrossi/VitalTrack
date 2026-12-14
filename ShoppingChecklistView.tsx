import { FormEvent, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Plus,
  RotateCcw,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import {
  ShoppingItem,
  ShoppingPeriod,
  UNIT_OPTIONS,
  UnitType,
} from '../types/vitaltrack';
import { formatQuantity, formatUnitLabel } from '../utils/shopping';

interface ShoppingChecklistViewProps {
  period: ShoppingPeriod;
  onChangePeriod: (period: ShoppingPeriod) => void;
  generatedItems: ShoppingItem[];
  extraItems: ShoppingItem[];
  onToggleItem: (key: string, isExtra: boolean) => void;
  onAddExtraItem: (
    name: string,
    quantity: number | null,
    unit: UnitType | null
  ) => void;
  onDeleteExtraItem: (key: string) => void;
  onUncheckAll: () => void;
  onClearExtras: () => void;
  onBack: () => void;
}

export function ShoppingChecklistView({
  period,
  onChangePeriod,
  generatedItems,
  extraItems,
  onToggleItem,
  onAddExtraItem,
  onDeleteExtraItem,
  onUncheckAll,
  onClearExtras,
  onBack,
}: ShoppingChecklistViewProps) {
  const [extraName, setExtraName] = useState('');
  const [extraQty, setExtraQty] = useState('');
  const [extraUnit, setExtraUnit] = useState<UnitType>('unidade');
  const [formError, setFormError] = useState('');

  const allItems = [...generatedItems, ...extraItems];
  const totalCount = allItems.length;
  const checkedCount = allItems.filter((item) => item.checked).length;
  const progressPercent =
    totalCount > 0 ? Math.round((checkedCount / totalCount) * 100) : 0;

  function handleAddExtra(e: FormEvent) {
    e.preventDefault();
    const cleanName = extraName.trim().replace(/\s+/g, ' ');
    if (!cleanName) {
      setFormError('Informe o nome do item extra.');
      return;
    }

    const trimmedQty = extraQty.trim();
    let parsedQty: number | null = null;
    if (trimmedQty) {
      const numeric = Number(trimmedQty.replace(',', '.'));
      if (!Number.isFinite(numeric) || numeric <= 0) {
        setFormError('Se informar quantidade, use um número maior que zero.');
        return;
      }
      parsedQty = Math.round(numeric * 100) / 100;
    }

    onAddExtraItem(cleanName, parsedQty, parsedQty ? extraUnit : null);
    setExtraName('');
    setExtraQty('');
    setFormError('');
  }

  return (
    <section className="space-y-6">
      {/* Topo da tela de checklist */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-2">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl pr-3 text-sm font-semibold text-emerald-700 transition-colors hover:text-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:text-emerald-400 dark:hover:text-emerald-300"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Voltar ao Cardápio</span>
            </button>

            <h1 className="font-display text-balance text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl dark:text-zinc-50">
              Checklist de Compras
            </h1>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Quantidades do seu cardápio somadas automaticamente para{' '}
              <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                {period === 7 ? '7 dias (Semanal)' : '30 dias (Mensal)'}
              </span>
              .
            </p>
          </div>

          <div
            role="group"
            aria-label="Alternar período da lista"
            className="grid grid-cols-2 gap-1 self-start rounded-xl border border-zinc-200 bg-zinc-100 p-1 md:self-auto dark:border-zinc-800 dark:bg-zinc-950"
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
        </div>

        {/* Barra de progresso das compras */}
        <div className="mt-5 space-y-2 border-t border-zinc-100 pt-4 dark:border-zinc-800">
          <div className="flex items-center justify-between text-xs font-medium">
            <span className="font-mono-num text-zinc-600 dark:text-zinc-400">
              {checkedCount} de {totalCount}{' '}
              {totalCount === 1 ? 'item marcado' : 'itens marcados'}
            </span>
            <span className="font-mono-num text-emerald-700 dark:text-emerald-400">
              {progressPercent}%
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
            <div
              className="h-full rounded-full bg-emerald-600 transition-transform duration-200 dark:bg-emerald-500"
              style={{
                width: '100%',
                transform: `scaleX(${progressPercent / 100})`,
                transformOrigin: 'left',
              }}
            />
          </div>
        </div>
      </div>

      {/* Layout principal: Checklist à esquerda, Adicionar Item Extra à direita no desktop */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        <div className="space-y-4 lg:col-span-8">
          {totalCount === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-12 text-center dark:border-zinc-800 dark:bg-zinc-900">
              <ShoppingBag
                className="mx-auto h-8 w-8 text-zinc-400 dark:text-zinc-500"
                aria-hidden="true"
              />
              <h2 className="font-display mt-3 text-lg font-bold text-zinc-900 dark:text-zinc-100">
                Sua lista de compras está vazia
              </h2>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-zinc-600 dark:text-zinc-400">
                Adicione alimentos nas refeições do seu Cardápio para calcular
                as quantidades automaticamente, ou insira itens extras ao lado.
              </p>
              <button
                type="button"
                onClick={onBack}
                className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Preencher Cardápio</span>
              </button>
            </div>
          ) : (
            <div className="rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 px-5 py-3.5 dark:border-zinc-800">
                <h2 className="font-display text-base font-bold text-zinc-900 dark:text-zinc-100">
                  Itens para o mercado
                </h2>

                <div className="flex items-center gap-2">
                  {checkedCount > 0 && (
                    <button
                      type="button"
                      onClick={onUncheckAll}
                      className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Desmarcar todos</span>
                    </button>
                  )}
                  {extraItems.length > 0 && (
                    <button
                      type="button"
                      onClick={onClearExtras}
                      className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-rose-600 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Limpar extras</span>
                    </button>
                  )}
                </div>
              </div>

              <ul className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                {allItems.map((item) => (
                  <li
                    key={item.key}
                    className="flex items-center justify-between gap-2 px-3 py-1.5 sm:px-4"
                  >
                    <button
                      type="button"
                      onClick={() => onToggleItem(item.key, item.isExtra)}
                      role="checkbox"
                      aria-checked={item.checked}
                      className="flex min-h-[52px] flex-1 items-center gap-3.5 rounded-xl px-2 py-2 text-left transition-colors hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:hover:bg-zinc-800/50"
                    >
                      <span
                        aria-hidden="true"
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                          item.checked
                            ? 'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-500 dark:text-zinc-950'
                            : 'border-zinc-300 bg-white dark:border-zinc-600 dark:bg-zinc-950'
                        }`}
                      >
                        {item.checked && (
                          <Check className="h-4 w-4 stroke-[2.5]" />
                        )}
                      </span>

                      <span className="min-w-0 flex-1">
                        <span
                          className={`block truncate text-sm font-medium transition-opacity ${
                            item.checked
                              ? 'text-zinc-400 line-through dark:text-zinc-500'
                              : 'text-zinc-900 dark:text-zinc-100'
                          }`}
                        >
                          {item.name}
                        </span>
                        <span className="font-mono-num block text-xs text-zinc-500 dark:text-zinc-400">
                          {item.quantity !== null && item.unit !== null
                            ? `${formatQuantity(item.quantity)} ${formatUnitLabel(item.unit, item.quantity)}`
                            : 'Quantidade livre'}
                          {item.isExtra
                            ? ' · Item extra'
                            : item.sourcesCount && item.sourcesCount > 1
                              ? ` · Somado de ${item.sourcesCount} refeições`
                              : ''}
                        </span>
                      </span>
                    </button>

                    {item.isExtra && (
                      <button
                        type="button"
                        onClick={() => onDeleteExtraItem(item.key)}
                        aria-label={`Remover item extra ${item.name}`}
                        className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:text-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Formulário para adicionar itens extras */}
        <aside className="rounded-2xl border border-zinc-200 bg-white p-5 lg:col-span-4 dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="font-display text-base font-bold text-zinc-900 dark:text-zinc-100">
            Adicionar item extra
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
            Inclua produtos de mercado fora do cardápio (temperos, água, itens
            de casa).
          </p>

          <form onSubmit={handleAddExtra} className="mt-4 space-y-3">
            <div>
              <label
                htmlFor="extra-item-name"
                className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                Nome do item
              </label>
              <input
                id="extra-item-name"
                type="text"
                value={extraName}
                onChange={(e) => {
                  setExtraName(e.target.value);
                  setFormError('');
                }}
                placeholder="Ex: Azeite de oliva, sal..."
                className="min-h-[44px] w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-600 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:bg-zinc-900"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor="extra-item-qty"
                  className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Quantidade (opcional)
                </label>
                <input
                  id="extra-item-qty"
                  type="text"
                  inputMode="decimal"
                  value={extraQty}
                  onChange={(e) => {
                    setExtraQty(e.target.value);
                    setFormError('');
                  }}
                  placeholder="Ex: 1"
                  className="font-mono-num min-h-[44px] w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-600 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:bg-zinc-900"
                />
              </div>

              <div>
                <label
                  htmlFor="extra-item-unit"
                  className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Unidade
                </label>
                <select
                  id="extra-item-unit"
                  value={extraUnit}
                  onChange={(e) => setExtraUnit(e.target.value as UnitType)}
                  className="min-h-[44px] w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 focus:border-emerald-600 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:bg-zinc-900"
                >
                  {UNIT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {formError && (
              <p
                role="alert"
                className="text-xs font-medium text-rose-600 dark:text-rose-400"
              >
                {formError}
              </p>
            )}

            <button
              type="submit"
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 px-4 text-sm font-semibold text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Adicionar item extra</span>
            </button>
          </form>
        </aside>
      </div>
    </section>
  );
}
