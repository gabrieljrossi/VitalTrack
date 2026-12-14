import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bike,
  FlaskConical,
  Footprints,
  Pause,
  Play,
  Route,
  Square,
  Trash2,
} from 'lucide-react';
import {
  GPS_MODALITY_OPTIONS,
  GpsActivityRecord,
  GpsCoord,
  GpsModality,
} from '../types/vitaltrack';
import {
  calculatePaceMinPerKm,
  estimateGpsCalories,
  formatActivityDateTime,
  formatDistanceKm,
  formatDurationHms,
  formatPace,
  formatSpeedKmh,
  getNextSimulatedCoord,
  haversineDistanceMeters,
} from '../utils/gps';
import { formatKcal } from '../utils/nutrition';

interface GpsTrackerSubtabProps {
  history: GpsActivityRecord[];
  onSaveActivity: (record: Omit<GpsActivityRecord, 'id'>) => void;
  onDeleteActivity: (id: string) => void;
}

type TrackerStatus = 'idle' | 'running' | 'paused';

const MODALITY_ICONS: Record<GpsModality, typeof Footprints> = {
  caminhada: Footprints,
  corrida: Route,
  ciclismo: Bike,
};

function RouteTraceSvg({ coords }: { coords: GpsCoord[] }) {
  if (coords.length < 2) return null;

  const lats = coords.map((c) => c.lat);
  const lngs = coords.map((c) => c.lng);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);

  const latSpan = Math.max(maxLat - minLat, 0.00015);
  const lngSpan = Math.max(maxLng - minLng, 0.00015);

  const width = 260;
  const height = 88;
  const pad = 12;

  const points = coords
    .map((c) => {
      const x = pad + ((c.lng - minLng) / lngSpan) * (width - pad * 2);
      const y = height - pad - ((c.lat - minLat) / latSpan) * (height - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const last = coords[coords.length - 1];
  const lastX = pad + ((last.lng - minLng) / lngSpan) * (width - pad * 2);
  const lastY =
    height - pad - ((last.lat - minLat) / latSpan) * (height - pad * 2);

  return (
    <div className="mt-4 rounded-xl border border-zinc-200/80 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-950">
      <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
        <span>Trajeto capturado</span>
        <span className="font-mono-num">{coords.length} pontos</span>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-20 w-full overflow-visible"
        aria-label="Desenho do trajeto percorrido"
      >
        <polyline
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-emerald-600 dark:text-emerald-400"
          points={points}
        />
        <circle
          cx={lastX}
          cy={lastY}
          r="4.5"
          className="fill-emerald-700 dark:fill-emerald-300"
        />
      </svg>
    </div>
  );
}

export function GpsTrackerSubtab({
  history,
  onSaveActivity,
  onDeleteActivity,
}: GpsTrackerSubtabProps) {
  const [modality, setModality] = useState<GpsModality>('caminhada');
  const [status, setStatus] = useState<TrackerStatus>('idle');
  const [isSimulation, setIsSimulation] = useState(false);

  const [elapsedSec, setElapsedSec] = useState(0);
  const [distanceKm, setDistanceKm] = useState(0);
  const [coords, setCoords] = useState<GpsCoord[]>([]);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  const watchIdRef = useRef<number | null>(null);
  const lastAcceptedCoordRef = useRef<GpsCoord | null>(null);
  const simStepRef = useRef<number>(0);

  function stopGpsWatch() {
    if (
      watchIdRef.current !== null &&
      typeof navigator !== 'undefined' &&
      navigator.geolocation
    ) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  }

  // Cronômetro em segundos enquanto ativo
  useEffect(() => {
    if (status !== 'running') return;
    const interval = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [status]);

  // Gerenciamento do watchPosition real ou Modo Simulação
  useEffect(() => {
    if (status !== 'running') {
      stopGpsWatch();
      return;
    }

    if (isSimulation) {
      stopGpsWatch();
      const simTimer = window.setInterval(() => {
        simStepRef.current += 1;
        const next = getNextSimulatedCoord(
          lastAcceptedCoordRef.current,
          modality,
          simStepRef.current
        );

        if (!lastAcceptedCoordRef.current) {
          lastAcceptedCoordRef.current = next;
          setCoords([next]);
          return;
        }

        const deltaMeters = haversineDistanceMeters(
          lastAcceptedCoordRef.current,
          next
        );
        if (deltaMeters >= 3) {
          lastAcceptedCoordRef.current = next;
          setDistanceKm((prev) => prev + deltaMeters / 1000);
          setCoords((prev) => [...prev, next]);
        }
      }, 1000);

      return () => window.clearInterval(simTimer);
    }

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsError(
        'Seu navegador não oferece suporte à Geolocalização. Você pode usar o Modo Simulação abaixo para testar.'
      );
      setStatus('paused');
      return;
    }

    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        setGpsError(null);
        const nextCoord: GpsCoord = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          timestamp: position.timestamp || Date.now(),
        };

        if (!lastAcceptedCoordRef.current) {
          lastAcceptedCoordRef.current = nextCoord;
          setCoords([nextCoord]);
          return;
        }

        const deltaMeters = haversineDistanceMeters(
          lastAcceptedCoordRef.current,
          nextCoord
        );

        // Filtro anti-oscilação: ignora variações menores que 3 metros
        if (deltaMeters >= 3) {
          lastAcceptedCoordRef.current = nextCoord;
          setDistanceKm((prev) => prev + deltaMeters / 1000);
          setCoords((prev) => [...prev, nextCoord]);
        }
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setGpsError(
            'Permissão de localização bloqueada no navegador. Libere o acesso ao GPS nas configurações do site ou ative o Modo Simulação para testar.'
          );
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          setGpsError(
            'Sinal de GPS indisponível no momento. Verifique se a localização do aparelho está ligada ou use o Modo Simulação.'
          );
        } else {
          setGpsError(
            'Tempo limite ao buscar sinal de GPS. Tente novamente ao ar livre ou use o Modo Simulação.'
          );
        }
      },
      {
        enableHighAccuracy: true,
        maximumAge: 1000,
        timeout: 15000,
      }
    );

    return () => stopGpsWatch();
  }, [status, isSimulation, modality]);

  // Limpeza garantida ao desmontar
  useEffect(() => {
    return () => stopGpsWatch();
  }, []);

  useEffect(() => {
    if (!saveFeedback) return;
    const t = window.setTimeout(() => setSaveFeedback(null), 4000);
    return () => window.clearTimeout(t);
  }, [saveFeedback]);

  const avgSpeedKmh = useMemo(() => {
    if (elapsedSec <= 0 || distanceKm <= 0) return 0;
    return distanceKm / (elapsedSec / 3600);
  }, [distanceKm, elapsedSec]);

  const paceMinPerKm = useMemo(
    () => calculatePaceMinPerKm(elapsedSec, distanceKm),
    [elapsedSec, distanceKm]
  );

  const estimatedCalories = useMemo(
    () => estimateGpsCalories(modality, elapsedSec, distanceKm),
    [modality, elapsedSec, distanceKm]
  );

  function handleStart() {
    setGpsError(null);
    setSaveFeedback(null);
    setElapsedSec(0);
    setDistanceKm(0);
    setCoords([]);
    lastAcceptedCoordRef.current = null;
    simStepRef.current = 0;
    setStatus('running');
  }

  function handleTogglePause() {
    if (status === 'running') {
      setStatus('paused');
    } else if (status === 'paused') {
      // Ao retomar com GPS real, reseta âncora para evitar salto se usuário desligou/moveu pausado
      lastAcceptedCoordRef.current = null;
      setGpsError(null);
      setStatus('running');
    }
  }

  function handleFinishAndSave() {
    stopGpsWatch();
    onSaveActivity({
      modality,
      dateIso: new Date().toISOString(),
      durationSec: elapsedSec,
      distanceKm: Math.round(distanceKm * 100) / 100,
      avgSpeedKmh: Math.round(avgSpeedKmh * 10) / 10,
      paceMinPerKm,
      calories: estimatedCalories,
      isSimulated: isSimulation,
    });

    setStatus('idle');
    setElapsedSec(0);
    setDistanceKm(0);
    setCoords([]);
    lastAcceptedCoordRef.current = null;
    simStepRef.current = 0;
    setGpsError(null);
    setSaveFeedback('Atividade salva no histórico.');
  }

  function handleDiscard() {
    stopGpsWatch();
    setStatus('idle');
    setElapsedSec(0);
    setDistanceKm(0);
    setCoords([]);
    lastAcceptedCoordRef.current = null;
    simStepRef.current = 0;
    setGpsError(null);
  }

  function activateSimulationAndResume() {
    setIsSimulation(true);
    setGpsError(null);
    if (status === 'paused') {
      setStatus('running');
    }
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
      {/* Painel principal do rastreador GPS */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 lg:col-span-7 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50">
            Rastreador GPS
          </h2>

          {/* Botão discreto de Modo Simulação */}
          <button
            type="button"
            onClick={() => {
              if (status === 'idle') {
                setIsSimulation((prev) => !prev);
                setGpsError(null);
              }
            }}
            disabled={status !== 'idle'}
            title={
              status !== 'idle'
                ? 'Finalize ou descarte a atividade atual para trocar o modo'
                : 'Testar distância, velocidade e pace sem se deslocar'
            }
            className={`inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
              isSimulation
                ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                : 'border-zinc-200 bg-zinc-50 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800'
            }`}
          >
            <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {isSimulation ? 'Modo Simulação: Ativo' : 'Modo Simulação'}
            </span>
          </button>
        </div>

        {/* Seletor de modalidade */}
        <div
          role="group"
          aria-label="Escolher modalidade"
          className="mt-4 grid grid-cols-3 gap-1.5 rounded-xl border border-zinc-200 bg-zinc-100 p-1 dark:border-zinc-800 dark:bg-zinc-950"
        >
          {GPS_MODALITY_OPTIONS.map((opt) => {
            const Icon = MODALITY_ICONS[opt.id];
            const isSelected = modality === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                disabled={status !== 'idle'}
                onClick={() => setModality(opt.id)}
                className={`flex min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed ${
                  isSelected
                    ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-50'
                    : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>

        {/* Alerta claro se GPS estiver bloqueado ou indisponível */}
        {gpsError && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400"
                aria-hidden="true"
              />
              <div className="space-y-2">
                <p className="font-medium">{gpsError}</p>
                {!isSimulation && (
                  <button
                    type="button"
                    onClick={activateSimulationAndResume}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-amber-900 px-3 text-xs font-semibold text-white hover:bg-amber-800 dark:bg-amber-400 dark:text-zinc-950 dark:hover:bg-amber-300"
                  >
                    <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Ativar Modo Simulação agora</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Painel de números grandes em tempo real */}
        <div className="mt-5 rounded-2xl border border-zinc-200 bg-zinc-50 p-5 dark:border-zinc-800 dark:bg-zinc-950">
          <div className="text-center">
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Tempo decorrido
              {status === 'paused' ? ' · Pausado' : ''}
              {isSimulation && status !== 'idle' ? ' · Simulação' : ''}
            </p>
            <p className="font-mono-num mt-1 text-4xl font-bold tracking-tight text-zinc-900 sm:text-5xl dark:text-zinc-50">
              {formatDurationHms(elapsedSec)}
            </p>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-4 border-t border-zinc-200/80 pt-4 sm:grid-cols-4 dark:border-zinc-800">
            <div>
              <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Distância
              </p>
              <p className="font-mono-num mt-0.5 text-xl font-bold text-emerald-700 dark:text-emerald-400">
                {formatDistanceKm(distanceKm)}{' '}
                <span className="text-xs font-medium">km</span>
              </p>
            </div>

            <div>
              <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Velocidade média
              </p>
              <p className="font-mono-num mt-0.5 text-xl font-bold text-zinc-900 dark:text-zinc-100">
                {formatSpeedKmh(avgSpeedKmh)}{' '}
                <span className="text-xs font-medium text-zinc-500">km/h</span>
              </p>
            </div>

            <div>
              <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Ritmo (Pace)
              </p>
              <p className="font-mono-num mt-0.5 text-xl font-bold text-zinc-900 dark:text-zinc-100">
                {formatPace(paceMinPerKm)}{' '}
                <span className="text-xs font-medium text-zinc-500">
                  min/km
                </span>
              </p>
            </div>

            <div>
              <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Calorias est.
              </p>
              <p className="font-mono-num mt-0.5 text-xl font-bold text-zinc-900 dark:text-zinc-100">
                {formatKcal(estimatedCalories)}{' '}
                <span className="text-xs font-medium text-zinc-500">kcal</span>
              </p>
            </div>
          </div>

          <RouteTraceSvg coords={coords} />
        </div>

        {/* Botões de controle */}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          {status === 'idle' ? (
            <button
              type="button"
              onClick={handleStart}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 active:scale-[0.99] dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
            >
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              <span>Iniciar</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={handleTogglePause}
                className="flex min-h-[48px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-zinc-200 bg-zinc-50 px-4 text-sm font-semibold text-zinc-900 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:hover:bg-zinc-800"
              >
                {status === 'running' ? (
                  <>
                    <Pause className="h-4 w-4" aria-hidden="true" />
                    <span>Pausar</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                    <span>Retomar</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleFinishAndSave}
                className="flex min-h-[48px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
              >
                <Square className="h-4 w-4 fill-current" aria-hidden="true" />
                <span>Finalizar e Salvar</span>
              </button>

              <button
                type="button"
                onClick={handleDiscard}
                className="min-h-[48px] rounded-xl px-3 text-xs font-semibold text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-rose-600 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-rose-400"
              >
                Descartar
              </button>
            </>
          )}
        </div>

        {saveFeedback && (
          <p
            role="status"
            className="mt-3 text-center text-xs font-semibold text-emerald-700 dark:text-emerald-400"
          >
            {saveFeedback}
          </p>
        )}
      </div>

      {/* Histórico de atividades ao ar livre */}
      <aside className="rounded-2xl border border-zinc-200 bg-white p-5 lg:col-span-5 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center justify-between gap-2 border-b border-zinc-100 pb-3.5 dark:border-zinc-800">
          <div>
            <h2 className="font-display text-base font-bold text-zinc-900 dark:text-zinc-100">
              Atividades salvas
            </h2>
            <p className="font-mono-num text-xs text-zinc-500 dark:text-zinc-400">
              {history.length}{' '}
              {history.length === 1
                ? 'registro salvo'
                : 'registros salvos'}
            </p>
          </div>
        </div>

        {history.length === 0 ? (
          <div className="py-10 text-center">
            <Route
              className="mx-auto h-7 w-7 text-zinc-400 dark:text-zinc-600"
              aria-hidden="true"
            />
            <p className="mt-2.5 text-sm font-medium text-zinc-600 dark:text-zinc-400">
              Nenhuma atividade registrada ainda
            </p>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-500">
              Inicie uma caminhada, corrida ou pedalada para salvar seu tempo,
              distância e pace.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
            {history.map((item) => {
              const Icon = MODALITY_ICONS[item.modality];
              const modalityLabel =
                GPS_MODALITY_OPTIONS.find((m) => m.id === item.modality)
                  ?.label ?? item.modality;

              return (
                <li
                  key={item.id}
                  className="flex items-start justify-between gap-2 py-3.5"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                        {modalityLabel}
                        {item.isSimulated ? ' · Simulação' : ''}
                      </p>
                      <p className="font-mono-num text-xs text-zinc-500 dark:text-zinc-400">
                        {formatActivityDateTime(item.dateIso)}
                      </p>
                      <p className="font-mono-num mt-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                        {formatDistanceKm(item.distanceKm)} km ·{' '}
                        {formatDurationHms(item.durationSec)} ·{' '}
                        {formatPace(item.paceMinPerKm)} min/km ·{' '}
                        {formatKcal(item.calories)} kcal
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteActivity(item.id)}
                    aria-label={`Excluir atividade ${modalityLabel} de ${formatActivityDateTime(item.dateIso)}`}
                    className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-rose-600 dark:text-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </aside>
    </div>
  );
}
