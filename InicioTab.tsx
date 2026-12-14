import { useMemo } from 'react';
import {
  Calendar,
  Compass,
  Droplets,
  Flame,
  HeartPulse,
  Navigation,
  Plus,
  Scale,
  ShoppingBag,
  Utensils,
} from 'lucide-react';
import {
  BloodPressureRecord,
  DailyDiaryLog,
  GpsActivityRecord,
  HealthProfile,
  MenstrualPeriodRecord,
  MenstrualSettings,
  TabId,
  WeightRecord,
} from '../types/vitaltrack';
import { formatActivityDateTime, formatDistanceKm } from '../utils/gps';
import { formatKcal } from '../utils/nutrition';
import { classifyBloodPressure } from '../utils/storage';

interface InicioTabProps {
  onNavigateTab: (tab: TabId) => void;
  dailyLog: DailyDiaryLog;
  calorieGoal: number;
  onAdjustWater: (deltaMl: number) => void;
  healthProfile: HealthProfile;
  weightRecords: WeightRecord[];
  gpsHistory: GpsActivityRecord[];
  bpRecords: BloodPressureRecord[];
  menstrualSettings: MenstrualSettings;
  menstrualPeriods: MenstrualPeriodRecord[];
  onOpenShoppingList: () => void;
}

const BP_BADGE_CLASSES: Record<string, string> = {
  Normal:
    'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
  Elevada:
    'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
  'Hipertensão Estágio 1':
    'bg-orange-50 text-orange-800 border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800',
  'Hipertensão Estágio 2':
    'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
};

