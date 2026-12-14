import { FormEvent, useEffect, useState } from 'react';
import {
  ArrowLeft,
  CalendarCheck2,
  Check,
  Dumbbell,
  Minus,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import {
  WorkoutExercise,
  WorkoutHistoryRecord,
  WorkoutSheet,
} from '../types/vitaltrack';
import { formatActivityDateTime, formatDurationHms } from '../utils/gps';
import { formatQuantity } from '../utils/shopping';

interface WorkoutSubtabProps {
  sheets: WorkoutSheet[];
  history: WorkoutHistoryRecord[];
  onAddSheet: (name: string) => void;
  onRenameSheet: (sheetId: string, name: string) => void;
  onDeleteSheet: (sheetId: string) => void;
  onAddExercise: (
    sheetId: string,
    exercise: Omit<WorkoutExercise, 'id'>
  ) => void;
  onUpdateExercise: (sheetId: string, exercise: WorkoutExercise) => void;
  onDeleteExercise: (sheetId: string, exerciseId: string) => void;
  onCompleteWorkout: (record: Omit<WorkoutHistoryRecord, 'id'>) => void;
  onDeleteHistoryRecord: (id: string) => void;
}

interface ExerciseFormState {
  name: string;
  sets: string;
  reps: string;
  weightKg: string;
  error: string;
}

const INITIAL_EXERCISE_FORM: ExerciseFormState = {
  name: '',
  sets: '3',
  reps: '10-12',
  weightKg: '',
  error: '',
};

function playRestDoneBeep() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
  } catch {
    // Ignore audio context restrictions gracefully
  }
}

