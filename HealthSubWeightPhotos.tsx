import React, { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Scale,
  Trash2,
  X,
} from 'lucide-react';
import { HealthProfile, PhotoRecord, WeightRecord } from '../types/vitaltrack';
import { formatActivityDateTime } from '../utils/gps';
import { compressImageFileToDataUrl } from '../utils/storage';

interface HealthSubWeightPhotosProps {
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
}

export function HealthSubWeightPhotos({
  profile,
  onUpdateProfile,
  weightRecords,
  onAddWeightRecord,
  onDeleteWeightRecord,
  photoRecords,
  onAddPhotoRecord,
  onDeletePhotoRecord,
}: HealthSubWeightPhotosProps) {
  // Edição de Perfil
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [heightInput, setHeightInput] = useState(String(profile.heightCm));
  const [initialWeightInput, setInitialWeightInput] = useState(
    String(profile.initialWeightKg)
  );
  const [targetWeightInput, setTargetWeightInput] = useState(
    String(profile.targetWeightKg)
  );
  const [profileError, setProfileError] = useState('');

  // Registrar Pesagem
  const [showWeightModal, setShowWeightModal] = useState(false);
  const [newWeightVal, setNewWeightVal] = useState('');
  const [newWeightDate, setNewWeightDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [weightError, setWeightError] = useState('');

  // Registrar Foto
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [photoWeightVal, setPhotoWeightVal] = useState('');
  const [photoNotes, setPhotoNotes] = useState('');
  const [photoDate, setPhotoDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [isCompressing, setIsCompressing] = useState(false);
  const [photoError, setPhotoError] = useState('');

  // Comparador Antes e Depois
  const sortedPhotos = [...photoRecords].sort(
    (a, b) => new Date(a.dateIso).getTime() - new Date(b.dateIso).getTime()
  );
  const [compareBeforeId, setCompareBeforeId] = useState<string>(
    sortedPhotos[0]?.id ?? ''
  );
  const [compareAfterId, setCompareAfterId] = useState<string>(
    sortedPhotos[sortedPhotos.length - 1]?.id ?? ''
  );

  useEffect(() => {
    if (sortedPhotos.length > 0) {
      if (!compareBeforeId || !sortedPhotos.some((p) => p.id === compareBeforeId)) {
        setCompareBeforeId(sortedPhotos[0].id);
      }
      if (
        !compareAfterId ||
        !sortedPhotos.some((p) => p.id === compareAfterId)
      ) {
        setCompareAfterId(sortedPhotos[sortedPhotos.length - 1].id);
      }
    }
  }, [sortedPhotos, compareBeforeId, compareAfterId]);

  // Canvas ref para gráfico de peso
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const sortedWeights = [...weightRecords].sort(
    (a, b) => new Date(a.dateIso).getTime() - new Date(b.dateIso).getTime()
  );

  const currentWeight =
    sortedWeights.length > 0
      ? sortedWeights[sortedWeights.length - 1].weightKg
      : profile.initialWeightKg;

  const heightM = profile.heightCm / 100;
  const currentImc =
    heightM > 0 ? currentWeight / (heightM * heightM) : 0;

  function getImcCategory(imc: number): { label: string; color: string } {
    if (imc <= 0) return { label: 'Calculando...', color: 'text-zinc-500' };
    if (imc < 18.5) return { label: 'Abaixo do peso', color: 'text-amber-600' };
    if (imc < 25) return { label: 'Peso normal', color: 'text-emerald-600' };
    if (imc < 30) return { label: 'Sobrepeso', color: 'text-amber-600' };
    return { label: 'Obesidade', color: 'text-rose-600' };
  }

  const imcStatus = getImcCategory(currentImc);

  // Desenhar gráfico de peso no Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    if (sortedWeights.length < 2) {
      ctx.fillStyle = '#71717a';
      ctx.font = '12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        'Adicione pelo menos 2 pesagens para visualizar o gráfico de evolução',
        width / 2,
        height / 2
      );
      return;
    }

    const weights = sortedWeights.map((w) => w.weightKg);
    const minW = Math.min(...weights) - 2;
    const maxW = Math.max(...weights) + 2;
    const rangeW = Math.max(maxW - minW, 1);

    const padding = 36;
    const graphW = width - padding * 2;
    const graphH = height - padding * 2;

    // Linhas de grade
    ctx.strokeStyle = '#e4e4e7';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padding, padding);
    ctx.lineTo(padding, height - padding);
    ctx.lineTo(width - padding, height - padding);
    ctx.stroke();

    const points = sortedWeights.map((item, idx) => {
      const x =
        padding + (idx / (sortedWeights.length - 1)) * graphW;
      const y =
        height - padding - ((item.weightKg - minW) / rangeW) * graphH;
      return { x, y, weight: item.weightKg, date: item.dateIso };
    });

    // Gradiente sob a linha
    const grad = ctx.createLinearGradient(0, padding, 0, height - padding);
    grad.addColorStop(0, 'rgba(16, 185, 129, 0.25)');
    grad.addColorStop(1, 'rgba(16, 185, 129, 0.0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(points[0].x, height - padding);
    points.forEach((p) => ctx.lineTo(p.x, p.y));
    ctx.lineTo(points[points.length - 1].x, height - padding);
    ctx.closePath();
    ctx.fill();

    // Linha principal
    ctx.strokeStyle = '#059669';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    points.forEach((p, idx) => {
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();

    // Pontos
    points.forEach((p) => {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#059669';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
  }, [sortedWeights]);

  function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    const h = Number(heightInput.replace(',', '.').trim());
    const initW = Number(initialWeightInput.replace(',', '.').trim());
    const targetW = Number(targetWeightInput.replace(',', '.').trim());

    if (!Number.isFinite(h) || h < 100 || h > 250) {
      setProfileError('Informe uma altura válida em cm (ex: 170).');
      return;
    }
    if (!Number.isFinite(initW) || initW < 30 || initW > 300) {
      setProfileError('Informe um peso inicial válido em kg.');
      return;
    }
    if (!Number.isFinite(targetW) || targetW < 30 || targetW > 300) {
      setProfileError('Informe uma meta de peso válida em kg.');
      return;
    }

    onUpdateProfile({
      heightCm: Math.round(h * 10) / 10,
      initialWeightKg: Math.round(initW * 10) / 10,
      targetWeightKg: Math.round(targetW * 10) / 10,
    });
    setIsEditingProfile(false);
    setProfileError('');
  }

  function handleSaveWeight(e: FormEvent) {
    e.preventDefault();
    const val = Number(newWeightVal.replace(',', '.').trim());
    if (!Number.isFinite(val) || val < 20 || val > 400) {
      setWeightError('Informe um peso válido em kg.');
      return;
    }
    const dateIso = newWeightDate
      ? new Date(newWeightDate).toISOString()
      : new Date().toISOString();

    onAddWeightRecord(Math.round(val * 10) / 10, dateIso);
    setShowWeightModal(false);
    setNewWeightVal('');
    setWeightError('');
  }

  async function handlePhotoFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    setIsCompressing(true);
    setPhotoError('');

    try {
      const compressedUrl = await compressImageFileToDataUrl(file, 600, 0.8);
      setPhotoPreviewUrl(compressedUrl);
    } catch {
      setPhotoError('Não foi possível processar a imagem selecionada.');
    } finally {
      setIsCompressing(false);
    }
  }

  function handleSavePhoto(e: FormEvent) {
    e.preventDefault();
    if (!photoPreviewUrl) {
      setPhotoError('Selecione uma foto para enviar.');
      return;
    }

    const wNum = photoWeightVal.trim()
      ? Number(photoWeightVal.replace(',', '.').trim())
      : null;
    const dateIso = photoDate
      ? new Date(photoDate).toISOString()
      : new Date().toISOString();

    onAddPhotoRecord(
      photoPreviewUrl,
      wNum !== null && Number.isFinite(wNum) ? Math.round(wNum * 10) / 10 : null,
      dateIso,
      photoNotes.trim() || undefined
    );

    setShowPhotoModal(false);
    setPhotoFile(null);
    setPhotoPreviewUrl(null);
    setPhotoWeightVal('');
    setPhotoNotes('');
    setPhotoError('');
  }

  const beforePhoto = photoRecords.find((p) => p.id === compareBeforeId);
  const afterPhoto = photoRecords.find((p) => p.id === compareAfterId);

  return (
    <div className="space-y-6">
      {/* Resumo do Perfil e IMC */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50">
                Perfil Corporal & IMC
              </h2>
              <button
                type="button"
                onClick={() => {
                  setHeightInput(String(profile.heightCm));
                  setInitialWeightInput(String(profile.initialWeightKg));
                  setTargetWeightInput(String(profile.targetWeightKg));
                  setProfileError('');
                  setIsEditingProfile(true);
                }}
                aria-label="Editar perfil"
                className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-800 dark:text-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
              >
                <Pencil className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <p className="font-mono-num mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Altura: {profile.heightCm} cm · Inicial: {profile.initialWeightKg}{' '}
              kg · Meta: {profile.targetWeightKg} kg
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="rounded-xl border border-zinc-100 bg-zinc-50 px-4 py-2.5 text-right dark:border-zinc-800 dark:bg-zinc-950">
              <p className="text-[11px] font-medium text-zinc-500">IMC Atual</p>
              <p className="font-mono-num text-lg font-bold text-zinc-900 dark:text-zinc-50">
                {currentImc > 0 ? currentImc.toFixed(1) : '--'}
              </p>
              <p className={`text-[11px] font-semibold ${imcStatus.color}`}>
                {imcStatus.label}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setNewWeightVal(String(currentWeight));
                setWeightError('');
                setShowWeightModal(true);
              }}
              className="flex min-h-[48px] items-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
            >
              <Scale className="h-4 w-4" aria-hidden="true" />
              <span>Registrar Pesagem</span>
            </button>
          </div>
        </div>

        {/* Modal editar perfil */}
        {isEditingProfile && (
          <form
            onSubmit={handleSaveProfile}
            className="mt-5 space-y-4 rounded-xl border border-emerald-200 bg-zinc-50 p-4 dark:border-emerald-900/60 dark:bg-zinc-950"
          >
            <h3 className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
              Atualizar dados do perfil
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
                  Altura (cm)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={heightInput}
                  onChange={(e) => setHeightInput(e.target.value)}
                  className="font-mono-num min-h-[44px] w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
                  Peso Inicial (kg)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={initialWeightInput}
                  onChange={(e) => setInitialWeightInput(e.target.value)}
                  className="font-mono-num min-h-[44px] w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
                  Meta de Peso (kg)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={targetWeightInput}
                  onChange={(e) => setTargetWeightInput(e.target.value)}
                  className="font-mono-num min-h-[44px] w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>
            </div>

            {profileError && (
              <p role="alert" className="text-xs font-medium text-rose-600">
                {profileError}
              </p>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsEditingProfile(false)}
                className="min-h-[40px] rounded-lg border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="min-h-[40px] rounded-lg bg-emerald-600 px-4 text-xs font-semibold text-white dark:bg-emerald-500 dark:text-zinc-950"
              >
                Salvar perfil
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Gráfico de Evolução de Peso + Histórico */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 lg:col-span-8 dark:border-zinc-800 dark:bg-zinc-900">
          <h3 className="font-display text-base font-bold text-zinc-900 dark:text-zinc-100">
            Curva de Evolução do Peso
          </h3>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            Acompanhamento temporal das suas pesagens.
          </p>

          <div className="mt-4 overflow-hidden rounded-xl border border-zinc-200/80 bg-zinc-50 p-2 dark:border-zinc-800 dark:bg-zinc-950">
            <canvas
              ref={canvasRef}
              width={650}
              height={220}
              className="h-52 w-full object-contain"
            />
          </div>
        </div>

        <aside className="rounded-2xl border border-zinc-200 bg-white p-5 lg:col-span-4 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="border-b border-zinc-100 pb-3 dark:border-zinc-800">
            <h3 className="font-display text-base font-bold text-zinc-900 dark:text-zinc-100">
              Histórico de Pesagens
            </h3>
            <p className="font-mono-num text-xs text-zinc-500 dark:text-zinc-400">
              {weightRecords.length}{' '}
              {weightRecords.length === 1 ? 'registro' : 'registros'}
            </p>
          </div>

          {weightRecords.length === 0 ? (
            <p className="py-6 text-center text-xs text-zinc-500 dark:text-zinc-400">
              Nenhuma pesagem registrada ainda.
            </p>
          ) : (
            <ul className="max-h-60 divide-y divide-zinc-100 overflow-y-auto dark:divide-zinc-800/80">
              {[...weightRecords]
                .sort(
                  (a, b) =>
                    new Date(b.dateIso).getTime() -
                    new Date(a.dateIso).getTime()
                )
                .map((w) => (
                  <li
                    key={w.id}
                    className="flex items-center justify-between py-2.5"
                  >
                    <div>
                      <p className="font-mono-num text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                        {w.weightKg} kg
                      </p>
                      <p className="font-mono-num text-xs text-zinc-500 dark:text-zinc-400">
                        {formatActivityDateTime(w.dateIso)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onDeleteWeightRecord(w.id)}
                      aria-label="Excluir pesagem"
                      className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-rose-600 dark:text-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
            </ul>
          )}
        </aside>
      </div>

      {/* Seção Evolução por Fotos & Comparador Antes e Depois */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50">
              Evolução por Fotos
            </h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              Envie fotos de progresso. As imagens são compactadas
              automaticamente para otimizar o armazenamento do navegador.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setPhotoFile(null);
              setPhotoPreviewUrl(null);
              setPhotoWeightVal('');
              setPhotoNotes('');
              setPhotoError('');
              setShowPhotoModal(true);
            }}
            className="flex min-h-[48px] items-center gap-2 rounded-xl bg-zinc-900 px-5 text-sm font-semibold text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            <span>Enviar Nova Foto</span>
          </button>
        </div>

        {/* Comparador Antes e Depois lado a lado */}
        {photoRecords.length >= 2 && (
          <div className="mt-6 rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-950">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h4 className="font-display text-sm font-bold text-zinc-900 dark:text-zinc-100">
                Comparador Antes e Depois
              </h4>

              <div className="flex flex-wrap items-center gap-3">
                <div>
                  <label className="mr-2 text-xs font-medium text-zinc-500">
                    Antes:
                  </label>
                  <select
                    value={compareBeforeId}
                    onChange={(e) => setCompareBeforeId(e.target.value)}
                    className="min-h-[38px] rounded-lg border border-zinc-200 bg-white px-2.5 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                  >
                    {sortedPhotos.map((p) => (
                      <option key={p.id} value={p.id}>
                        {formatActivityDateTime(p.dateIso).slice(0, 10)}
                        {p.weightKg ? ` (${p.weightKg}kg)` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mr-2 text-xs font-medium text-zinc-500">
                    Depois:
                  </label>
                  <select
                    value={compareAfterId}
                    onChange={(e) => setCompareAfterId(e.target.value)}
                    className="min-h-[38px] rounded-lg border border-zinc-200 bg-white px-2.5 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                  >
                    {sortedPhotos.map((p) => (
                      <option key={p.id} value={p.id}>
                        {formatActivityDateTime(p.dateIso).slice(0, 10)}
                        {p.weightKg ? ` (${p.weightKg}kg)` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
                <div className="border-b border-zinc-100 px-3.5 py-2 text-xs font-semibold text-zinc-700 dark:border-zinc-800 dark:text-zinc-300">
                  Antes:{' '}
                  {beforePhoto
                    ? formatActivityDateTime(beforePhoto.dateIso)
                    : '--'}
                  {beforePhoto?.weightKg ? ` · ${beforePhoto.weightKg} kg` : ''}
                </div>
                <div className="flex h-72 items-center justify-center bg-zinc-100 dark:bg-zinc-950">
                  {beforePhoto ? (
                    <img
                      src={beforePhoto.photoDataUrl}
                      alt="Foto Antes"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="text-xs text-zinc-400">Sem foto</span>
                  )}
                </div>
              </div>

              <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
                <div className="border-b border-zinc-100 px-3.5 py-2 text-xs font-semibold text-zinc-700 dark:border-zinc-800 dark:text-zinc-300">
                  Depois:{' '}
                  {afterPhoto
                    ? formatActivityDateTime(afterPhoto.dateIso)
                    : '--'}
                  {afterPhoto?.weightKg ? ` · ${afterPhoto.weightKg} kg` : ''}
                </div>
                <div className="flex h-72 items-center justify-center bg-zinc-100 dark:bg-zinc-950">
                  {afterPhoto ? (
                    <img
                      src={afterPhoto.photoDataUrl}
                      alt="Foto Depois"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="text-xs text-zinc-400">Sem foto</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Galeria de fotos */}
        <div className="mt-6">
          <h4 className="font-display text-sm font-bold text-zinc-900 dark:text-zinc-100">
            Galeria de Progresso
          </h4>
          {photoRecords.length === 0 ? (
            <p className="py-6 text-center text-xs text-zinc-500 dark:text-zinc-400">
              Nenhuma foto enviada ainda.
            </p>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {photoRecords.map((p) => (
                <div
                  key={p.id}
                  className="group relative overflow-hidden rounded-xl border border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <div className="h-44 w-full">
                    <img
                      src={p.photoDataUrl}
                      alt="Progresso"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-2.5 text-white">
                    <p className="font-mono-num text-[11px] font-medium">
                      {formatActivityDateTime(p.dateIso).slice(0, 10)}
                    </p>
                    {p.weightKg && (
                      <p className="font-mono-num text-xs font-bold">
                        {p.weightKg} kg
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeletePhotoRecord(p.id)}
                    aria-label="Excluir foto"
                    className="absolute top-2 right-2 flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg bg-black/60 text-white opacity-0 transition-opacity group-hover:opacity-100 hover:bg-rose-600"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Modal Registrar Pesagem */}
      {showWeightModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => setShowWeightModal(false)}
        >
          <div
            className="w-full max-w-md rounded-t-3xl border border-zinc-200 bg-white p-6 shadow-xl sm:rounded-2xl dark:border-zinc-800 dark:bg-zinc-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3 dark:border-zinc-800">
              <h3 className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50">
                Registrar Pesagem
              </h3>
              <button
                type="button"
                onClick={() => setShowWeightModal(false)}
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSaveWeight} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Data da pesagem
                </label>
                <input
                  type="date"
                  value={newWeightDate}
                  onChange={(e) => setNewWeightDate(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Peso (kg)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={newWeightVal}
                  onChange={(e) => {
                    setNewWeightVal(e.target.value);
                    setWeightError('');
                  }}
                  placeholder="Ex: 74.5"
                  className="font-mono-num min-h-[48px] w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-base font-semibold text-zinc-900 focus:border-emerald-600 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                  autoFocus
                />
              </div>

              {weightError && (
                <p role="alert" className="text-xs font-medium text-rose-600">
                  {weightError}
                </p>
              )}

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowWeightModal(false)}
                  className="min-h-[44px] rounded-xl border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white dark:bg-emerald-500 dark:text-zinc-950"
                >
                  Salvar pesagem
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Enviar Foto */}
      {showPhotoModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => setShowPhotoModal(false)}
        >
          <div
            className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-zinc-200 bg-white shadow-xl sm:rounded-2xl dark:border-zinc-800 dark:bg-zinc-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4 dark:border-zinc-800">
              <h3 className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50">
                Enviar Foto de Progresso
              </h3>
              <button
                type="button"
                onClick={() => setShowPhotoModal(false)}
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form
              onSubmit={handleSavePhoto}
              className="flex-1 space-y-4 overflow-y-auto p-5"
            >
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Selecionar Imagem
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoFileChange}
                  className="min-h-[44px] w-full text-xs text-zinc-600 file:mr-4 file:min-h-[40px] file:rounded-xl file:border-0 file:bg-emerald-50 file:px-4 file:text-xs file:font-semibold file:text-emerald-700 hover:file:bg-emerald-100 dark:text-zinc-400 dark:file:bg-emerald-950 dark:file:text-emerald-300"
                />
              </div>

              {isCompressing && (
                <p className="text-xs text-emerald-600">
                  Comprimindo imagem...
                </p>
              )}

              {photoPreviewUrl && (
                <div className="flex h-52 items-center justify-center overflow-hidden rounded-xl border border-zinc-200 bg-zinc-950 dark:border-zinc-800">
                  <img
                    src={photoPreviewUrl}
                    alt="Prévia"
                    className="h-full w-full object-contain"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Data da foto
                  </label>
                  <input
                    type="date"
                    value={photoDate}
                    onChange={(e) => setPhotoDate(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Peso no dia (kg, opcional)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={photoWeightVal}
                    onChange={(e) => setPhotoWeightVal(e.target.value)}
                    placeholder="Ex: 74.2"
                    className="font-mono-num min-h-[44px] w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Observações (opcional)
                </label>
                <input
                  type="text"
                  value={photoNotes}
                  onChange={(e) => setPhotoNotes(e.target.value)}
                  placeholder="Ex: Jejum matinal"
                  className="min-h-[44px] w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </div>

              {photoError && (
                <p role="alert" className="text-xs font-medium text-rose-600">
                  {photoError}
                </p>
              )}

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPhotoModal(false)}
                  className="min-h-[44px] rounded-xl border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={!photoPreviewUrl || isCompressing}
                  className="min-h-[44px] rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white disabled:opacity-50 dark:bg-emerald-500 dark:text-zinc-950"
                >
                  Salvar foto
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
