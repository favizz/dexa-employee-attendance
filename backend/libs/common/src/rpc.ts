import { HttpException, HttpStatus, ServiceUnavailableException } from '@nestjs/common';
import { ClientProxy, RpcException } from '@nestjs/microservices';
import { firstValueFrom, timeout, TimeoutError } from 'rxjs';

// Services throw this; the error object crosses the TCP transport as plain JSON.
export const rpcError = (status: number, message: string) => new RpcException({ status, message });

const RPC_TIMEOUT_MS = 10_000;

// Gateway side: send a message and turn a service error back into the right HTTP error.
export async function call<T>(client: ClientProxy, pattern: string, data: unknown): Promise<T> {
  try {
    return await firstValueFrom(client.send<T>(pattern, data ?? {}).pipe(timeout(RPC_TIMEOUT_MS)));
  } catch (e: any) {
    if (e instanceof TimeoutError) throw new ServiceUnavailableException(`Service timed out (${pattern})`);
    if (e?.code === 'ECONNREFUSED') throw new ServiceUnavailableException(`Service unavailable (${pattern})`);
    const status = typeof e?.status === 'number' ? e.status : HttpStatus.INTERNAL_SERVER_ERROR;
    const message = status === HttpStatus.INTERNAL_SERVER_ERROR ? 'Internal server error' : e?.message ?? 'Request failed';
    throw new HttpException(message, status);
  }
}
