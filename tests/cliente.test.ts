import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api, ErrorApi, guardarToken, leerToken } from '../src/api/cliente';
import { crearProducto, editarProducto, eliminarProducto } from '../src/api/productos';

// Simula la respuesta HTTP del API Gateway sin levantar el backend
const respuesta = (status: number, cuerpo?: unknown) =>
    new Response(cuerpo === undefined ? null : JSON.stringify(cuerpo), { status });

const fetchSimulado = vi.fn();
const ultimaPeticion = () => {
    const [url, opciones] = fetchSimulado.mock.calls.at(-1)!;
    return { url: String(url), opciones: opciones as RequestInit, cabeceras: (opciones as RequestInit).headers as Record<string, string> };
};

beforeEach(() => {
    localStorage.clear();
    fetchSimulado.mockReset();
    vi.stubGlobal('fetch', fetchSimulado);
});

afterEach(() => vi.unstubAllGlobals());

describe('cliente REST: cabecera Authorization con el JWT', () => {
    it('sin sesión no envía la cabecera Authorization', async () => {
        fetchSimulado.mockResolvedValue(respuesta(200, []));

        await api('/productos');

        expect(ultimaPeticion().cabeceras.Authorization).toBeUndefined();
    });

    it('con sesión envía "Bearer <token>" en cada petición', async () => {
        guardarToken('abc.def.ghi');
        fetchSimulado.mockResolvedValue(respuesta(200, {}));

        await api('/usuarios/perfil');

        expect(ultimaPeticion().cabeceras.Authorization).toBe('Bearer abc.def.ghi');
    });

    it('ante un 401 con token borra el token y avisa a la aplicación que la sesión expiró', async () => {
        guardarToken('token-vencido');
        const avisoSesion = vi.fn();
        window.addEventListener('sesion-expirada', avisoSesion);
        fetchSimulado.mockResolvedValue(respuesta(401));

        await expect(api('/usuarios/perfil')).rejects.toMatchObject({ status: 401 });

        expect(leerToken()).toBeNull();
        expect(avisoSesion).toHaveBeenCalledTimes(1);
        window.removeEventListener('sesion-expirada', avisoSesion);
    });
});

describe('cliente REST: manejo de respuestas y errores', () => {
    it('convierte un 400 en ErrorApi con los errores por campo del backend', async () => {
        fetchSimulado.mockResolvedValue(respuesta(400, { mensaje: 'Datos inválidos', errores: { precio: 'El precio mínimo debe ser 1.' } }));

        const error = await api('/productos', 'POST', {}).catch(e => e);

        expect(error).toBeInstanceOf(ErrorApi);
        expect(error.status).toBe(400);
        expect(error.errores.precio).toBe('El precio mínimo debe ser 1.');
    });

    it('usa un mensaje claro para el 403 de Spring Security (sin cuerpo)', async () => {
        fetchSimulado.mockResolvedValue(respuesta(403));

        await expect(api('/usuarios')).rejects.toThrow('No tiene permisos para realizar esta acción.');
    });

    it('informa cuando el backend está apagado', async () => {
        fetchSimulado.mockRejectedValue(new TypeError('Failed to fetch'));

        await expect(api('/productos')).rejects.toMatchObject({ status: 0 });
    });

    it('un 204 (eliminado) se resuelve sin datos', async () => {
        fetchSimulado.mockResolvedValue(respuesta(204));

        await expect(api('/productos/1', 'DELETE')).resolves.toBeUndefined();
    });
});

describe('endpoints CRUD de productos usados por el mantenedor', () => {
    const datos = {
        codigo: 'TS001', nombreproducto: 'Afinador Pro', categoria: 'Accesorios', marca: 'Korg',
        modelo: 'TM-60', precio: 25990, stock: 4, descripcion: '', imagen: '',
    };

    it('crear usa POST /productos con el producto en JSON', async () => {
        fetchSimulado.mockResolvedValue(respuesta(201, { id: 1, ...datos }));

        await crearProducto(datos);

        const { url, opciones, cabeceras } = ultimaPeticion();
        expect(url).toMatch(/\/productos$/);
        expect(opciones.method).toBe('POST');
        expect(cabeceras['Content-Type']).toBe('application/json');
        expect(JSON.parse(opciones.body as string)).toEqual(datos);
    });

    it('editar usa PATCH /productos/{id} y envía solo los campos que cambian', async () => {
        fetchSimulado.mockResolvedValue(respuesta(200, { id: 7, ...datos, precio: 19990 }));

        await editarProducto(7, { precio: 19990 });

        const { url, opciones } = ultimaPeticion();
        expect(url).toMatch(/\/productos\/7$/);
        expect(opciones.method).toBe('PATCH');
        expect(JSON.parse(opciones.body as string)).toEqual({ precio: 19990 });
    });

    it('eliminar usa DELETE /productos/{id}', async () => {
        fetchSimulado.mockResolvedValue(respuesta(204));

        await eliminarProducto(7);

        expect(ultimaPeticion().url).toMatch(/\/productos\/7$/);
        expect(ultimaPeticion().opciones.method).toBe('DELETE');
    });
});
