import type { AuthUser } from "@/features/auth/types/auth.types";
import type { VacancyContractType } from "@/features/employer/types/employer.types";

export type PreferredSalaryPeriod = "mensual" | "quincenal" | "semanal";

export type PreferredWorkSchedule =
  | "lunes_a_viernes"
  | "lunes_a_sabado"
  | "fines_de_semana"
  | "flexible"
  | "rolar_turnos";

export type PreferredWorkShift =
  | "matutino"
  | "vespertino"
  | "nocturno"
  | "mixto"
  | "disponibilidad_total";

export interface ProfileJobPreferences {
  sueldo_minimo: number | null;
  sueldo_periodo: PreferredSalaryPeriod;
  tipos_contrato: VacancyContractType[];
  titulos_empleo: string[];
  horarios: PreferredWorkSchedule[];
  turnos: PreferredWorkShift[];
  disponible_inmediato: boolean | null;
}

export interface SaveJobPreferencesPayload {
  sueldo_minimo?: number | null;
  sueldo_periodo?: PreferredSalaryPeriod;
  tipos_contrato?: VacancyContractType[];
  titulos_empleo?: string[];
  horarios?: PreferredWorkSchedule[];
  turnos?: PreferredWorkShift[];
  disponible_inmediato?: boolean | null;
}

export interface ProfileUser extends AuthUser {
  celular?: string | null;
  celular_verificado?: boolean;
  celular_verificado_at?: string | null;
}

export interface ProfileDireccion {
  estado: string;
  municipio: string;
  calle: string;
  numero: string;
  colonia: string;
  cp: string;
  latitud?: number | null;
  longitud?: number | null;
}

export interface ProfileInformacion {
  universidad: string;
  titulo: string;
  inglesCodigo: string;
  inglesNivel: string | null;
  certificado: boolean;
  historia: string;
}

export interface ProfileEmpleo {
  empleos: string;
  empresa: string;
  puesto: string;
  tiempo: string;
  telefono: string;
}

export interface ProfileExperienciaYear {
  id: number;
  year_one: string;
  year_two: string;
  experiencia: string;
}

export interface FullProfile {
  usuario: ProfileUser;
  direccion: ProfileDireccion | null;
  informacion: ProfileInformacion | null;
  empleo: ProfileEmpleo | null;
  experiencias: ProfileExperienciaYear[];
  preferencias_empleo?: ProfileJobPreferences | null;
}

export interface FullProfileResponse {
  ok: boolean;
  perfil: FullProfile;
}

export const ENGLISH_LEVELS = [
  { code: "1", label: "A1", description: "Principiante" },
  { code: "2", label: "A2", description: "Básico" },
  { code: "3", label: "B1", description: "Intermedio" },
  { code: "4", label: "B2", description: "Intermedio alto" },
  { code: "5", label: "C1", description: "Avanzado" },
  { code: "6", label: "C2", description: "Dominio" },
] as const;

export const SUGGESTED_JOB_INTERESTS = [
  "Tecnología",
  "Diseño",
  "Ventas",
  "Administración",
  "Operaciones",
  "Logística",
  "Marketing",
  "Finanzas",
  "Atención al cliente",
  "Ingeniería",
  "Recursos Humanos",
  "Salud",
] as const;

export const JOB_SCHEDULE_OPTIONS: {
  id: PreferredWorkSchedule;
  label: string;
  description: string;
}[] = [
  {
    id: "lunes_a_viernes",
    label: "Lunes a viernes",
    description: "Descanso sábado y domingo",
  },
  {
    id: "lunes_a_sabado",
    label: "Lunes a sábado",
    description: "Descanso en domingo",
  },
  {
    id: "fines_de_semana",
    label: "Fines de semana",
    description: "Viernes, sábado y/o domingo",
  },
  {
    id: "flexible",
    label: "Horario flexible",
    description: "Entrada y salida adaptable",
  },
  {
    id: "rolar_turnos",
    label: "Disponibilidad para rolar",
    description: "Turnos rotativos según operación",
  },
];

export const JOB_SHIFT_OPTIONS: {
  id: PreferredWorkShift;
  label: string;
  detail: string;
}[] = [
  { id: "matutino", label: "Matutino", detail: "Mañana" },
  { id: "vespertino", label: "Vespertino", detail: "Tarde" },
  { id: "nocturno", label: "Nocturno", detail: "Noche" },
  { id: "mixto", label: "Mixto", detail: "Combinado" },
  {
    id: "disponibilidad_total",
    label: "Cualquier turno",
    detail: "Sin preferencia",
  },
];

export const SUGGESTED_JOB_TITLES = [
  "Auxiliar Administrativo",
  "Ejecutivo de Ventas",
  "Atención al Cliente",
  "Recepcionista",
  "Almacenista",
  "Chofer Repartidor",
  "Cajero",
  "Operador de Producción",
  "Auxiliar Contable",
  "Diseñador Gráfico",
  "Desarrollador de Software",
  "Community Manager",
  "Mesero / Barista",
  "Vendedor de Piso",
  "Técnico de Mantenimiento",
  "Supervisor de Operaciones",
  "Recursos Humanos",
  "Soporte Técnico",
] as const;

export const MAX_JOB_TITLES = 10;
