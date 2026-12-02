import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import logo from '../Cabecalho/logo.png';
import CriarPostagem from '../CriarPostagem';
import { api } from '../../utilitarios/api';
import { useSessao } from '../../utilitarios/sessao';
import styles from './BarraLateral.module.css';

// Redimensiona a foto de perfil para ficar leve (250x250px)
function redimensionarAvatar(arquivo) {
    return new Promise((resolve, reject) => {
        const leitor = new FileReader();
        leitor.onload = () => {
            const img = new Image();
            img.onload = () => {
                const tamanho = 250;
                const canvas = document.createElement('canvas');
                canvas.width = tamanho;
                canvas.height = tamanho;
                const ctx = canvas.getContext('2d');

                const menorLado = Math.min(img.width, img.height);
                const sx = (img.width - menorLado) / 2;
                const sy = (img.height - menorLado) / 2;

                ctx.drawImage(img, sx, sy, menorLado, menorLado, 0, 0, tamanho, tamanho);
                resolve(canvas.toDataURL('image/jpeg', 0.85));
            };
            img.onerror = reject;
            img.src = leitor.result;
        };
        leitor.onerror = reject;
        leitor.readAsDataURL(arquivo);
    });
}

function BarraLateral({ perfilId, versao = 0, onPostou = () => {} }){
    const navigate = useNavigate();
    const { usuario, sair: encerrarSessao } = useSessao();
    const [instituicoes, setInstituicoes] = useState([]);
    const [postando, setPostando] = useState(false);
    const [menuAberto, setMenuAberto] = useState(false);
    const [fotoLocal, setFotoLocal] = useState(null);
    const [salvandoFoto, setSalvandoFoto] = useState(false);
    const inputFotoRef = useRef(null);

    const estaLogado = Boolean(usuario?.id);

    useEffect(() => {
        api('/instituicoes')
            .then(dadosInst => setInstituicoes(Array.isArray(dadosInst) ? dadosInst : []))
            .catch(() => {});
    }, [versao]);

    useEffect(() => {
        if (!menuAberto) return;

        function aoApertar(evento){
            if (evento.key === 'Escape') setMenuAberto(false);
        }

        document.addEventListener('keydown', aoApertar);
        return () => document.removeEventListener('keydown', aoApertar);
    }, [menuAberto]);

    async function sair(){
        await encerrarSessao();
        navigate('/login');
    }

    async function trocarFotoUsuario(evento) {
        const arquivo = evento.target.files?.[0];
        if (!arquivo) return;

        setSalvandoFoto(true);
        try {
            const base64 = await redimensionarAvatar(arquivo);
            const atualizado = await api('/auth/perfil', {
                metodo: 'PATCH',
                corpo: { imagem: base64 }
            });
            setFotoLocal(atualizado.imagem);
        } catch (e) {
            alert(e.message || 'Não foi possível salvar a foto.');
        } finally {
            setSalvandoFoto(false);
            evento.target.value = '';
        }
    }

    const seguindo = estaLogado
        ? instituicoes.filter(i => usuario?.seguindo?.includes(i.id))
        : [];

    const minhaInstituicao = estaLogado
        ? instituicoes.find(i => i.id === usuario?.instituicaoId)
        : null;
    const fotoPerfil = fotoLocal || minhaInstituicao?.imagem || usuario?.imagem;
    const nomePerfil = minhaInstituicao?.nome || usuario?.nome;

    const ehDono = estaLogado && perfilId !== undefined && usuario?.instituicaoId === perfilId;
    const contaPessoal = estaLogado && !usuario?.instituicaoId;

    const linkPerfil = estaLogado && usuario?.instituicaoId
        ? `/instituicao/${usuario.instituicaoId}`
        : null;

    return (
        <>
            {/* ---------- Só no celular: barra fina com o botão de menu ---------- */}
            <div className={styles.barraMobile}>
                <Link to={estaLogado ? '/feed' : '/'}>
                    <img src={logo} alt="Logo Partilhaiso" className={styles.logoMobile} />
                </Link>
                <button
                    type="button"
                    className={styles.hamburguer}
                    onClick={() => setMenuAberto(true)}
                    aria-label="Abrir menu"
                    aria-expanded={menuAberto}
                >
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none"
                         stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                        <line x1="4" y1="7" x2="20" y2="7" />
                        <line x1="4" y1="12" x2="20" y2="12" />
                        <line x1="4" y1="17" x2="20" y2="17" />
                    </svg>
                </button>
            </div>
            <div className={styles.espaco} />

            {menuAberto && (
                <div className={styles.fundoMenu} onClick={() => setMenuAberto(false)} />
            )}

            <aside
                className={`${styles.lateral} ${menuAberto ? styles.aberta : ''}`}
                onClick={(e) => { if (e.target.closest('a')) setMenuAberto(false); }}
            >
                <button
                    type="button"
                    className={styles.fecharMenu}
                    onClick={() => setMenuAberto(false)}
                    aria-label="Fechar menu"
                >
                    ×
                </button>

                <div className={styles.topo}>
                    <Link to={estaLogado ? '/feed' : '/'}>
                        <img src={logo} alt="Logo Partilhaiso" className={styles.logo} />
                    </Link>

                    {estaLogado ? (
                        <>
                            <div className={styles.boasVindas}>
                                {contaPessoal ? (
                                    <button
                                        type="button"
                                        onClick={() => inputFotoRef.current?.click()}
                                        disabled={salvandoFoto}
                                        title="Clique para adicionar ou alterar sua foto"
                                        aria-label="Alterar foto de perfil"
                                        style={{
                                            padding: 0,
                                            border: 'none',
                                            background: 'none',
                                            cursor: 'pointer',
                                            position: 'relative',
                                            display: 'flex',
                                            flexShrink: 0
                                        }}
                                    >
                                        {fotoPerfil ? (
                                            <img src={fotoPerfil} alt="Sua foto" className={styles.fotoUsuario} />
                                        ) : (
                                            <div
                                                className={styles.fotoUsuario}
                                                style={{
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    color: '#666666'
                                                }}
                                            >
                                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
                                                     stroke="currentColor" strokeWidth="2"
                                                     strokeLinecap="round" strokeLinejoin="round">
                                                    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                                                    <circle cx="12" cy="13" r="4" />
                                                </svg>
                                            </div>
                                        )}
                                    </button>
                                ) : (
                                    fotoPerfil
                                        ? <img src={fotoPerfil} alt="" className={styles.fotoUsuario} />
                                        : <div className={styles.fotoUsuario} />
                                )}

                                <input
                                    ref={inputFotoRef}
                                    type="file"
                                    accept="image/*"
                                    onChange={trocarFotoUsuario}
                                    style={{ display: 'none' }}
                                />

                                <div>
                                    <span>Bem vindo!</span>
                                    <strong>{nomePerfil}</strong>
                                </div>
                            </div>

                            <nav className={styles.menu}>
                                {linkPerfil && <Link to={linkPerfil}>Perfil</Link>}

                                {ehDono && (
                                    <ul className={styles.subitens}>
                                        <li><Link to="/editar-perfil">&gt; Editar perfil</Link></li>
                                        <li><Link to="/fazer-pedidos">&gt; Fazer pedidos</Link></li>
                                    </ul>
                                )}

                                <Link to="/chat">Chat</Link>
                                {usuario?.instituicaoId && (
                                    <button
                                        type="button"
                                        className={styles.postar}
                                        onClick={() => { setMenuAberto(false); setPostando(true); }}
                                    >
                                        <span>+</span> Postar
                                    </button>
                                )}
                            </nav>
                        </>
                    ) : (
                        <nav className={styles.menu}>
                            <Link to="/login" className={styles.botaoLoginVisitante}>
                                Log in
                            </Link>
                        </nav>
                    )}
                </div>

                {estaLogado ? (
                    <>
                        <div className={styles.seguindo}>
                            <h2>Instituições que sigo &gt;</h2>
                            <ul>
                                {seguindo.map(item => (
                                    <li key={item.id}>
                                        <Link to={`/instituicao/${item.id}`}>
                                            {item.imagem
                                                ? <img src={item.imagem} alt="" className={styles.mini} />
                                                : <div className={styles.mini} />}
                                            {item.nome}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <Link to="/instituicoes" className={styles.instituicoes}>
                            Instituições
                        </Link>
                        <button type="button" className={styles.sair} onClick={sair}>
                            Sair
                        </button>
                    </>
                ) : (
                    <div className={styles.rodapeVisitante}>
                        <Link to="/instituicoes" className={styles.instituicoes}>
                            Instituições
                        </Link>
                        <Link to="/sobre" className={styles.instituicoes}>
                            Quem somos
                        </Link>
                    </div>
                )}
            </aside>

            {estaLogado && postando && (
                <CriarPostagem
                    instituicaoId={usuario.instituicaoId}
                    onFechar={() => setPostando(false)}
                    onPostou={onPostou}
                />
            )}
        </>
    );
}

export default BarraLateral;