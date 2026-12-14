import { useState } from 'react';
import { Dumbbell, Navigation } from 'lucide-react';
import {
  GpsActivityRecord,
  TreinoSubTab,
  WorkoutExercise,
  WorkoutHistoryRecord,
  WorkoutSheet,
} from '../types/vitaltrack';
import { GpsTrackerSubtab } from './GpsTrackerSubtab';
import { WorkoutSubtab } from './WorkoutSubtab';

interface TreinoTabProps {
  gpsHistory: GpsActivityRecord[];
  onSaveGpsActivity: (record: Omit<GpsActivityRecord, 'id'>) => void;
  onDeleteGpsActivity: (id: string) => void;
  workoutSheets: WorkoutSheet[];
  workoutHistory: WorkoutHistoryRecord[];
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
  onDeleteWorkoutHistory: (id: string) => void;
}

export function TreinoTab({
  gpsHistory,
  onSaveGpsActivity,
  onDeleteGpsActivity,
  workoutSheets,
  workoutHistory,
  onAddSheet,
  onRenameSheet,
  onDeleteSheet,
  onAddExercise,
  onUpdateExercise,
  onDeleteExercise,
  onCompleteWorkout,
  onDeleteWorkoutHistory,
}: TreinoTabProps) {
  const [subTab, setSubTab] = useState<TreinoSubTab>('gps');

  return (
    <section className="space-y-5">
      {/* Seletor superior limpo entre GPS e Musculação / Casa */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="font-display text-balance text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl dark:text-zinc-50">
              Treino & GPS
            </h1>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              Monitore caminhadas, corridas e pedaladas por GPS ou acompanhe
              suas fichas de treino e progressão de cargas.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Modo de treino"
            className="grid grid-cols-1 gap-1 rounded-xl border border-zinc-200 bg-zinc-100 p-1 sm:grid-cols-2 lg:w-auto dark:border-zinc-800 dark:bg-zinc-950"
          >
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'gps'}
              onClick={() => setSubTab('gps')}
              className={`flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                subTab === 'gps'
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-50'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              <Navigation className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Atividade ao Ar Livre (GPS)</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'exercicios'}
              onClick={() => setSubTab('exercicios')}
              className={`flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                subTab === 'exercicios'
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-50'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              <Dumbbell className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Treinos & Exercícios</span>
            </button>
          </div>
        </div>
      </div>

      {subTab === 'gps' ? (
        <GpsTrackerSubtab
          history={gpsHistory}
          onSaveActivity={onSaveGpsActivity}
          onDeleteActivity={onDeleteGpsActivity}
        />
      ) : (
        <WorkoutSubtab
          sheets={workoutSheets}
          history={workoutHistory}
          onAddSheet={onAddSheet}
          onRenameSheet={onRenameSheet}
          onDeleteSheet={onDeleteSheet}
          onAddExercise={onAddExercise}
          onUpdateExercise={onUpdateExercise}
          onDeleteExercise={onDeleteExercise}
          onCompleteWorkout={onCompleteWorkout}
          onDeleteHistoryRecord={onDeleteWorkoutHistory}
        />
      )}
    </section>
  );
}