export function WorkoutSubtab({
  sheets,
  history,
  onAddSheet,
  onRenameSheet,
  onDeleteSheet,
  onAddExercise,
  onUpdateExercise,
  onDeleteExercise,
  onCompleteWorkout,
  onDeleteHistoryRecord,
}: WorkoutSubtabProps) {
  // Criação de ficha
  const [newSheetName, setNewSheetName] = useState('');
  const [sheetError, setSheetError] = useState('');

  // Edição do nome da ficha
  const [renamingSheetId, setRenamingSheetId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');

  // Adicionar / editar exercício dentro de uma ficha
  const [addingInSheetId, setAddingInSheetId] = useState<string | null>(null);
  const [exerciseForm, setExerciseForm] = useState<ExerciseFormState>(
    INITIAL_EXERCISE_FORM
  );
  const [editingExercise, setEditingExercise] = useState<{
    sheetId: string;
    id: string;
  } | null>(null);

  // Modo "Treinar Agora"
  const [activeSheetId, setActiveSheetId] = useState<string | null>(null);
  const [checkedSets, setCheckedSets] = useState<Record<string, boolean[]>>({});
  const [workoutElapsedSec, setWorkoutElapsedSec] = useState(0);

  // Cronômetro de descanso (30s, 60s, 90s)
  const [restSecondsLeft, setRestSecondsLeft] = useState<number>(0);
  const [restRunning, setRestRunning] = useState(false);
  const [restCompletedFlash, setRestCompletedFlash] = useState(false);

  const [workoutFeedback, setWorkoutFeedback] = useState<string | null>(null);

  const activeSheet =
    sheets.find((sheet) => sheet.id === activeSheetId) ?? null;

  // Cronômetro geral do treino em andamento
  useEffect(() => {
    if (!activeSheet) return;
    const timer = window.setInterval(() => {
      setWorkoutElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeSheet]);

  // Cronômetro regressivo de descanso entre séries
  useEffect(() => {
    if (!restRunning) return;
    const timer = window.setInterval(() => {
      setRestSecondsLeft((prev) => {
        if (prev <= 1) {
          setRestRunning(false);
          setRestCompletedFlash(true);
          playRestDoneBeep();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [restRunning]);

  useEffect(() => {
    if (!workoutFeedback) return;
    const t = window.setTimeout(() => setWorkoutFeedback(null), 4000);
    return () => window.clearTimeout(t);
  }, [workoutFeedback]);

  function handleCreateSheet(e: FormEvent) {
    e.preventDefault();
    const clean = newSheetName.trim().replace(/\s+/g, ' ');
    if (!clean) {
      setSheetError('Informe um nome para a ficha de treino.');
      return;
    }
    onAddSheet(clean);
    setNewSheetName('');
    setSheetError('');
  }

  function startAddExercise(sheetId: string) {
    setEditingExercise(null);
    setAddingInSheetId(sheetId);
    setExerciseForm(INITIAL_EXERCISE_FORM);
  }

  function startEditExercise(sheetId: string, ex: WorkoutExercise) {
    setAddingInSheetId(null);
    setEditingExercise({ sheetId, id: ex.id });
    setExerciseForm({
      name: ex.name,
      sets: String(ex.sets),
      reps: ex.reps,
      weightKg: String(ex.weightKg).replace('.', ','),
      error: '',
    });
  }

  function handleExerciseSubmit(
    e: FormEvent,
    sheetId: string,
    existingId?: string
  ) {
    e.preventDefault();
    const cleanName = exerciseForm.name.trim().replace(/\s+/g, ' ');
    const setsNum = Number(exerciseForm.sets.trim());
    const cleanReps = exerciseForm.reps.trim() || '10';
    const weightNum = exerciseForm.weightKg.trim()
      ? Number(exerciseForm.weightKg.replace(',', '.').trim())
      : 0;

    if (!cleanName) {
      setExerciseForm((prev) => ({
        ...prev,
        error: 'Informe o nome do exercício.',
      }));
      return;
    }
    if (!Number.isInteger(setsNum) || setsNum < 1 || setsNum > 20) {
      setExerciseForm((prev) => ({
        ...prev,
        error: 'Informe entre 1 e 20 séries.',
      }));
      return;
    }
    if (!Number.isFinite(weightNum) || weightNum < 0) {
      setExerciseForm((prev) => ({
        ...prev,
        error: 'A carga (kg) deve ser um número igual ou maior que zero.',
      }));
      return;
    }

    const payload = {
      name: cleanName,
      sets: setsNum,
      reps: cleanReps,
      weightKg: Math.round(weightNum * 10) / 10,
    };

    if (existingId) {
      onUpdateExercise(sheetId, { id: existingId, ...payload });
      setEditingExercise(null);
    } else {
      onAddExercise(sheetId, payload);
      setAddingInSheetId(null);
    }
    setExerciseForm(INITIAL_EXERCISE_FORM);
  }

  function startWorkoutSession(sheet: WorkoutSheet) {
    const initialChecks: Record<string, boolean[]> = {};
    for (const ex of sheet.exercises) {
      initialChecks[ex.id] = Array.from({ length: ex.sets }, () => false);
    }
    setCheckedSets(initialChecks);
    setWorkoutElapsedSec(0);
    setRestSecondsLeft(0);
    setRestRunning(false);
    setRestCompletedFlash(false);
    setActiveSheetId(sheet.id);
  }

  function toggleSet(exerciseId: string, setIndex: number, totalSets: number) {
    setCheckedSets((prev) => {
      const current =
        prev[exerciseId] ?? Array.from({ length: totalSets }, () => false);
      const next = [...current];
      next[setIndex] = !next[setIndex];
      return {
        ...prev,
        [exerciseId]: next,
      };
    });
  }

  function updateWeightDuringWorkout(
    sheetId: string,
    ex: WorkoutExercise,
    newWeight: number
  ) {
    const safeWeight = Math.max(0, Math.round(newWeight * 10) / 10);
    onUpdateExercise(sheetId, {
      ...ex,
      weightKg: safeWeight,
    });
  }

  function startRestTimer(seconds: number) {
    setRestCompletedFlash(false);
    setRestSecondsLeft(seconds);
    setRestRunning(true);
  }

  function handleFinishWorkout() {
    if (!activeSheet) return;

    let completedSets = 0;
    let totalSets = 0;

    for (const ex of activeSheet.exercises) {
      totalSets += ex.sets;
      const checks = checkedSets[ex.id] ?? [];
      completedSets += checks.filter(Boolean).length;
    }

    onCompleteWorkout({
      sheetId: activeSheet.id,
      sheetName: activeSheet.name,
      dateIso: new Date().toISOString(),
      durationSec: workoutElapsedSec,
      completedSets,
      totalSets,
    });

    setActiveSheetId(null);
    setRestRunning(false);
    setRestSecondsLeft(0);
    setWorkoutFeedback(`Treino "${activeSheet.name}" concluído e salvo.`);
  }

  // MODO ATIVO: "TREINAR AGORA"
  if (activeSheet) {
    const totalSets = activeSheet.exercises.reduce((s, e) => s + e.sets, 0);
    const completedSets = activeSheet.exercises.reduce(
      (s, e) => s + (checkedSets[e.id]?.filter(Boolean).length ?? 0),
      0
    );

    return (
      <div className="space-y-5">
        {/* Painel superior do treino ativo + cronômetro de descanso */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <button
                type="button"
                onClick={() => {
                  setActiveSheetId(null);
                  setRestRunning(false);
                }}
                className="inline-flex min-h-[44px] items-center gap-2 pr-3 text-sm font-semibold text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Voltar às fichas</span>
              </button>
              <h2 className="font-display text-2xl font-bold text-zinc-900 dark:text-zinc-50">
                {activeSheet.name}
              </h2>
              <p className="font-mono-num mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                Tempo: {formatDurationHms(workoutElapsedSec)} ·{' '}
                {completedSets} de {totalSets} séries concluídas
              </p>
            </div>

            <button
              type="button"
              onClick={handleFinishWorkout}
              className="flex min-h-[48px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>Concluir Treino</span>
            </button>
          </div>

          {/* Cronômetro rápido de descanso entre séries */}
          <div className="mt-5 rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-950">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
                  <Timer className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    Descanso entre séries
                  </p>
                  <p className="font-mono-num text-xl font-bold text-zinc-900 dark:text-zinc-50">
                    {restSecondsLeft > 0
                      ? formatDurationHms(restSecondsLeft).slice(3)
                      : restCompletedFlash
                        ? '00:00 · Pronto!'
                        : '00:00'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {[30, 60, 90].map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => startRestTimer(sec)}
                    className="font-mono-num min-h-[44px] rounded-xl border border-zinc-200 bg-white px-3.5 text-xs font-semibold text-zinc-800 transition-colors hover:border-emerald-500 hover:bg-emerald-50 hover:text-emerald-800 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-emerald-500 dark:hover:bg-emerald-950/40"
                  >
                    {sec}s
                  </button>
                ))}
                {(restRunning || restSecondsLeft > 0) && (
                  <button
                    type="button"
                    onClick={() => {
                      setRestRunning(false);
                      setRestSecondsLeft(0);
                      setRestCompletedFlash(false);
                    }}
                    aria-label="Zerar cronômetro de descanso"
                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Lista de exercícios com checkbox por série e ajuste rápido de carga */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {activeSheet.exercises.map((ex, idx) => {
            const setChecks =
              checkedSets[ex.id] ?? Array.from({ length: ex.sets }, () => false);
            const doneCount = setChecks.filter(Boolean).length;

            return (
              <article
                key={ex.id}
                className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono-num text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      Exercício {String(idx + 1).padStart(2, '0')} · {doneCount}/
                      {ex.sets} séries
                    </p>
                    <h3 className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50">
                      {ex.name}
                    </h3>
                    <p className="font-mono-num text-xs text-zinc-500 dark:text-zinc-400">
                      Meta: {ex.sets} séries × {ex.reps} repetições
                    </p>
                  </div>
                </div>

                {/* Ajuste rápido de carga em kg para progressão */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-100 bg-zinc-50 px-3.5 py-2.5 dark:border-zinc-800 dark:bg-zinc-950">
                  <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Carga hoje (kg)
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        updateWeightDuringWorkout(
                          activeSheet.id,
                          ex,
                          ex.weightKg - 2.5
                        )
                      }
                      aria-label={`Diminuir carga de ${ex.name}`}
                      className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
                    >
                      <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      value={ex.weightKg}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (Number.isFinite(val) && val >= 0) {
                          updateWeightDuringWorkout(activeSheet.id, ex, val);
                        }
                      }}
                      aria-label={`Carga em kg para ${ex.name}`}
                      className="font-mono-num min-h-[40px] w-20 rounded-lg border border-zinc-200 bg-white px-2 text-center text-sm font-bold text-zinc-900 focus:border-emerald-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                    />

                    <button
                      type="button"
                      onClick={() =>
                        updateWeightDuringWorkout(
                          activeSheet.id,
                          ex,
                          ex.weightKg + 2.5
                        )
                      }
                      aria-label={`Aumentar carga de ${ex.name}`}
                      className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Checkboxes de cada série */}
                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {setChecks.map((checked, setIdx) => (
                    <button
                      key={setIdx}
                      type="button"
                      role="checkbox"
                      aria-checked={checked}
                      onClick={() => toggleSet(ex.id, setIdx, ex.sets)}
                      className={`flex min-h-[48px] items-center justify-between gap-2 rounded-xl border px-3 text-xs font-semibold transition-colors ${
                        checked
                          ? 'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-500 dark:text-zinc-950'
                          : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800'
                      }`}
                    >
                      <span className="font-mono-num">
                        Série {setIdx + 1}
                      </span>
                      <Check
                        className={`h-4 w-4 ${checked ? 'opacity-100' : 'opacity-25'}`}
                        aria-hidden="true"
                      />
                    </button>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    );
  }

  // MODO GERENCIAMENTO DE FICHAS E HISTÓRICO
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
      {/* Coluna principal: Criar ficha + Lista de fichas */}
      <div className="space-y-5 lg:col-span-8">
        {/* Criar nova ficha */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50">
            Fichas de Treino
          </h2>
          <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
            Crie suas fichas (Treino A, Treino B, Casa...) e registre séries,
            repetições e cargas para acompanhar sua progressão.
          </p>

          <form
            onSubmit={handleCreateSheet}
            className="mt-4 flex flex-col gap-2.5 sm:flex-row"
          >
            <label htmlFor="new-sheet-name" className="sr-only">
              Nome da nova ficha de treino
            </label>
            <input
              id="new-sheet-name"
              type="text"
              value={newSheetName}
              onChange={(e) => {
                setNewSheetName(e.target.value);
                setSheetError('');
              }}
              placeholder="Ex: Treino A - Peito e Tríceps"
              className="min-h-[46px] flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-600 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:bg-zinc-900"
            />
            <button
              type="submit"
              className="flex min-h-[46px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Criar Ficha</span>
            </button>
          </form>

          {sheetError && (
            <p
              role="alert"
              className="mt-2 text-xs font-medium text-rose-600 dark:text-rose-400"
            >
              {sheetError}
            </p>
          )}

          {workoutFeedback && (
            <p
              role="status"
              className="mt-3 text-xs font-semibold text-emerald-700 dark:text-emerald-400"
            >
              {workoutFeedback}
            </p>
          )}
        </div>

        {/* Lista de fichas */}
        {sheets.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-12 text-center dark:border-zinc-800 dark:bg-zinc-900">
            <Dumbbell
              className="mx-auto h-8 w-8 text-zinc-400 dark:text-zinc-600"
              aria-hidden="true"
            />
            <h3 className="font-display mt-3 text-base font-bold text-zinc-900 dark:text-zinc-100">
              Nenhuma ficha cadastrada
            </h3>
            <p className="mx-auto mt-1 max-w-md text-xs text-zinc-500 dark:text-zinc-400">
              Use o campo acima para criar sua primeira ficha de treino e
              adicionar seus exercícios.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {sheets.map((sheet) => {
              const isAddingHere = addingInSheetId === sheet.id;
              const totalSets = sheet.exercises.reduce(
                (s, e) => s + e.sets,
                0
              );

              return (
                <article
                  key={sheet.id}
                  className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900"
                >
                  {/* Cabeçalho da ficha */}
                  <div className="flex flex-col gap-3 border-b border-zinc-100 pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800">
                    {renamingSheetId === sheet.id ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const clean = renameValue.trim().replace(/\s+/g, ' ');
                          if (clean) {
                            onRenameSheet(sheet.id, clean);
                          }
                          setRenamingSheetId(null);
                        }}
                        className="flex flex-1 items-center gap-2"
                      >
                        <input
                          type="text"
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                          className="min-h-[44px] flex-1 rounded-xl border border-emerald-500 bg-zinc-50 px-3 text-sm font-semibold text-zinc-900 focus:outline-none dark:bg-zinc-950 dark:text-zinc-100"
                          autoFocus
                        />
                        <button
                          type="submit"
                          aria-label="Salvar nome da ficha"
                          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-emerald-600 text-white dark:bg-emerald-500 dark:text-zinc-950"
                        >
                          <Check className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setRenamingSheetId(null)}
                          aria-label="Cancelar"
                          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-zinc-200 text-zinc-500 dark:border-zinc-700"
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </form>
                    ) : (
                      <div className="min-w-0">
                        <h3 className="font-display truncate text-lg font-bold text-zinc-900 dark:text-zinc-50">
                          {sheet.name}
                        </h3>
                        <p className="font-mono-num text-xs text-zinc-500 dark:text-zinc-400">
                          {sheet.exercises.length}{' '}
                          {sheet.exercises.length === 1
                            ? 'exercício'
                            : 'exercícios'}{' '}
                          · {totalSets}{' '}
                          {totalSets === 1 ? 'série' : 'séries'}
                        </p>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2">
                      {sheet.exercises.length > 0 && (
                        <button
                          type="button"
                          onClick={() => startWorkoutSession(sheet)}
                          className="flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
                        >
                          <Play
                            className="h-3.5 w-3.5 fill-current"
                            aria-hidden="true"
                          />
                          <span>Treinar Agora</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setRenamingSheetId(sheet.id);
                          setRenameValue(sheet.name);
                        }}
                        aria-label={`Renomear ${sheet.name}`}
                        className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-zinc-400 hover:bg-zinc-100 hover:text-zinc-800 dark:text-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteSheet(sheet.id)}
                        aria-label={`Excluir ficha ${sheet.name}`}
                        className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-zinc-400 hover:bg-zinc-100 hover:text-rose-600 dark:text-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Exercícios da ficha */}
                  <div className="mt-3">
                    {sheet.exercises.length === 0 && !isAddingHere ? (
                      <p className="py-3 text-xs text-zinc-500 dark:text-zinc-400">
                        Nenhum exercício adicionado nesta ficha ainda.
                      </p>
                    ) : (
                      <ul className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                        {sheet.exercises.map((ex) => {
                          const isEditingThis =
                            editingExercise?.sheetId === sheet.id &&
                            editingExercise.id === ex.id;

                          if (isEditingThis) {
                            return (
                              <li key={ex.id} className="py-3">
                                <form
                                  onSubmit={(e) =>
                                    handleExerciseSubmit(e, sheet.id, ex.id)
                                  }
                                  className="space-y-3 rounded-xl bg-zinc-50 p-3.5 dark:bg-zinc-950"
                                >
                                  <input
                                    type="text"
                                    value={exerciseForm.name}
                                    onChange={(e) =>
                                      setExerciseForm((prev) => ({
                                        ...prev,
                                        name: e.target.value,
                                        error: '',
                                      }))
                                    }
                                    placeholder="Nome do exercício"
                                    className="min-h-[44px] w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 focus:border-emerald-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                                    autoFocus
                                  />
                                  <div className="grid grid-cols-3 gap-2">
                                    <div>
                                      <label className="mb-1 block text-[11px] text-zinc-500">
                                        Séries
                                      </label>
                                      <input
                                        type="number"
                                        min="1"
                                        max="20"
                                        value={exerciseForm.sets}
                                        onChange={(e) =>
                                          setExerciseForm((prev) => ({
                                            ...prev,
                                            sets: e.target.value,
                                            error: '',
                                          }))
                                        }
                                        className="font-mono-num min-h-[44px] w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                                      />
                                    </div>
                                    <div>
                                      <label className="mb-1 block text-[11px] text-zinc-500">
                                        Repetições
                                      </label>
                                      <input
                                        type="text"
                                        value={exerciseForm.reps}
                                        onChange={(e) =>
                                          setExerciseForm((prev) => ({
                                            ...prev,
                                            reps: e.target.value,
                                          }))
                                        }
                                        className="font-mono-num min-h-[44px] w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                                      />
                                    </div>
                                    <div>
                                      <label className="mb-1 block text-[11px] text-zinc-500">
                                        Carga (kg)
                                      </label>
                                      <input
                                        type="text"
                                        inputMode="decimal"
                                        value={exerciseForm.weightKg}
                                        onChange={(e) =>
                                          setExerciseForm((prev) => ({
                                            ...prev,
                                            weightKg: e.target.value,
                                            error: '',
                                          }))
                                        }
                                        className="font-mono-num min-h-[44px] w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                                      />
                                    </div>
                                  </div>
                                  {exerciseForm.error && (
                                    <p
                                      role="alert"
                                      className="text-xs font-medium text-rose-600 dark:text-rose-400"
                                    >
                                      {exerciseForm.error}
                                    </p>
                                  )}
                                  <div className="flex justify-end gap-2">
                                    <button
                                      type="button"
                                      onClick={() => setEditingExercise(null)}
                                      className="min-h-[44px] rounded-lg border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                                    >
                                      Cancelar
                                    </button>
                                    <button
                                      type="submit"
                                      className="min-h-[44px] rounded-lg bg-emerald-600 px-4 text-xs font-semibold text-white dark:bg-emerald-500 dark:text-zinc-950"
                                    >
                                      Salvar
                                    </button>
                                  </div>
                                </form>
                              </li>
                            );
                          }

                          return (
                            <li
                              key={ex.id}
                              className="flex items-center justify-between gap-2 py-2.5"
                            >
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                                  {ex.name}
                                </p>
                                <p className="font-mono-num text-xs text-zinc-500 dark:text-zinc-400">
                                  {ex.sets} séries × {ex.reps} reps ·{' '}
                                  {ex.weightKg > 0
                                    ? `${formatQuantity(ex.weightKg)} kg`
                                    : 'Peso corporal'}
                                </p>
                              </div>

                              <div className="flex shrink-0 items-center">
                                <button
                                  type="button"
                                  onClick={() =>
                                    startEditExercise(sheet.id, ex)
                                  }
                                  aria-label={`Editar ${ex.name}`}
                                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-zinc-400 hover:bg-zinc-100 hover:text-zinc-800 dark:text-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                                >
                                  <Pencil
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                  />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onDeleteExercise(sheet.id, ex.id)
                                  }
                                  aria-label={`Remover ${ex.name}`}
                                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-zinc-400 hover:bg-zinc-100 hover:text-rose-600 dark:text-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-rose-400"
                                >
                                  <Trash2
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                  />
                                </button>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )}

                    {/* Formulário inline para adicionar exercício */}
                    {isAddingHere ? (
                      <form
                        onSubmit={(e) => handleExerciseSubmit(e, sheet.id)}
                        className="mt-3 space-y-3 rounded-xl border border-emerald-200 bg-zinc-50 p-4 dark:border-emerald-900/60 dark:bg-zinc-950"
                      >
                        <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                          Novo exercício em {sheet.name}
                        </p>
                        <input
                          type="text"
                          value={exerciseForm.name}
                          onChange={(e) =>
                            setExerciseForm((prev) => ({
                              ...prev,
                              name: e.target.value,
                              error: '',
                            }))
                          }
                          placeholder="Nome do exercício (ex: Supino reto)"
                          className="min-h-[44px] w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                          autoFocus
                        />

                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <label className="mb-1 block text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
                              Séries
                            </label>
                            <input
                              type="number"
                              min="1"
                              max="20"
                              value={exerciseForm.sets}
                              onChange={(e) =>
                                setExerciseForm((prev) => ({
                                  ...prev,
                                  sets: e.target.value,
                                  error: '',
                                }))
                              }
                              className="font-mono-num min-h-[44px] w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 focus:border-emerald-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                            />
                          </div>

                          <div>
                            <label className="mb-1 block text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
                              Repetições
                            </label>
                            <input
                              type="text"
                              value={exerciseForm.reps}
                              onChange={(e) =>
                                setExerciseForm((prev) => ({
                                  ...prev,
                                  reps: e.target.value,
                                }))
                              }
                              placeholder="10-12"
                              className="font-mono-num min-h-[44px] w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 focus:border-emerald-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                            />
                          </div>

                          <div>
                            <label className="mb-1 block text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
                              Carga (kg)
                            </label>
                            <input
                              type="text"
                              inputMode="decimal"
                              value={exerciseForm.weightKg}
                              onChange={(e) =>
                                setExerciseForm((prev) => ({
                                  ...prev,
                                  weightKg: e.target.value,
                                  error: '',
                                }))
                              }
                              placeholder="0"
                              className="font-mono-num min-h-[44px] w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 focus:border-emerald-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                            />
                          </div>
                        </div>

                        {exerciseForm.error && (
                          <p
                            role="alert"
                            className="text-xs font-medium text-rose-600 dark:text-rose-400"
                          >
                            {exerciseForm.error}
                          </p>
                        )}

                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setAddingInSheetId(null)}
                            className="min-h-[44px] rounded-lg border border-zinc-200 bg-white px-3.5 text-xs font-medium text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                          >
                            Cancelar
                          </button>
                          <button
                            type="submit"
                            className="min-h-[44px] rounded-lg bg-emerald-600 px-4 text-xs font-semibold text-white dark:bg-emerald-500 dark:text-zinc-950"
                          >
                            Adicionar exercício
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="mt-3 pt-1">
                        <button
                          type="button"
                          onClick={() => startAddExercise(sheet.id)}
                          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-xs font-semibold text-zinc-800 transition-colors hover:border-emerald-500 hover:bg-emerald-50 hover:text-emerald-800 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:border-emerald-500 dark:hover:bg-emerald-950/40"
                        >
                          <Plus className="h-4 w-4" aria-hidden="true" />
                          <span>Adicionar exercício</span>
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Coluna lateral: Histórico simples de treinos concluídos */}
      <aside className="rounded-2xl border border-zinc-200 bg-white p-5 lg:col-span-4 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="border-b border-zinc-100 pb-3.5 dark:border-zinc-800">
          <h2 className="font-display text-base font-bold text-zinc-900 dark:text-zinc-100">
            Treinos concluídos
          </h2>
          <p className="font-mono-num text-xs text-zinc-500 dark:text-zinc-400">
            {history.length}{' '}
            {history.length === 1
              ? 'treino registrado'
              : 'treinos registrados'}
          </p>
        </div>

        {history.length === 0 ? (
          <div className="py-10 text-center">
            <CalendarCheck2
              className="mx-auto h-7 w-7 text-zinc-400 dark:text-zinc-600"
              aria-hidden="true"
            />
            <p className="mt-2.5 text-sm font-medium text-zinc-600 dark:text-zinc-400">
              Nenhum treino concluído ainda
            </p>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-500">
              Abra uma ficha e clique em "Treinar Agora" para registrar seu
              progresso.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
            {history.map((item) => (
              <li
                key={item.id}
                className="flex items-start justify-between gap-2 py-3.5"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    {item.sheetName}
                  </p>
                  <p className="font-mono-num text-xs text-zinc-500 dark:text-zinc-400">
                    {formatActivityDateTime(item.dateIso)}
                  </p>
                  <p className="font-mono-num mt-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    {item.completedSets}/{item.totalSets} séries ·{' '}
                    {formatDurationHms(item.durationSec)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onDeleteHistoryRecord(item.id)}
                  aria-label={`Excluir registro ${item.sheetName}`}
                  className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-rose-600 dark:text-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-rose-400"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </aside>
    </div>
  );
}
