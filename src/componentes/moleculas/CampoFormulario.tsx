import { useState } from "react";
import Input from "../atomos/Input";

// Autocompletado del navegador según el nombre del campo (atributo autocomplete de HTML)
const AUTOCOMPLETAR: Record<string, string> = {
    correo: "email",
    nombre: "name",
    apellido: "family-name",
    telefono: "tel",
    contrasena: "current-password",
    actual: "current-password",
    password: "new-password",
    confirmPassword: "new-password",
    nueva: "new-password",
    confirmar: "new-password",
};

// Sugerencias (placeholder) que muestran el formato esperado
const SUGERENCIAS: Record<string, string> = {
    correo: "nombre@correo.cl",
    rut: "12.345.678-5",
    telefono: "+56 9 1234 5678",
    password: "Mín. 8 caracteres, mayúscula, minúscula y número",
    nueva: "Mín. 8 caracteres, mayúscula, minúscula y número",
    codigo: "Ej: GA001",
};

type Props = {
    etiqueta : string;
    tipo: string;
    nombre: string;
    valor: string;
    alCambiar: (valor: string) => void;
    error?: string;
    deshabilitado?: boolean;
    autoCompletar?: string;
    sugerencia?: string;
};

function CampoFormulario({etiqueta, tipo, nombre, valor, alCambiar, error, deshabilitado, autoCompletar, sugerencia}: Props){
    const id = `campo-${nombre}`;
    const idError = `${id}-error`;
    const [mostrarPassword, setMostrarPassword] = useState(false);
    const esPassword = tipo === "password";
    const descripcionPassword = etiqueta.toLowerCase().startsWith("confirmar")
        ? "confirmación de contraseña"
        : etiqueta.toLowerCase();
    const tipoInput = esPassword && mostrarPassword ? "text" : tipo;
    const input = (
        <Input
            id={id}
            tipo={tipoInput}
            nombre={nombre}
            valor={valor}
            alCambiar={alCambiar}
            error={error}
            deshabilitado={deshabilitado}
            autoCompletar={autoCompletar ?? AUTOCOMPLETAR[nombre] ?? "off"}
            sugerencia={sugerencia ?? SUGERENCIAS[nombre]}
            idDescripcion={error ? idError : undefined}
        />
    );

    return(
        <div className="mb-3">

            <label className="form-label" htmlFor={id}>
                {etiqueta}
            </label>

            {esPassword ? (
                <div className="input-group">
                    {input}
                    <button
                        type="button"
                        className="btn btn-outline-secondary"
                        aria-label={`${mostrarPassword ? "Ocultar" : "Mostrar"} ${descripcionPassword}`}
                        aria-pressed={mostrarPassword}
                        onClick={() => setMostrarPassword(prev => !prev)}
                    >
                        {mostrarPassword ? "Ocultar" : "Mostrar"}
                    </button>
                </div>
            ) : input}

            {error && <div id={idError} className="invalid-feedback d-block" role="alert">{error}</div>}

        </div>
    );
}

export default CampoFormulario;
