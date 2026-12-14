import { GpsCoord, GpsModality } from '../types/vitaltrack';

const EARTH_RADIUS_METERS = 6371000;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Calcula a distância em metros entre duas coordenadas usando a fórmula de Haversine.
 */
export function haversineDistanceMeters(
  a: Pick<GpsCoord, 'lat' | 'lng'>,
  b: Pick<GpsCoord, 'lat' | 'lng'>
): number {
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);

  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);

  const h =
    sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));

  return EARTH_RADIUS_METERS * c;
}

export function formatDurationHms(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;

  return [hours, minutes, seconds]
    .map((val) => String(val).padStart(2, '0'))
    .join(':');
}

export function formatDistanceKm(distanceKm: number): string {
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.max(0, distanceKm));
}

export function formatSpeedKmh(speedKmh: number): string {
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(Math.max(0, speedKmh));
}

export function calculatePaceMinPerKm(
  durationSec: number,
  distanceKm: number
): number | null {
  if (distanceKm < 0.01 || durationSec <= 0) return null;
  const totalMinutes = durationSec / 60;
  return totalMinutes / distanceKm;
}

export function formatPace(paceMinPerKm: number | null): string {
  if (paceMinPerKm === null || !Number.isFinite(paceMinPerKm) || paceMinPerKm <= 0) {
    return '--:--';
  }
  const capped = Math.min(paceMinPerKm, 99.99);
  const wholeMinutes = Math.floor(capped);
  let seconds = Math.round((capped - wholeMinutes) * 60);
  let mins = wholeMinutes;
  if (seconds === 60) {
    mins += 1;
    seconds = 0;
  }
  return `${String(mins).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/**
 * Estima calorias gastas combinando referência de gasto energético da modalidade (MET médio)
 * com ajuste pela distância percorrida.
 */
export function estimateGpsCalories(
  modality: GpsModality,
  durationSec: number,
  distanceKm: number
): number {
  if (durationSec <= 0) return 0;

  const hours = durationSec / 3600;
  const referenceWeightKg = 70;

  const metByModality: Record<GpsModality, number> = {
    caminhada: 3.8,
    corrida: 9.2,
    ciclismo: 7.5,
  };

  const kcalPerKmByModality: Record<GpsModality, number> = {
    caminhada: 52,
    corrida: 70,
    ciclismo: 30,
  };

  const timeBased = metByModality[modality] * referenceWeightKg * hours;
  const distanceBased = distanceKm * kcalPerKmByModality[modality];

  if (distanceKm < 0.02) {
    return Math.round(timeBased);
  }

  return Math.round((timeBased + distanceBased) / 2);
}

/**
 * Gera próximo ponto GPS simulado (deslocamento suave em circuito curvo) para testes no computador.
 */
export function getNextSimulatedCoord(
  prev: GpsCoord | null,
  modality: GpsModality,
  stepIndex: number
): GpsCoord {
  const baseLat = -23.587416; // Referência Parque Ibirapuera (SP)
  const baseLng = -46.657634;

  if (!prev) {
    return {
      lat: baseLat,
      lng: baseLng,
      timestamp: Date.now(),
    };
  }

  // Velocidade aproximada por segundo em metros
  const metersPerSecByModality: Record<GpsModality, number> = {
    caminhada: 1.5, // ~5,4 km/h
    corrida: 2.83, // ~10,2 km/h
    ciclismo: 5.83, // ~21,0 km/h
  };

  const stepMeters = metersPerSecByModality[modality];
  // Curva suave formando um trajeto realista
  const angleRad = stepIndex * 0.04;
  const dLatMeters = Math.cos(angleRad) * stepMeters;
  const dLngMeters = Math.sin(angleRad) * stepMeters;

  const latOffset = dLatMeters / 111320;
  const lngOffset =
    dLngMeters / (111320 * Math.cos((prev.lat * Math.PI) / 180));

  return {
    lat: prev.lat + latOffset,
    lng: prev.lng + lngOffset,
    timestamp: Date.now(),
  };
}

export function formatActivityDateTime(dateIso: string): string {
  try {
    const dt = new Date(dateIso);
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(dt);
  } catch {
    return dateIso;
  }
}
