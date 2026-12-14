type Props = {
    tipo: string;
    nombre: string;
    valor: string;
    alCambiar: (valor: string) => void;
    error?: string;
    id?: string;
    deshabilitado?: boolean;
    autoCompletar?: string;
    sugerencia?: string;
    idDescripcion?: string;
};

function Input({tipo, nombre, valor, alCambiar, error, id, deshabilitado = false, autoCompletar, sugerencia, idDescripcion}: Props){
    return(
        <input
        id={id}
        type={tipo}
        name={nombre}
        className={`form-control ${error ? 'is-invalid' : ''}`}
        aria-invalid={error ? true : undefined}
        aria-describedby={idDescripcion}
        disabled={deshabilitado}
        autoComplete={autoCompletar}
        placeholder={sugerencia}

        value={valor}

        onChange={(e) => alCambiar(e.target.value)}
        />
    );
}

export default Input;
