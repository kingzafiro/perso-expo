import { env } from "@/config/env";
import { apiClient } from "@/lib/api/client";

import type {
  CompanyEmployeeProfileResponse,
  CompanyEmployeeSummary,
  CompanyPosition,
  InviteEmployeeInput,
  LookupEmployeeCandidateResult,
  SavePositionInput,
  UserCompanyMembership,
} from "../types/employees.types";

/* ===========================
 * PUESTOS DE LA EMPRESA
 * =========================== */

export async function fetchEmployerPositionsApi(): Promise<CompanyPosition[]> {
  const { data } = await apiClient.get<{
    ok: boolean;
    puestos: CompanyPosition[];
  }>("/puestos", { baseURL: env.employerApiUrl });
  return data.puestos ?? [];
}

export async function createEmployerPositionApi(
  input: SavePositionInput,
): Promise<{ ok: boolean; mensaje: string; puesto: CompanyPosition }> {
  const { data } = await apiClient.post<{
    ok: boolean;
    mensaje: string;
    puesto: CompanyPosition;
  }>("/puestos", input, { baseURL: env.employerApiUrl });
  return data;
}

export async function updateEmployerPositionApi(
  idPuesto: number,
  input: SavePositionInput,
): Promise<{ ok: boolean; mensaje: string; puesto: CompanyPosition }> {
  const { data } = await apiClient.put<{
    ok: boolean;
    mensaje: string;
    puesto: CompanyPosition;
  }>(`/puestos/${idPuesto}`, input, { baseURL: env.employerApiUrl });
  return data;
}

export async function deleteEmployerPositionApi(
  idPuesto: number,
): Promise<{ ok: boolean; mensaje: string }> {
  const { data } = await apiClient.delete<{ ok: boolean; mensaje: string }>(
    `/puestos/${idPuesto}`,
    { baseURL: env.employerApiUrl },
  );
  return data;
}

/* ===========================
 * EMPLEADOS E INVITACIONES (EMPRESA)
 * =========================== */

export async function fetchEmployerEmployeesApi(): Promise<
  CompanyEmployeeSummary[]
> {
  const { data } = await apiClient.get<{
    ok: boolean;
    empleados: CompanyEmployeeSummary[];
  }>("/empleados", { baseURL: env.employerApiUrl });
  return data.empleados ?? [];
}

export async function lookupEmployeeCandidateApi(
  identificador: string,
): Promise<LookupEmployeeCandidateResult> {
  const { data } = await apiClient.post<{
    ok: boolean;
    usuario: LookupEmployeeCandidateResult;
  }>(
    "/empleados/buscar-usuario",
    { identificador: identificador.trim() },
    { baseURL: env.employerApiUrl },
  );
  return data.usuario;
}

export async function inviteEmployerEmployeeApi(
  input: InviteEmployeeInput,
): Promise<{
  ok: boolean;
  mensaje: string;
  empleado: CompanyEmployeeSummary;
  notificacion: { pushEnviado: boolean; emailEnviado: boolean };
}> {
  const { data } = await apiClient.post<{
    ok: boolean;
    mensaje: string;
    empleado: CompanyEmployeeSummary;
    notificacion: { pushEnviado: boolean; emailEnviado: boolean };
  }>("/empleados/invitar", input, { baseURL: env.employerApiUrl });
  return data;
}

export async function fetchEmployerEmployeeProfileApi(
  idEmpresaEmpleado: number,
): Promise<CompanyEmployeeProfileResponse> {
  const { data } = await apiClient.get<CompanyEmployeeProfileResponse>(
    `/empleados/${idEmpresaEmpleado}/perfil`,
    { baseURL: env.employerApiUrl },
  );
  return data;
}

export async function requestEmployeeDocumentsApi(
  idEmpresaEmpleado: number,
  payload: { documentos: string[]; mensaje?: string },
): Promise<{ ok: boolean; mensaje: string }> {
  const { data } = await apiClient.post<{ ok: boolean; mensaje: string }>(
    `/empleados/${idEmpresaEmpleado}/solicitar-documentos`,
    payload,
    { baseURL: env.employerApiUrl },
  );
  return data;
}

export async function updateEmployerEmployeePositionApi(
  idEmpresaEmpleado: number,
  id_puesto: number,
): Promise<{
  ok: boolean;
  mensaje: string;
  empleado: CompanyEmployeeSummary;
}> {
  const { data } = await apiClient.patch<{
    ok: boolean;
    mensaje: string;
    empleado: CompanyEmployeeSummary;
  }>(
    `/empleados/${idEmpresaEmpleado}/puesto`,
    { id_puesto },
    { baseURL: env.employerApiUrl },
  );
  return data;
}

export async function resendEmployerEmployeeInviteApi(
  idEmpresaEmpleado: number,
): Promise<{
  ok: boolean;
  mensaje: string;
  empleado: CompanyEmployeeSummary;
}> {
  const { data } = await apiClient.post<{
    ok: boolean;
    mensaje: string;
    empleado: CompanyEmployeeSummary;
  }>(
    `/empleados/${idEmpresaEmpleado}/reenviar`,
    {},
    { baseURL: env.employerApiUrl },
  );
  return data;
}

export async function cancelEmployerEmployeeInviteApi(
  idEmpresaEmpleado: number,
): Promise<{
  ok: boolean;
  mensaje: string;
  empleado: CompanyEmployeeSummary;
}> {
  const { data } = await apiClient.patch<{
    ok: boolean;
    mensaje: string;
    empleado: CompanyEmployeeSummary;
  }>(
    `/empleados/${idEmpresaEmpleado}/cancelar`,
    {},
    { baseURL: env.employerApiUrl },
  );
  return data;
}

export async function terminateEmployerEmployeeApi(
  idEmpresaEmpleado: number,
  motivo?: string,
): Promise<{
  ok: boolean;
  mensaje: string;
  empleado: CompanyEmployeeSummary;
}> {
  const { data } = await apiClient.patch<{
    ok: boolean;
    mensaje: string;
    empleado: CompanyEmployeeSummary;
  }>(
    `/empleados/${idEmpresaEmpleado}/baja`,
    { motivo },
    { baseURL: env.employerApiUrl },
  );
  return data;
}

/* ===========================
 * LADO DEL USUARIO (MIS EMPRESAS)
 * =========================== */

export async function fetchMyCompaniesApi(): Promise<UserCompanyMembership[]> {
  const { data } = await apiClient.get<{
    ok: boolean;
    empresas: UserCompanyMembership[];
  }>("/mis-empresas", { baseURL: env.vacanciesApiUrl });
  return data.empresas ?? [];
}

export async function respondMyCompanyInviteApi(
  idEmpresaEmpleado: number,
  accion: "aceptar" | "rechazar",
): Promise<{
  ok: boolean;
  mensaje: string;
  registro: UserCompanyMembership;
}> {
  const { data } = await apiClient.patch<{
    ok: boolean;
    mensaje: string;
    registro: UserCompanyMembership;
  }>(
    `/mis-empresas/${idEmpresaEmpleado}`,
    { accion },
    { baseURL: env.vacanciesApiUrl },
  );
  return data;
}
