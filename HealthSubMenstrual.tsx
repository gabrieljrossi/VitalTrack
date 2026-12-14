import { useState } from 'react';
import { Calendar, Check, Plus, Trash2, X } from 'lucide-react';
import { MenstrualPeriodRecord, MenstrualSettings } from '../types/vitaltrack';
import { formatActivityDateTime } from '../utils/gps';

interface HealthSubMenstrualProps {
  settings: MenstrualSettings;
  onUpdateSettings: (settings: MenstrualSettings) => void;
  periods: MenstrualPeriodRecord[];
  onAddPeriod: (startIso: string, notes?: string) => void;
  onClosePeriod: (periodId: string, endIso: string) => void;
  onDeletePeriod: (id: string) => void;
}

export function HealthSubMenstrual({
  settings,
  onUpdateSettings,
  periods,
  onAddPeriod,
  onClosePeriod,
  onDeletePeriod,
}: HealthSubMenstrualProps) {
  const [showStartModal, setShowStartModal] = useState(false);
  const [startDateVal, setStartDateVal] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [notesVal, setNotesVal] = useState('');

  const [closingPeriodId, setClosingPeriodId] = useState<string | null>(null);
  const [endDateVal, setEndDateVal] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );

  const sortedPeriods = [...periods].sort(
    (a, b) => new Date(b.startIso).getTime() - new Date(a.startIso).getTime()
  );

  const latestPeriod = sortedPeriods[0] ?? null;
  const isCurrentlyMenstruating = latestPeriod && !latestPeriod.endIso;

  // Previsão da próxima menstruação baseada no último início + cycleLengthDays
  const nextPeriodDate = (() => {
    if (!latestPeriod) return null;
    const start = new Date(latestPeriod.startIso);
    start.setDate(start.getDate() + settings.cycleLengthDays);
    return start;
  })();

  function handleToggleEnabled(enabled: boolean) {
    onUpdateSettings({ ...settings, enabled });
  }

  function handleStartSubmit(e: React.FormEvent) {
    e.preventDefault();
    const iso = startDateVal
      ? new Date(startDateVal).toISOString()
      : new Date().toISOString();
    onAddPeriod(iso, notesVal.trim() || undefined);
    setShowStartModal(false);
    setStartDateVal(new Date().toISOString().slice(0, 10));
    setNotesVal('');
  }

  function handleCloseSubmit(e: React.FormEvent, periodId: string) {
    e.preventDefault();
    const iso = endDateVal
      ? new Date(endDateVal).toISOString()
      : new Date().toISOString();
    onClosePeriod(periodId, iso);
    setClosingPeriodId(null);
  }

  return (
    <div className="space-y-6">
      {/* Interruptor para ativar / ocultar */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50">
              Controle de Ciclo Menstrual
            </h2>
            <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
              Acompanhe o período menstrual, duração média do ciclo e previsões.
            </p>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-3">
            <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              {settings.enabled ? 'Ativado' : 'Desativado'}
            </span>
            <input
              type="checkbox"
              checked={settings.enabled}
              onChange={(e) => handleToggleEnabled(e.target.checked)}
              className="peer sr-only"
            />
            <div className="peer h-6 w-11 rounded-full bg-zinc-200 after:absolute after:top-[2px] after:left-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-zinc-300 after:bg-white after:transition-all after:content-[''] peer-checked:bg-emerald-600 peer-checked:after:translate-x-full peer-checked:after:border-white peer-focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:peer-checked:bg-emerald-500 relative" />
          </label>
        </div>
      </div>

      {settings.enabled && (
        <>
          {/* Card de Previsão e Status Atual */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                Status atual
              </p>
              <h3 className="font-display mt-1 text-xl font-bold text-zinc-900 dark:text-zinc-50">
                {isCurrentlyMenstruating
                  ? 'Menstruação em andamento'
                  : 'Fora do período menstrual'}
              </h3>
              <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-400">
                {isCurrentlyMenstruating
                  ? 'Registrado início sem data de término. Clique em Registrar Fim quando concluir.'
                  : latestPeriod
                    ? `Última menstruação iniciada em ${formatActivityDateTime(latestPeriod.startIso).slice(0, 10)}.`
                    : 'Nenhum ciclo registrado ainda.'}
              </p>

              <div className="mt-4">
                {isCurrentlyMenstruating ? (
                  <button
                    type="button"
                    onClick={() => {
                      setEndDateVal(new Date().toISOString().slice(0, 10));
                      setClosingPeriodId(latestPeriod.id);
                    }}
                    className="flex min-h-[44px] items-center gap-2 rounded-xl bg-zinc-900 px-4 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900"
                  >
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span>Registrar Fim da Menstruação</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setStartDateVal(new Date().toISOString().slice(0, 10));
                      setNotesVal('');
                      setShowStartModal(true);
                    }}
                    className="flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700 dark:bg-emerald-500 dark:text-zinc-950"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>Registrar Início da Menstruação</span>
                  </button>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Próxima menstruação (Previsão)
              </p>
              <h3 className="font-display font-mono-num mt-1 text-xl font-bold text-zinc-900 dark:text-zinc-50">
                {nextPeriodDate
                  ? new Intl.DateTimeFormat('pt-BR', {
                      day: '2-digit',
                      month: 'long',
                      year: 'numeric',
                    }).format(nextPeriodDate)
                  : 'Adicione um ciclo'}
              </h3>
              <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-400">
                Baseado na duração média de {settings.cycleLengthDays} dias por
                ciclo.
              </p>
            </div>
          </div>

          {/* Histórico de ciclos */}
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 dark:border-zinc-800 dark:bg-zinc-900">
            <h3 className="font-display text-base font-bold text-zinc-900 dark:text-zinc-100">
              Histórico de Ciclos
            </h3>

            {sortedPeriods.length === 0 ? (
              <div className="py-10 text-center">
                <Calendar
                  className="mx-auto h-7 w-7 text-zinc-400 dark:text-zinc-600"
                  aria-hidden="true"
                />
                <p className="mt-2.5 text-sm font-medium text-zinc-600 dark:text-zinc-400">
                  Nenhum ciclo registrado ainda
                </p>
              </div>
            ) : (
              <ul className="mt-4 divide-y divide-zinc-100 dark:divide-zinc-800/80">
                {sortedPeriods.map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between py-3.5"
                  >
                    <div>
                      <p className="font-mono-num text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                        Início: {formatActivityDateTime(p.startIso).slice(0, 10)}
                        {p.endIso
                          ? ` — Fim: ${formatActivityDateTime(p.endIso).slice(0, 10)}`
                          : ' (Em andamento)'}
                      </p>
                      {p.notes && (
                        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                          {p.notes}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {!p.endIso && (
                        <button
                          type="button"
                          onClick={() => {
                            setEndDateVal(
                              new Date().toISOString().slice(0, 10)
                            );
                            setClosingPeriodId(p.id);
                          }}
                          className="min-h-[36px] rounded-lg bg-zinc-900 px-3 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900"
                        >
                          Concluir
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeletePeriod(p.id)}
                        aria-label="Excluir período"
                        className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-rose-600 dark:text-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}

      {/* Modal Registrar Início */}
      {showStartModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => setShowStartModal(false)}
        >
          <div
            className="w-full max-w-md rounded-t-3xl border border-zinc-200 bg-white p-6 shadow-xl sm:rounded-2xl dark:border-zinc-800 dark:bg-zinc-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3 dark:border-zinc-800">
              <h3 className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50">
                Registrar Início da Menstruação
              </h3>
              <button
                type="button"
                onClick={() => setShowStartModal(false)}
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleStartSubmit} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Data de início
                </label>
                <input
                  type="date"
                  value={startDateVal}
                  onChange={(e) => setStartDateVal(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Anotações (opcional)
                </label>
                <input
                  type="text"
                  value={notesVal}
                  onChange={(e) => setNotesVal(e.target.value)}
                  placeholder="Ex: Cólicas leves"
                  className="min-h-[44px] w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowStartModal(false)}
                  className="min-h-[44px] rounded-xl border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white dark:bg-emerald-500 dark:text-zinc-950"
                >
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Registrar Fim */}
      {closingPeriodId && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => setClosingPeriodId(null)}
        >
          <div
            className="w-full max-w-md rounded-t-3xl border border-zinc-200 bg-white p-6 shadow-xl sm:rounded-2xl dark:border-zinc-800 dark:bg-zinc-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3 dark:border-zinc-800">
              <h3 className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50">
                Registrar Fim da Menstruação
              </h3>
              <button
                type="button"
                onClick={() => setClosingPeriodId(null)}
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form
              onSubmit={(e) => handleCloseSubmit(e, closingPeriodId)}
              className="mt-4 space-y-4"
            >
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Data de término
                </label>
                <input
                  type="date"
                  value={endDateVal}
                  onChange={(e) => setEndDateVal(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setClosingPeriodId(null)}
                  className="min-h-[44px] rounded-xl border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white dark:bg-emerald-500 dark:text-zinc-950"
                >
                  Salvar término
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