export function InicioTab({
  onNavigateTab,
  dailyLog,
  calorieGoal,
  onAdjustWater,
  healthProfile,
  weightRecords,
  gpsHistory,
  bpRecords,
  menstrualSettings,
  menstrualPeriods,
  onOpenShoppingList,
}: InicioTabProps) {
  // Saudação pelo horário do dia
  const currentHour = new Date().getHours();
  const greeting =
    currentHour < 12
      ? 'Bom dia'
      : currentHour < 18
        ? 'Boa tarde'
        : 'Boa noite';

  const todayFormatted = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  // Calorias consumidas hoje
  const consumedKcal = useMemo(() => {
    let sum = 0;
    for (const entries of Object.values(dailyLog.meals)) {
      for (const e of entries) {
        sum += e.calories;
      }
    }
    return Math.round(sum);
  }, [dailyLog]);

  const remainingKcal = calorieGoal - consumedKcal;
  const progressRatio =
    calorieGoal > 0 ? Math.min(consumedKcal / calorieGoal, 1) : 0;
  const isOverGoal = remainingKcal < 0;

  // Peso atual e variação
  const sortedWeights = useMemo(
    () =>
      [...weightRecords].sort(
        (a, b) => new Date(a.dateIso).getTime() - new Date(b.dateIso).getTime()
      ),
    [weightRecords]
  );

  const currentWeight =
    sortedWeights.length > 0
      ? sortedWeights[sortedWeights.length - 1].weightKg
      : healthProfile.initialWeightKg;

  const startWeight =
    sortedWeights.length > 0
      ? sortedWeights[0].weightKg
      : healthProfile.initialWeightKg;

  const weightDiffFromStart = Math.round((currentWeight - startWeight) * 10) / 10;
  const weightDiffFromTarget =
    Math.round((currentWeight - healthProfile.targetWeightKg) * 10) / 10;

  // Distância GPS percorrida na semana atual
  const weeklyGpsKm = useMemo(() => {
    const now = new Date();
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay()); // Domingo
    startOfWeek.setHours(0, 0, 0, 0);

    return gpsHistory
      .filter((rec) => new Date(rec.dateIso).getTime() >= startOfWeek.getTime())
      .reduce((sum, r) => sum + r.distanceKm, 0);
  }, [gpsHistory]);

  // Última pressão arterial
  const latestBp = bpRecords[0] ?? null;
  const bpClassification = latestBp
    ? classifyBloodPressure(latestBp.systolic, latestBp.diastolic)
    : null;

  // Previsão do ciclo menstrual
  const latestPeriod = menstrualPeriods[0] ?? null;
  const nextPeriodDate = useMemo(() => {
    if (!latestPeriod || !menstrualSettings.enabled) return null;
    const start = new Date(latestPeriod.startIso);
    start.setDate(start.getDate() + menstrualSettings.cycleLengthDays);
    return start;
  }, [latestPeriod, menstrualSettings]);

  return (
    <div className="space-y-6">
      {/* Saudação e Data */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              Painel Geral · VitalTrack
            </p>
            <h1 className="font-display mt-1 text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl dark:text-zinc-50">
              {greeting}, seja bem-vindo(a)!
            </h1>
            <p className="mt-0.5 text-xs capitalize text-zinc-500 dark:text-zinc-400">
              {todayFormatted}
            </p>
          </div>

          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
            <Compass className="h-6 w-6" aria-hidden="true" />
          </div>
        </div>
      </div>

      {/* Barra de Ações Rápidas */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => onNavigateTab('diario')}
          className="flex min-h-[52px] items-center justify-center gap-2.5 rounded-xl border border-zinc-200 bg-white px-4 text-xs font-semibold text-zinc-800 shadow-xs transition-colors hover:border-emerald-500 hover:bg-emerald-50 hover:text-emerald-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-emerald-500 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-300"
        >
          <Utensils className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          <span>+ Registrar Refeição</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('saude')}
          className="flex min-h-[52px] items-center justify-center gap-2.5 rounded-xl border border-zinc-200 bg-white px-4 text-xs font-semibold text-zinc-800 shadow-xs transition-colors hover:border-emerald-500 hover:bg-emerald-50 hover:text-emerald-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-emerald-500 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-300"
        >
          <Scale className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          <span>+ Registrar Peso</span>
        </button>

        <button
          type="button"
          onClick={onOpenShoppingList}
          className="flex min-h-[52px] items-center justify-center gap-2.5 rounded-xl border border-zinc-200 bg-white px-4 text-xs font-semibold text-zinc-800 shadow-xs transition-colors hover:border-emerald-500 hover:bg-emerald-50 hover:text-emerald-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-emerald-500 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-300"
        >
          <ShoppingBag className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          <span>Ver Lista de Compras</span>
        </button>
      </div>

      {/* Cartões Principais do Painel */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {/* Cartão 1: Resumo Calórico e Água */}
        <div className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 dark:border-zinc-800 dark:bg-zinc-900">
          <div>
            <div className="flex items-center justify-between gap-2 border-b border-zinc-100 pb-3 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <Flame className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <h2 className="font-display text-base font-bold text-zinc-900 dark:text-zinc-100">
                  Resumo Calórico & Água
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('diario')}
                className="text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
              >
                Abrir Diário →
              </button>
            </div>

            <div className="mt-4 flex items-baseline justify-between gap-2">
              <div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Consumido hoje
                </p>
                <p className="font-mono-num text-3xl font-bold text-zinc-900 dark:text-zinc-50">
                  {formatKcal(consumedKcal)}{' '}
                  <span className="text-sm font-normal text-zinc-500">
                    / {formatKcal(calorieGoal)} kcal
                  </span>
                </p>
              </div>

              <div className="text-right">
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Saldo</p>
                <p
                  className={`font-mono-num text-base font-bold ${
                    isOverGoal ? 'text-amber-600' : 'text-emerald-700 dark:text-emerald-400'
                  }`}
                >
                  {isOverGoal
                    ? `+${formatKcal(Math.abs(remainingKcal))} excedido`
                    : `${formatKcal(remainingKcal)} kcal`}
                </p>
              </div>
            </div>

            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
              <div
                className={`h-full rounded-full transition-transform duration-200 ${
                  isOverGoal ? 'bg-amber-500' : 'bg-emerald-600 dark:bg-emerald-500'
                }`}
                style={{
                  width: '100%',
                  transform: `scaleX(${progressRatio})`,
                  transformOrigin: 'left',
                }}
              />
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-zinc-100 pt-4 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <Droplets className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Hidratação rápida
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onAdjustWater(-250)}
                className="font-mono-num min-h-[40px] rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
              >
                -250ml
              </button>
              <button
                type="button"
                onClick={() => onAdjustWater(250)}
                className="font-mono-num min-h-[40px] rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700 dark:bg-emerald-500 dark:text-zinc-950"
              >
                +250ml
              </button>
            </div>
          </div>
        </div>

        {/* Cartão 2: Peso Atual */}
        <div className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 dark:border-zinc-800 dark:bg-zinc-900">
          <div>
            <div className="flex items-center justify-between gap-2 border-b border-zinc-100 pb-3 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <Scale className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <h2 className="font-display text-base font-bold text-zinc-900 dark:text-zinc-100">
                  Evolução de Peso
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('saude')}
                className="text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
              >
                Abrir Saúde →
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Peso Atual
                </p>
                <p className="font-mono-num mt-0.5 text-2xl font-bold text-zinc-900 dark:text-zinc-50">
                  {currentWeight} <span className="text-xs font-normal">kg</span>
                </p>
                <p
                  className={`font-mono-num mt-1 text-xs font-semibold ${
                    weightDiffFromStart <= 0 ? 'text-emerald-600' : 'text-zinc-600'
                  }`}
                >
                  {weightDiffFromStart <= 0
                    ? `${weightDiffFromStart} kg desde o início`
                    : `+${weightDiffFromStart} kg desde o início`}
                </p>
              </div>

              <div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Meta ({healthProfile.targetWeightKg} kg)
                </p>
                <p className="font-mono-num mt-0.5 text-2xl font-bold text-zinc-900 dark:text-zinc-50">
                  {Math.abs(weightDiffFromTarget)}{' '}
                  <span className="text-xs font-normal">kg</span>
                </p>
                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                  {weightDiffFromTarget > 0 ? 'para atingir a meta' : 'meta atingida!'}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5 border-t border-zinc-100 pt-4 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => onNavigateTab('saude')}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <Scale className="h-4 w-4" aria-hidden="true" />
              <span>Ver histórico e fotos de progresso</span>
            </button>
          </div>
        </div>

        {/* Cartão 3: Atividade & Treino (GPS) */}
        <div className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 dark:border-zinc-800 dark:bg-zinc-900">
          <div>
            <div className="flex items-center justify-between gap-2 border-b border-zinc-100 pb-3 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <Navigation className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <h2 className="font-display text-base font-bold text-zinc-900 dark:text-zinc-100">
                  Atividade & Treino (GPS)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('treino')}
                className="text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
              >
                Abrir Treino →
              </button>
            </div>

            <div className="mt-4">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Distância percorrida nesta semana
              </p>
              <p className="font-mono-num mt-1 text-3xl font-bold text-emerald-700 dark:text-emerald-400">
                {formatDistanceKm(weeklyGpsKm)}{' '}
                <span className="text-sm font-normal text-zinc-500">km</span>
              </p>
            </div>
          </div>

          <div className="mt-5 border-t border-zinc-100 pt-4 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => onNavigateTab('treino')}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
            >
              <Navigation className="h-4 w-4" aria-hidden="true" />
              <span>Iniciar Caminhada / Corrida (GPS)</span>
            </button>
          </div>
        </div>

        {/* Cartão 4: Saúde (Pressão e Ciclo) */}
        <div className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 dark:border-zinc-800 dark:bg-zinc-900">
          <div>
            <div className="flex items-center justify-between gap-2 border-b border-zinc-100 pb-3 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <HeartPulse className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <h2 className="font-display text-base font-bold text-zinc-900 dark:text-zinc-100">
                  Indicadores de Saúde
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('saude')}
                className="text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
              >
                Abrir Saúde →
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Pressão Arterial Recente
                  </p>
                  <p className="font-mono-num mt-0.5 text-lg font-bold text-zinc-900 dark:text-zinc-50">
                    {latestBp ? `${latestBp.systolic}/${latestBp.diastolic} mmHg` : 'Nenhum registro'}
                  </p>
                </div>
                {latestBp && bpClassification && (
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                      BP_BADGE_CLASSES[bpClassification] ?? ''
                    }`}
                  >
                    {bpClassification}
                  </span>
                )}
              </div>

              {menstrualSettings.enabled && (
                <div className="flex items-center justify-between border-t border-zinc-100 pt-3 dark:border-zinc-800">
                  <div>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      Ciclo Menstrual (Próxima previsão)
                    </p>
                    <p className="font-mono-num mt-0.5 text-sm font-bold text-zinc-900 dark:text-zinc-50">
                      {nextPeriodDate
                        ? new Intl.DateTimeFormat('pt-BR', {
                            day: '2-digit',
                            month: 'short',
                          }).format(nextPeriodDate)
                        : 'Configure o ciclo'}
                    </p>
                  </div>
                  <Calendar className="h-5 w-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                </div>
              )}
            </div>
          </div>

          <div className="mt-5 border-t border-zinc-100 pt-4 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => onNavigateTab('saude')}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <HeartPulse className="h-4 w-4" aria-hidden="true" />
              <span>Gerenciar indicadores médicos</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
