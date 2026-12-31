import type { ApiCliente } from './ApiCliente'
import { ClienteHttp } from './http/ClienteHttp'
import { ClienteMock } from './mock/ClienteMock'

export function crearClienteApi(): ApiCliente {
  return import.meta.env.VITE_API_MODE === 'http' ? new ClienteHttp() : new ClienteMock()
}
