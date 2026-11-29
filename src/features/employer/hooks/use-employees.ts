import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  cancelEmployerEmployeeInviteApi,
  createEmployerPositionApi,
  deleteEmployerPositionApi,
  fetchEmployerEmployeeProfileApi,
  fetchEmployerEmployeesApi,
  fetchEmployerPositionsApi,
  fetchMyCompaniesApi,
  inviteEmployerEmployeeApi,
  lookupEmployeeCandidateApi,
  requestEmployeeDocumentsApi,
  resendEmployerEmployeeInviteApi,
  respondMyCompanyInviteApi,
  terminateEmployerEmployeeApi,
  updateEmployerEmployeePositionApi,
  updateEmployerPositionApi,
} from "../api/employees.api";
import type {
  InviteEmployeeInput,
  SavePositionInput,
} from "../types/employees.types";

export const EMPLOYER_POSITIONS_QUERY_KEY = ["employer", "positions"] as const;
export const EMPLOYER_EMPLOYEES_QUERY_KEY = ["employer", "employees"] as const;
export const MY_COMPANIES_QUERY_KEY = ["candidate", "companies"] as const;

export function employerEmployeeProfileQueryKey(idEmpresaEmpleado: number) {
  return ["employer", "employees", idEmpresaEmpleado, "profile"] as const;
}

/* ===========================
 * PUESTOS
 * =========================== */

export function useEmployerPositions(enabled = true) {
  return useQuery({
    queryKey: EMPLOYER_POSITIONS_QUERY_KEY,
    queryFn: fetchEmployerPositionsApi,
    enabled,
  });
}

export function useCreateEmployerPosition() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SavePositionInput) => createEmployerPositionApi(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: EMPLOYER_POSITIONS_QUERY_KEY,
      });
    },
  });
}

export function useUpdateEmployerPosition() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      idPuesto,
      input,
    }: {
      idPuesto: number;
      input: SavePositionInput;
    }) => updateEmployerPositionApi(idPuesto, input),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: EMPLOYER_POSITIONS_QUERY_KEY,
        }),
        queryClient.invalidateQueries({
          queryKey: EMPLOYER_EMPLOYEES_QUERY_KEY,
        }),
      ]);
    },
  });
}

export function useDeleteEmployerPosition() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (idPuesto: number) => deleteEmployerPositionApi(idPuesto),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: EMPLOYER_POSITIONS_QUERY_KEY,
        }),
        queryClient.invalidateQueries({
          queryKey: EMPLOYER_EMPLOYEES_QUERY_KEY,
        }),
      ]);
    },
  });
}

/* ===========================
 * EMPLEADOS (EMPRESA)
 * =========================== */

export function useEmployerEmployees(enabled = true) {
  return useQuery({
    queryKey: EMPLOYER_EMPLOYEES_QUERY_KEY,
    queryFn: fetchEmployerEmployeesApi,
    enabled,
  });
}

export function useEmployerEmployeeProfile(idEmpresaEmpleado: number | null) {
  return useQuery({
    queryKey: employerEmployeeProfileQueryKey(idEmpresaEmpleado ?? 0),
    queryFn: () => fetchEmployerEmployeeProfileApi(idEmpresaEmpleado!),
    enabled: Boolean(idEmpresaEmpleado && idEmpresaEmpleado > 0),
  });
}

export function useRequestEmployeeDocuments(idEmpresaEmpleado: number | null) {
  return useMutation({
    mutationFn: (payload: { documentos: string[]; mensaje?: string }) =>
      requestEmployeeDocumentsApi(idEmpresaEmpleado!, payload),
  });
}

export function useLookupEmployeeCandidate() {
  return useMutation({
    mutationFn: (identificador: string) =>
      lookupEmployeeCandidateApi(identificador),
  });
}

export function useInviteEmployerEmployee() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: InviteEmployeeInput) => inviteEmployerEmployeeApi(input),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: EMPLOYER_EMPLOYEES_QUERY_KEY,
        }),
        queryClient.invalidateQueries({
          queryKey: EMPLOYER_POSITIONS_QUERY_KEY,
        }),
        queryClient.invalidateQueries({ queryKey: MY_COMPANIES_QUERY_KEY }),
      ]);
    },
  });
}

export function useUpdateEmployerEmployeePosition() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      idEmpresaEmpleado,
      id_puesto,
    }: {
      idEmpresaEmpleado: number;
      id_puesto: number;
    }) => updateEmployerEmployeePositionApi(idEmpresaEmpleado, id_puesto),
    onSuccess: async (_res, vars) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: EMPLOYER_EMPLOYEES_QUERY_KEY,
        }),
        queryClient.invalidateQueries({
          queryKey: EMPLOYER_POSITIONS_QUERY_KEY,
        }),
        queryClient.invalidateQueries({
          queryKey: employerEmployeeProfileQueryKey(vars.idEmpresaEmpleado),
        }),
      ]);
    },
  });
}

export function useResendEmployerEmployeeInvite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (idEmpresaEmpleado: number) =>
      resendEmployerEmployeeInviteApi(idEmpresaEmpleado),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: EMPLOYER_EMPLOYEES_QUERY_KEY,
      });
    },
  });
}

export function useCancelEmployerEmployeeInvite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (idEmpresaEmpleado: number) =>
      cancelEmployerEmployeeInviteApi(idEmpresaEmpleado),
    onSuccess: async (_res, idEmpresaEmpleado) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: EMPLOYER_EMPLOYEES_QUERY_KEY,
        }),
        queryClient.invalidateQueries({
          queryKey: EMPLOYER_POSITIONS_QUERY_KEY,
        }),
        queryClient.invalidateQueries({
          queryKey: employerEmployeeProfileQueryKey(idEmpresaEmpleado),
        }),
        queryClient.invalidateQueries({ queryKey: MY_COMPANIES_QUERY_KEY }),
      ]);
    },
  });
}

export function useTerminateEmployerEmployee() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      idEmpresaEmpleado,
      motivo,
    }: {
      idEmpresaEmpleado: number;
      motivo?: string;
    }) => terminateEmployerEmployeeApi(idEmpresaEmpleado, motivo),
    onSuccess: async (_res, vars) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: EMPLOYER_EMPLOYEES_QUERY_KEY,
        }),
        queryClient.invalidateQueries({
          queryKey: EMPLOYER_POSITIONS_QUERY_KEY,
        }),
        queryClient.invalidateQueries({
          queryKey: employerEmployeeProfileQueryKey(vars.idEmpresaEmpleado),
        }),
        queryClient.invalidateQueries({ queryKey: MY_COMPANIES_QUERY_KEY }),
      ]);
    },
  });
}

/* ===========================
 * LADO DEL EMPLEADO
 * =========================== */

export function useMyCompanies() {
  return useQuery({
    queryKey: MY_COMPANIES_QUERY_KEY,
    queryFn: fetchMyCompaniesApi,
  });
}

export function useRespondMyCompanyInvite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      idEmpresaEmpleado,
      accion,
    }: {
      idEmpresaEmpleado: number;
      accion: "aceptar" | "rechazar";
    }) => respondMyCompanyInviteApi(idEmpresaEmpleado, accion),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: MY_COMPANIES_QUERY_KEY }),
        queryClient.invalidateQueries({
          queryKey: EMPLOYER_EMPLOYEES_QUERY_KEY,
        }),
      ]);
    },
  });
}
