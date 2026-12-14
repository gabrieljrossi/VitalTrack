import { useState } from 'react';
import { Calendar, HeartPulse, Info, Scale } from 'lucide-react';
import {
  BloodPressureRecord,
  HealthProfile,
  HealthSubTab,
  MenstrualPeriodRecord,
  MenstrualSettings,
  PhotoRecord,
  WeightRecord,
} from '../types/vitaltrack';
import { HealthSubBloodPressure } from './HealthSubBloodPressure';
import { HealthSubMenstrual } from './HealthSubMenstrual';
import { HealthSubWeightPhotos } from './HealthSubWeightPhotos';

interface SaudeTabProps {
  profile: HealthProfile;
  onUpdateProfile: (profile: HealthProfile) => void;
  weightRecords: WeightRecord[];
  onAddWeightRecord: (weightKg: number, dateIso: string) => void;
  onDeleteWeightRecord: (id: string) => void;
  photoRecords: PhotoRecord[];
  onAddPhotoRecord: (
    photoDataUrl: string,
    weightKg: number | null,
    dateIso: string,
    notes?: string
  ) => void;
  onDeletePhotoRecord: (id: string) => void;
  bpRecords: BloodPressureRecord[];
  onAddBpRecord: (
    systolic: number,
    diastolic: number,
    bpm: number | null,
    observation: string | null,
    dateIso: string
  ) => void;
  onDeleteBpRecord: (id: string) => void;
  menstrualSettings: MenstrualSettings;
  onUpdateMenstrualSettings: (settings: MenstrualSettings) => void;
  menstrualPeriods: MenstrualPeriodRecord[];
  onAddMenstrualPeriod: (startIso: string, notes?: string) => void;
  onCloseMenstrualPeriod: (periodId: string, endIso: string) => void;
  onDeleteMenstrualPeriod: (id: string) => void;
}

export function SaudeTab({
  profile,
  onUpdateProfile,
  weightRecords,
  onAddWeightRecord,
  onDeleteWeightRecord,
  photoRecords,
  onAddPhotoRecord,
  onDeletePhotoRecord,
  bpRecords,
  onAddBpRecord,
  onDeleteBpRecord,
  menstrualSettings,
  onUpdateMenstrualSettings,
  menstrualPeriods,
  onAddMenstrualPeriod,
  onCloseMenstrualPeriod,
  onDeleteMenstrualPeriod,
}: SaudeTabProps) {
  const [subTab, setSubTab] = useState<HealthSubTab>('peso_fotos');

  return (
    <section className="space-y-5">
      {/* Aviso discreto médico e seletor de sub-abas */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-start gap-3 rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-3.5 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
          <p className="font-medium">
            Ferramenta para registro pessoal. Não substitui acompanhamento médico.
          </p>
        </div>

        <div className="mt-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="font-display text-balance text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl dark:text-zinc-50">
              Controle de Saúde
            </h1>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              Evolução física, peso, fotos, pressão arterial e ciclo menstrual.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Sub-abas de saúde"
            className="grid grid-cols-1 gap-1 rounded-xl border border-zinc-200 bg-zinc-100 p-1 sm:grid-cols-3 lg:w-auto dark:border-zinc-800 dark:bg-zinc-950"
          >
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'peso_fotos'}
              onClick={() => setSubTab('peso_fotos')}
              className={`flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                subTab === 'peso_fotos'
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-50'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              <Scale className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Peso & Fotos</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'pressao'}
              onClick={() => setSubTab('pressao')}
              className={`flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                subTab === 'pressao'
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-50'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              <HeartPulse
                className="h-3.5 w-3.5 shrink-0"
                aria-hidden="true"
              />
              <span>Pressão Arterial</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'ciclo'}
              onClick={() => setSubTab('ciclo')}
              className={`flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                subTab === 'ciclo'
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-50'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Ciclo Menstrual</span>
            </button>
          </div>
        </div>
      </div>

      {subTab === 'peso_fotos' && (
        <HealthSubWeightPhotos
          profile={profile}
          onUpdateProfile={onUpdateProfile}
          weightRecords={weightRecords}
          onAddWeightRecord={(weightKg, dateIso) =>
            onAddWeightRecord(weightKg, dateIso)
          }
          onDeleteWeightRecord={onDeleteWeightRecord}
          photoRecords={photoRecords}
          onAddPhotoRecord={onAddPhotoRecord}
          onDeletePhotoRecord={onDeletePhotoRecord}
        />
      )}

      {subTab === 'pressao' && (
        <HealthSubBloodPressure
          records={bpRecords}
          onAddRecord={onAddBpRecord}
          onDeleteRecord={onDeleteBpRecord}
        />
      )}

      {subTab === 'ciclo' && (
        <HealthSubMenstrual
          settings={menstrualSettings}
          onUpdateSettings={onUpdateMenstrualSettings}
          periods={menstrualPeriods}
          onAddPeriod={onAddMenstrualPeriod}
          onClosePeriod={onCloseMenstrualPeriod}
          onDeletePeriod={onDeleteMenstrualPeriod}
        />
      )}
    </section>
  );
}
