import { FormEvent, useMemo, useState } from 'react';
import { HeartPulse, Plus, Trash2, X } from 'lucide-react';
import { BloodPressureClassification, BloodPressureRecord } from '../types/vitaltrack';
import { formatActivityDateTime } from '../utils/gps';
import { classifyBloodPressure } from '../utils/storage';

interface HealthSubBloodPressureProps {
  records: BloodPressureRecord[];
  onAddRecord: (
    systolic: number,
    diastolic: number,
    bpm: number | null,
    observation: string | null,
    dateIso: string
  ) => void;
  onDeleteRecord: (id: string) => void;
}

const CLASSIFICATION_BADGE_CLASSES: Record<BloodPressureClassification, string> = {
  Normal:
    'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
  Elevada:
    'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
  'Hipertensão Estágio 1':
    'bg-orange-50 text-orange-800 border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800',
  'Hipertensão Estágio 2':
    'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
};

export function HealthSubBloodPressure({
  records,
  onAddRecord,
  onDeleteRecord,
}: HealthSubBloodPressureProps) {
  const [showModal, setShowModal] = useState(false);
  const [systolicVal, setSystolicVal] = useState('');
  const [diastolicVal, setDiastolicVal] = useState('');
  const [bpmVal, setBpmVal] = useState('');
  const [obsVal, setObsVal] = useState('');
  const [dateVal, setDateVal] = useState(() =>
    new Date().toISOString().slice(0, 16)
  );
  const [formError, setFormError] = useState('');

  const sortedRecords = useMemo(
    () =>
      [...records].sort(
        (a, b) => new Date(b.dateIso).getTime() - new Date(a.dateIso).getTime()
      ),
    [records]
  );

  const averages = useMemo(() => {
    if (sortedRecords.length === 0) return { sys: 0, dia: 0, bpm: 0 };
    const recent = sortedRecords.slice(0, 10);
    const sumSys = recent.reduce((acc, r) => acc + r.systolic, 0);
    const sumDia = recent.reduce((acc, r) => acc + r.diastolic, 0);
    const bpmItems = recent.filter((r) => typeof r.bpm === 'number' && r.bpm > 0);
    const sumBpm = bpmItems.reduce((acc, r) => acc + (r.bpm ?? 0), 0);

    return {
      sys: Math.round(sumSys / recent.length),
      dia: Math.round(sumDia / recent.length),
      bpm: bpmItems.length > 0 ? Math.round(sumBpm / bpmItems.length) : null,
    };
  }, [sortedRecords]);

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    const sys = Number(systolicVal.trim());
    const dia = Number(diastolicVal.trim());
    const bpm = bpmVal.trim() ? Number(bpmVal.trim()) : null;

    if (!Number.isInteger(sys) || sys < 50 || sys > 280) {
      setFormError('Informe uma pressão sistólica (máxima) válida.');
      return;
    }
    if (!Number.isInteger(dia) || dia < 30 || dia > 180) {
      setFormError('Informe uma pressão diastólica (mínima) válida.');
      return;
    }
    if (bpm !== null && (!Number.isInteger(bpm) || bpm < 30 || bpm > 220)) {
      setFormError('Informe batimentos por minuto (BPM) válidos.');
      return;
    }

    const dateIso = dateVal ? new Date(dateVal).toISOString() : new Date().toISOString();

    onAddRecord(sys, dia, bpm, obsVal.trim() || null, dateIso);
    setShowModal(false);
    setSystolicVal('');
    setDiastolicVal('');
    setBpmVal('');
    setObsVal('');
    setFormError('');
  }

  return (
    <div className="space-y-6">
      {/* Resumo e Botão Registrar */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50">
              Controle de Pressão Arterial
            </h2>
            <p className="font-mono-num mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              {sortedRecords.length}{' '}
              {sortedRecords.length === 1 ? 'medição' : 'medições'} registradas
              {sortedRecords.length > 0
                ? ` · Média recente: ${averages.sys}/${averages.dia} mmHg`
                : ''}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setDateVal(new Date().toISOString().slice(0, 16));
              setFormError('');
              setShowModal(true);
            }}
            className="flex min-h-[48px] items-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Registrar Pressão</span>
          </button>
        </div>
      </div>

      {/* Lista de Histórico */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <h3 className="font-display text-base font-bold text-zinc-900 dark:text-zinc-100">
          Histórico de Medições
        </h3>

        {sortedRecords.length === 0 ? (
          <div className="py-12 text-center">
            <HeartPulse
              className="mx-auto h-8 w-8 text-zinc-400 dark:text-zinc-600"
              aria-hidden="true"
            />
            <p className="mt-3 text-sm font-medium text-zinc-600 dark:text-zinc-400">
              Nenhuma medição registrada ainda
            </p>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-500">
              Registre sua pressão arterial periodicamente para acompanhar sua
              saúde cardiovascular.
            </p>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-zinc-100 dark:divide-zinc-800/80">
            {sortedRecords.map((r) => {
              const classification = classifyBloodPressure(
                r.systolic,
                r.diastolic
              );
              const badgeClass = CLASSIFICATION_BADGE_CLASSES[classification];

              return (
                <li
                  key={r.id}
                  className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-mono-num text-lg font-bold text-zinc-900 dark:text-zinc-50">
                        {r.systolic}/{r.diastolic} mmHg
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badgeClass}`}
                      >
                        {classification}
                      </span>
                    </div>

                    <p className="font-mono-num mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                      {formatActivityDateTime(r.dateIso)}
                      {r.bpm ? ` · ${r.bpm} bpm` : ''}
                      {r.observation ? ` · ${r.observation}` : ''}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteRecord(r.id)}
                    aria-label="Excluir medição de pressão"
                    className="flex min-h-[40px] min-w-[40px] items-center justify-center self-end rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-rose-600 sm:self-center dark:text-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Modal Registrar Pressão */}
      {showModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => setShowModal(false)}
        >
          <div
            className="w-full max-w-md rounded-t-3xl border border-zinc-200 bg-white p-6 shadow-xl sm:rounded-2xl dark:border-zinc-800 dark:bg-zinc-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3 dark:border-zinc-800">
              <h3 className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50">
                Registrar Pressão Arterial
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Data e Hora
                </label>
                <input
                  type="datetime-local"
                  value={dateVal}
                  onChange={(e) => setDateVal(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Sistólica (máxima, mmHg)
                  </label>
                  <input
                    type="number"
                    value={systolicVal}
                    onChange={(e) => {
                      setSystolicVal(e.target.value);
                      setFormError('');
                    }}
                    placeholder="Ex: 120"
                    className="font-mono-num min-h-[46px] w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-base font-semibold text-zinc-900 focus:border-emerald-600 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                    autoFocus
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Diastólica (mínima, mmHg)
                  </label>
                  <input
                    type="number"
                    value={diastolicVal}
                    onChange={(e) => {
                      setDiastolicVal(e.target.value);
                      setFormError('');
                    }}
                    placeholder="Ex: 80"
                    className="font-mono-num min-h-[46px] w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-base font-semibold text-zinc-900 focus:border-emerald-600 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Batimentos (BPM, opcional)
                  </label>
                  <input
                    type="number"
                    value={bpmVal}
                    onChange={(e) => setBpmVal(e.target.value)}
                    placeholder="Ex: 72"
                    className="font-mono-num min-h-[44px] w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Observação (opcional)
                  </label>
                  <input
                    type="text"
                    value={obsVal}
                    onChange={(e) => setObsVal(e.target.value)}
                    placeholder="Ex: Em repouso"
                    className="min-h-[44px] w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                  />
                </div>
              </div>

              {formError && (
                <p role="alert" className="text-xs font-medium text-rose-600">
                  {formError}
                </p>
              )}

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="min-h-[44px] rounded-xl border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white dark:bg-emerald-500 dark:text-zinc-950"
                >
                  Salvar medição
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
