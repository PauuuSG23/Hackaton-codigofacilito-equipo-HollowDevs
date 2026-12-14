/**
 * Configuración del cliente HTTP.
 * La IA (Amazon Bedrock + Nova 2 Lite) se invoca SOLO desde el backend FastAPI.
 * Este frontend nunca contiene credenciales de AWS.
 */
const raw = (import.meta.env.VITE_API_BASE_URL ?? import.meta.env.VITE_API_URL ?? '').trim();

export const API_URL = raw.replace(/\/+$/, '');
export const API_TIMEOUT = Number(import.meta.env.VITE_API_TIMEOUT ?? 30000) || 30000;
export const API_CONFIGURED = API_URL.length > 0;

/** Estado de conexión compartido por todos los servicios (lo actualiza BackendContext). */
let backendOnline = false;
export const setBackendOnline = (v: boolean) => {
  backendOnline = v;
};
export const isBackendOnline = () => backendOnline && API_CONFIGURED;
