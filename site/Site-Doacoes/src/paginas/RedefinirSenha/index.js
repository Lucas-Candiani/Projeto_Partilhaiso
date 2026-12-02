import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import styles from '../Login/Login.module.css';
import CampoSenha from '../../componentes/CampoSenha';
import { api } from '../../utilitarios/api';

function RedefinirSenha(){
    const { token } = useParams();
    const navigate = useNavigate();
    const [senha, setSenha] = useState('');
    const [confirmacao, setConfirmacao] = useState('');
    const [erro, setErro] = useState('');
    const [concluido, setConcluido] = useState(false);
    const [enviando, setEnviando] = useState(false);

    async function enviar(evento){
        evento.preventDefault();
        setErro('');
        setEnviando(true);

        try {
            await api('/auth/redefinir-senha', {
                metodo: 'POST',
                corpo: { token, senha, confirmacao }
            });
            setConcluido(true);
            setTimeout(() => navigate('/login', { replace: true }), 2500);
        } catch (e) {
            setErro(e.message);
            setEnviando(false);
        }
    }

    return (
        <main className={styles.principal}>
            <h1 className={styles.titulo}>Nova senha</h1>

            {concluido ? (
                <p role="status">Senha alterada! Redirecionando para o login...</p>
            ) : (
                <form className={styles.formulario} onSubmit={enviar}>
                    <CampoSenha
                        id="senha"
                        rotulo="Nova senha"
                        placeholder="Mínimo de 8 caracteres"
                        value={senha}
                        onChange={(e) => setSenha(e.target.value)}
                    />
                    <CampoSenha
                        id="confirmacao"
                        rotulo="Confirmar nova senha"
                        placeholder="Repita a senha"
                        value={confirmacao}
                        onChange={(e) => setConfirmacao(e.target.value)}
                    />

                    {erro && <p className={styles.erro} role="alert">{erro}</p>}

                    <button type="submit" className={styles.entrar} disabled={enviando}>
                        {enviando ? 'Salvando...' : 'Salvar nova senha'}
                    </button>

                    <Link to="/recuperar-senha" className={styles.esqueci} style={{ marginTop: '1em' }}>
                        Pedir um novo link
                    </Link>
                </form>
            )}
        </main>
    );
}

export default RedefinirSenha;