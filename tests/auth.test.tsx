import '@testing-library/jest-dom/vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider, useAuth } from '../src/context/AuthContext';
import { RutaProtegida } from '../src/rutas/RutaProtegida';
import * as apiAuth from '../src/api/auth';
import * as apiUsuarios from '../src/api/usuarios';
import { admin, cliente, guardarSesion } from './datosPrueba';

vi.mock('../src/api/auth', () => ({ iniciarSesion: vi.fn(), registrarse: vi.fn() }));
vi.mock('../src/api/usuarios', () => ({ obtenerPerfil: vi.fn(), editarPerfil: vi.fn(), cambiarPassword: vi.fn() }));

// Componente mínimo que muestra el estado de la sesión y permite iniciar/cerrar sesión
const EstadoSesion = () => {
    const { user, login, logout } = useAuth();
    return (
        <div>
            <p data-testid="usuario">{user ? `${user.nombre} (${user.rol})` : 'sin sesión'}</p>
            <button onClick={() => login('admin@sonidovivo.cl', 'Admin1234').catch(() => undefined)}>Entrar</button>
            <button onClick={logout}>Salir</button>
        </div>
    );
};

const renderSesion = () => render(<AuthProvider><EstadoSesion /></AuthProvider>);

const renderRutas = (ruta: string) => render(
    <MemoryRouter initialEntries={[ruta]}>
        <AuthProvider>
            <Routes>
                <Route path="/login" element={<p>Página de login</p>} />
                <Route path="/iniciopublico" element={<p>Inicio público</p>} />
                <Route element={<RutaProtegida />}>
                    <Route path="/perfil" element={<p>Mi perfil</p>} />
                </Route>
                <Route element={<RutaProtegida rol="Administrador" />}>
                    <Route path="/admin" element={<p>Panel de administración</p>} />
                </Route>
            </Routes>
        </AuthProvider>
    </MemoryRouter>,
);

beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    vi.useRealTimers();
});

describe('AuthContext: inicio y cierre de sesión con JWT', () => {
    it('al iniciar sesión guarda el token, la expiración y el usuario (nunca la contraseña)', async () => {
        vi.mocked(apiAuth.iniciarSesion).mockResolvedValue({ token: 'jwt-admin', tipo: 'Bearer', expiraEnSegundos: 7200, usuario: admin });
        renderSesion();

        fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));

        expect(await screen.findByText('Admin Test (Administrador)')).toBeInTheDocument();
        expect(localStorage.getItem('tokenSonidoVivo')).toBe('jwt-admin');
        expect(Number(localStorage.getItem('expiraSonidoVivo'))).toBeGreaterThan(Date.now());
        expect(JSON.stringify(localStorage)).not.toContain('Admin1234');
    });

    it('con credenciales incorrectas no crea la sesión', async () => {
        vi.mocked(apiAuth.iniciarSesion).mockRejectedValue(new Error('Correo o contraseña incorrectos.'));
        renderSesion();

        fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));

        await waitFor(() => expect(apiAuth.iniciarSesion).toHaveBeenCalled());
        expect(screen.getByTestId('usuario')).toHaveTextContent('sin sesión');
        expect(localStorage.getItem('tokenSonidoVivo')).toBeNull();
    });

    it('cerrar sesión borra el token y los datos guardados', () => {
        guardarSesion(cliente);
        vi.mocked(apiUsuarios.obtenerPerfil).mockReturnValue(new Promise(() => undefined));
        renderSesion();

        fireEvent.click(screen.getByRole('button', { name: 'Salir' }));

        expect(screen.getByTestId('usuario')).toHaveTextContent('sin sesión');
        expect(localStorage.getItem('tokenSonidoVivo')).toBeNull();
        expect(localStorage.getItem('usuarioSonidoVivo')).toBeNull();
    });
});

describe('AuthContext: la sesión se mantiene al recargar la página', () => {
    it('restaura la sesión guardada y la confirma con GET /usuarios/perfil', async () => {
        guardarSesion(cliente);
        vi.mocked(apiUsuarios.obtenerPerfil).mockResolvedValue(cliente);

        renderSesion();

        expect(screen.getByTestId('usuario')).toHaveTextContent('Cliente Test (Cliente)');
        await waitFor(() => expect(apiUsuarios.obtenerPerfil).toHaveBeenCalledTimes(1));
    });

    it('no restaura una sesión cuyo token ya venció', () => {
        guardarSesion(cliente, -1000);

        renderSesion();

        expect(screen.getByTestId('usuario')).toHaveTextContent('sin sesión');
        expect(localStorage.getItem('tokenSonidoVivo')).toBeNull();
    });

    it('cierra la sesión cuando el backend responde 401 (evento sesion-expirada)', async () => {
        guardarSesion(cliente);
        vi.mocked(apiUsuarios.obtenerPerfil).mockReturnValue(new Promise(() => undefined));
        renderSesion();

        act(() => { window.dispatchEvent(new Event('sesion-expirada')); });

        expect(screen.getByTestId('usuario')).toHaveTextContent('sin sesión');
    });

    it('cierra la sesión automáticamente cuando vence el token', () => {
        vi.useFakeTimers();
        guardarSesion(cliente, 5000);
        vi.mocked(apiUsuarios.obtenerPerfil).mockReturnValue(new Promise(() => undefined));
        renderSesion();
        expect(screen.getByTestId('usuario')).toHaveTextContent('Cliente Test');

        act(() => { vi.advanceTimersByTime(5001); });

        expect(screen.getByTestId('usuario')).toHaveTextContent('sin sesión');
    });
});

describe('RutaProtegida: restricciones de acceso según el rol', () => {
    beforeEach(() => {
        vi.mocked(apiUsuarios.obtenerPerfil).mockReturnValue(new Promise(() => undefined));
    });

    it('sin sesión redirige al login', () => {
        renderRutas('/perfil');

        expect(screen.getByText('Página de login')).toBeInTheDocument();
    });

    it('un Cliente puede ver su perfil', () => {
        guardarSesion(cliente);
        renderRutas('/perfil');

        expect(screen.getByText('Mi perfil')).toBeInTheDocument();
    });

    it('un Cliente que intenta entrar al panel de administración vuelve al inicio público', () => {
        guardarSesion(cliente);
        renderRutas('/admin');

        expect(screen.queryByText('Panel de administración')).not.toBeInTheDocument();
        expect(screen.getByText('Inicio público')).toBeInTheDocument();
    });

    it('un Administrador accede al panel de administración', () => {
        guardarSesion(admin);
        renderRutas('/admin');

        expect(screen.getByText('Panel de administración')).toBeInTheDocument();
    });
});
