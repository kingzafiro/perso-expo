import { isRunningInExpoGo } from "expo";
import * as Calendar from "expo-calendar";
import { Platform } from "react-native";

import type { InterviewPass } from "@/features/employer/types/interviews.types";

const MONTHS_ES: Record<string, number> = {
  ene: 0,
  feb: 1,
  mar: 2,
  abr: 3,
  may: 4,
  jun: 5,
  jul: 6,
  ago: 7,
  sep: 8,
  oct: 9,
  nov: 10,
  dic: 11,
};

const INTERVIEW_DURATION_MS = 60 * 60 * 1000;

export type AddInterviewToCalendarResult =
  | { ok: true; action: "saved" | "done" | "canceled" }
  | {
      ok: false;
      reason:
        | "unsupported"
        | "permission-denied"
        | "invalid-date"
        | "no-calendar"
        | "error";
      message: string;
    };

/**
 * Convierte el texto de fecha de la entrevista (por ejemplo
 * "Lunes 1 de dic · 9:00 a. m.") en una fecha real.
 *
 * El backend no guarda el año en ese texto, así que se infiere a partir de la
 * fecha de creación de la entrevista. Si la cita parece ser del año siguiente,
 * se ajusta para no crear eventos en el pasado.
 */
function parseInterviewDateTime(
  raw: string,
  createdAt: string | null,
): Date | null {
  const text = raw.trim();
  if (!text) return null;

  if (/^\d{4}-\d{2}-\d{2}T/.test(text)) {
    const isoDate = new Date(text);
    return Number.isNaN(isoDate.getTime()) ? null : isoDate;
  }

  const match = text.match(
    /(\d{1,2})\s+de\s+([a-záéíóúñ]+)\.?\s*[·-]\s*(\d{1,2}):(\d{2})\s*([ap])\.?\s*m\.?/i,
  );
  if (!match) return null;

  const day = Number(match[1]);
  const month = MONTHS_ES[match[2].slice(0, 3).toLowerCase()];
  const hour12 = Number(match[3]);
  const minutes = Number(match[4]);
  const period = match[5].toLowerCase();

  if (!Number.isFinite(day) || month === undefined) return null;
  if (!Number.isFinite(hour12) || !Number.isFinite(minutes)) return null;

  const hours = period === "p" ? (hour12 % 12) + 12 : hour12 % 12;

  const createdAtDate = createdAt ? new Date(createdAt) : null;
  const baseDate =
    createdAtDate && !Number.isNaN(createdAtDate.getTime())
      ? createdAtDate
      : new Date();

  let year = baseDate.getFullYear();
  let date = new Date(year, month, day, hours, minutes, 0, 0);

  if (
    createdAtDate &&
    !Number.isNaN(createdAtDate.getTime()) &&
    date.getTime() < createdAtDate.getTime() - 24 * 60 * 60 * 1000
  ) {
    year += 1;
    date = new Date(year, month, day, hours, minutes, 0, 0);
  } else if (
    !createdAtDate &&
    date.getTime() < Date.now() - 30 * 24 * 60 * 60 * 1000
  ) {
    date = new Date(year + 1, month, day, hours, minutes, 0, 0);
  }

  return Number.isNaN(date.getTime()) ? null : date;
}

function buildCalendarNotes(item: InterviewPass): string {
  const lines = [
    item.empresa?.nombre_comercial
      ? `Empresa: ${item.empresa.nombre_comercial}`
      : null,
    item.vacante?.titulo ? `Puesto: ${item.vacante.titulo}` : null,
    `Dirección: ${item.direccion_oficina}`,
    item.referencias ? `Indicaciones: ${item.referencias}` : null,
    `Código de pase: ${item.codigo_corto}`,
    "Entrevista agendada desde Perso.",
  ];

  return lines.filter(Boolean).join("\n");
}

/**
 * Abre el calendario del sistema con la entrevista precargada para que el
 * usuario confirme su guardado. En iOS se presenta el editor de Apple Calendar.
 */
export async function addInterviewToCalendar(
  item: InterviewPass,
): Promise<AddInterviewToCalendarResult> {
  if (Platform.OS === "web") {
    return {
      ok: false,
      reason: "unsupported",
      message:
        "Guardar en el calendario solo está disponible en la app para iOS y Android.",
    };
  }

  if (isRunningInExpoGo()) {
    return {
      ok: false,
      reason: "unsupported",
      message:
        "Guardar en el calendario requiere un Development Build o la app instalada desde la tienda.",
    };
  }

  const startDate = parseInterviewDateTime(item.fecha_hora, item.createdAt);
  if (!startDate) {
    return {
      ok: false,
      reason: "invalid-date",
      message:
        "No pudimos leer la fecha de la entrevista. Pide a la empresa que la actualice.",
    };
  }

  try {
    const available = await Calendar.isAvailableAsync();
    if (!available) {
      return {
        ok: false,
        reason: "unsupported",
        message: "El calendario no está disponible en este dispositivo.",
      };
    }

    const permission = await Calendar.requestCalendarPermissions(true);
    if (!permission.granted) {
      return {
        ok: false,
        reason: "permission-denied",
        message:
          "Activa el permiso de Calendario en los ajustes de tu dispositivo para guardar la entrevista.",
      };
    }

    const calendars = await Calendar.getCalendars(Calendar.EntityTypes.EVENT);
    const writableCalendars = calendars.filter(
      (calendar) => calendar.allowsModifications,
    );
    const targetCalendar =
      writableCalendars.find((calendar) => calendar.isPrimary) ??
      writableCalendars[0] ??
      calendars[0];

    if (!targetCalendar) {
      return {
        ok: false,
        reason: "no-calendar",
        message:
          "No encontramos un calendario disponible en tu dispositivo para guardar la entrevista.",
      };
    }

    const endDate = new Date(startDate.getTime() + INTERVIEW_DURATION_MS);
    const result = await targetCalendar.addEventWithForm({
      title: item.vacante?.titulo
        ? `Entrevista · ${item.vacante.titulo}`
        : "Entrevista en Perso",
      startDate,
      endDate,
      allDay: false,
      location: item.direccion_oficina,
      notes: buildCalendarNotes(item),
      alarms: [{ relativeOffset: -60 }],
    });

    return {
      ok: true,
      action: result.action === "deleted" ? "canceled" : result.action,
    };
  } catch {
    return {
      ok: false,
      reason: "error",
      message:
        "No pudimos abrir tu calendario. Intenta nuevamente en unos segundos.",
    };
  }
}
