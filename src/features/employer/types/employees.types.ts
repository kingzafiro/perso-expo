import type { ApplicantCommuteInfo } from "./applicant-profile.types";

export type EmployeeMembershipStatus =
  | "invitado"
  | "activo"
  | "rechazado"
  | "cancelado"
  | "baja";

export interface CompanyPosition {
  id_puesto: number;
  id_empresa: number;
  nombre: string;
  area: string;
  descripcion: string;
  empleados_activos: number;
  invitados_pendientes: number;
  createdAt: string | null;
}

export interface SavePositionInput {
  nombre: string;
  area?: string;
  descripcion?: string;
}

export interface LookupEmployeeCandidateResult {
  id_usuario: number;
  nombre_completo: string;
  foto_perfil: string | null;
  email_enmascarado: string;
  celular_enmascarado: string | null;
  celular_verificado: boolean;
  estado_en_empresa: EmployeeMembershipStatus | null;
  puesto_actual: string | null;
}

export interface CompanyEmployeeSummary {
  id_empresa_empleado: number;
  id_empresa: number;
  id_usuario: number;
  id_puesto: number | null;
  puesto_nombre: string;
  area: string;
  estado: EmployeeMembershipStatus;
  mensaje_invitacion: string;
  fecha_invitacion: string | null;
  fecha_ingreso: string | null;
  fecha_baja: string | null;
  motivo_baja: string;
  usuario: {
    id_usuario: number;
    nombre_completo: string;
    foto_perfil: string | null;
    email: string;
    celular: string | null;
    celular_verificado: boolean;
  } | null;
}

export interface EmployeeDocumentItem {
  tipo: string;
  etiqueta: string;
  formato: "pdf" | "image";
  oficial: boolean;
  subido: boolean;
  autorizado: boolean;
  url: string | null;
}

export interface EmployeeFullProfileData {
  usuario: {
    id_usuario: number;
    nombre: string | null;
    apellido_paterno: string | null;
    apellido_materno: string | null;
    celular: string | null;
    celular_verificado?: boolean;
    email: string;
    foto_perfil: string | null;
  };
  direccion: {
    estado: string;
    municipio: string;
    calle: string;
    numero: string;
    colonia: string;
    cp: string;
    latitud?: number | null;
    longitud?: number | null;
  } | null;
  informacion: {
    universidad: string;
    titulo: string;
    inglesCodigo: string;
    inglesNivel: string | null;
    certificado: boolean;
    historia: string;
  } | null;
  empleo: {
    empleos: string;
    empresa: string;
    puesto: string;
    tiempo: string;
    telefono: string;
  } | null;
  experiencias: {
    id: number;
    year_one: string;
    year_two: string;
    experiencia: string;
  }[];
}

export interface CompanyEmployeeProfileResponse {
  ok: boolean;
  empleado: CompanyEmployeeSummary;
  expediente_disponible: boolean;
  perfil: EmployeeFullProfileData | null;
  ubicacion_traslado?: ApplicantCommuteInfo | null;
  cv: {
    subido: boolean;
    url: string | null;
    etiqueta: string;
  } | null;
  documentos: EmployeeDocumentItem[];
}

export interface InviteEmployeeInput {
  identificador?: string;
  id_usuario_objetivo?: number;
  id_puesto: number;
  mensaje?: string;
}

export interface UserCompanyMembership {
  id_empresa_empleado: number;
  id_empresa: number;
  id_puesto: number | null;
  puesto_nombre: string;
  area: string;
  estado: EmployeeMembershipStatus;
  mensaje_invitacion: string;
  fecha_invitacion: string | null;
  fecha_ingreso: string | null;
  fecha_baja: string | null;
  empresa: {
    id_empresa: number;
    nombre_comercial: string;
    logo_url: string | null;
    industria: string;
    ciudad: string;
    verificada: boolean;
  } | null;
}
