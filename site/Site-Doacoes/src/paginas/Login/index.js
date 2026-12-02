import { useState } from 'react';
import logo from '../../componentes/Cabecalho/logo.png';
import styles from './Login.module.css';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../../utilitarios/api';
import { useSessao } from '../../utilitarios/sessao';

function Login() {
    const navigate = useNavigate();
    const local = useLocation();
    const { entrar } = useSessao();
    const [email, setEmail] = useState('');
    const [senha, setSenha] = useState('');
    const [erro, setErro] = useState('');
    const [enviando, setEnviando] = useState(false);

    async function enviar(evento) {
        evento.preventDefault();
        setErro('');
        setEnviando(true);

        try {
            const usuario = await api('/auth/login', {
                metodo: 'POST',
                corpo: { email, senha }
            });

            entrar(usuario);
            navigate(local.state?.de || '/feed', { replace: true });
        } catch (e) {
            setErro(e.message);
            setEnviando(false);
        }
    }

    return (
        <div className={styles.pagina}>
            <aside className={styles.lateral}>
                <Link to="/">
                    <img src={logo} alt="Logo Partilhaiso" className={styles.logo} />
                </Link>

                <nav className={styles.navegacaoCadastro}>
                    <Link to="/login" className={styles.botaoLogin}>Log in</Link>
                    <p className={styles.textoCadastro}>Ainda não possui conta?</p>
                    <ul className={styles.subitens}>
                        <li>
                            <Link to="/cadastro-institucional">
                                🏛️ Cadastrar conta institucional
                            </Link>
                        </li>
                        <li>
                            <Link to="/cadastro-pessoal">
                                👤 Cadastrar conta pessoal
                            </Link>
                        </li>
                    </ul>
                </nav>
                
                <nav className={styles.menu}>
                    <Link to="/instituicoes">Instituições</Link>
                    <Link to="/sobre">Quem somos</Link>
                </nav>
            </aside>

            <main className={styles.principal}>
                <div className={styles.caixaFormulario}>
                    <h1 className={styles.titulo}>Bem-vindo!</h1>

                    <form className={styles.formulario} onSubmit={enviar}>
                        <label htmlFor="email">Email</label>
                        <input
                            id="email"
                            type="email"
                            placeholder="Insira seu email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />

                        <label htmlFor="senha">Senha</label>
                        <input
                            id="senha"
                            type="password"
                            placeholder="Insira sua senha"
                            value={senha}
                            onChange={(e) => setSenha(e.target.value)}
                            required
                        />
                        <Link to="/recuperar-senha" className={styles.esqueci}>
                            Esqueci minha senha
                        </Link>

                        {erro && <p className={styles.erro} role="alert">{erro}</p>}

                        <button type="submit" className={styles.entrar} disabled={enviando}>
                            {enviando ? 'Entrando...' : 'Entrar'}
                        </button>
                    </form>
                </div>
            </main>
        </div>
    );
}

export default Login;