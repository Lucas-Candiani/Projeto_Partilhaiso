import { useState } from 'react';
import { Link } from 'react-router-dom';
import styles from '../Login/Login.module.css';
import { api } from '../../utilitarios/api';

function RecuperarSenha(){
    const [email, setEmail] = useState('');
    const [erro, setErro] = useState('');
    const [aviso, setAviso] = useState('');
    const [enviando, setEnviando] = useState(false);

    async function enviar(evento){
        evento.preventDefault();
        setErro('');
        setAviso('');
        setEnviando(true);

        try {
            const r = await api('/auth/esqueci-senha', { metodo: 'POST', corpo: { email } });
            setAviso(r.mensagem);
        } catch (e) {
            setErro(e.message);
        }
        setEnviando(false);
    }

    return (
        <main className={styles.principal}>
            <div style={{ width: '100%', maxWidth: '450px', margin: '0 auto' }}>
                <h1 className={styles.titulo}>Recuperar senha</h1>

                <form className={styles.formulario} onSubmit={enviar}>
                    <label htmlFor="email">Email da sua conta</label>
                    <input
                        id="email"
                        type="email"
                        placeholder="Insira seu email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />

                    {erro && <p className={styles.erro} role="alert">{erro}</p>}
                    {aviso && (
                        <p role="status" style={{ color: '#27ae60', fontWeight: 500, marginTop: '0.5em' }}>
                            {aviso}
                        </p>
                    )}

                    <button type="submit" className={styles.entrar} disabled={enviando}>
                        {enviando ? 'Enviando...' : 'Enviar link'}
                    </button>

                    <Link to="/login" className={styles.esqueci} style={{ marginTop: '1em' }}>
                        Voltar para o login
                    </Link>
                </form>
            </div>
        </main>
    );
}

export default RecuperarSenha;