import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import BarraLateral from '../../componentes/BarraLateral';
import Postagem from '../../componentes/Postagem';
import { api } from '../../utilitarios/api';
import { useSessao } from '../../utilitarios/sessao';
import styles from './Feed.module.css';

// Tira acentos e deixa minúsculo, para a busca ignorar isso
function normalizar(texto){
    return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

// Foto pequena da instituição (ou um quadradinho cinza se não tiver)
function Miniatura({ instituicao }){
    return instituicao.imagem
        ? <img src={instituicao.imagem} alt="" className={styles.mini} />
        : <div className={styles.mini} />;
}

function Feed(){
    const [posts, setPosts] = useState([]);
    const [instituicoes, setInstituicoes] = useState([]);
    const { usuario } = useSessao();
    const [busca, setBusca] = useState('');
    const [buscaAberta, setBuscaAberta] = useState(false);
    const [erro, setErro] = useState(false);
    const [versao, setVersao] = useState(0);
    const [locaisAberto, setLocaisAberto] = useState(false);
    const areaBusca = useRef(null);

    useEffect(() => {
        Promise.all([
            api('/posts'),
            api('/instituicoes')
        ])
            .then(([dadosPosts, dadosInst]) => {
                setPosts(Array.isArray(dadosPosts) ? dadosPosts : []);
                setInstituicoes(Array.isArray(dadosInst) ? dadosInst : []);
            })
            .catch(() => setErro(true));
    }, [versao]);

    // Fecha o dropdown da busca ao clicar fora ou apertar Esc
    useEffect(() => {
        if (!buscaAberta) return;

        function aoClicarFora(evento){
            if (areaBusca.current && !areaBusca.current.contains(evento.target)){
                setBuscaAberta(false);
            }
        }

        function aoApertar(evento){
            if (evento.key === 'Escape') setBuscaAberta(false);
        }

        document.addEventListener('mousedown', aoClicarFora);
        document.addEventListener('keydown', aoApertar);
        return () => {
            document.removeEventListener('mousedown', aoClicarFora);
            document.removeEventListener('keydown', aoApertar);
        };
    }, [buscaAberta]);

    // Esc fecha a gaveta de instituições locais no celular
    useEffect(() => {
        if (!locaisAberto) return;

        function aoApertar(evento){
            if (evento.key === 'Escape') setLocaisAberto(false);
        }

        document.addEventListener('keydown', aoApertar);
        return () => document.removeEventListener('keydown', aoApertar);
    }, [locaisAberto]);

    const locais = instituicoes.filter(i => !usuario.seguindo.includes(i.id));

    // Junta cada post com a instituição dona dele (pelo instituicaoId)
    const postsCompletos = posts
        .map(p => ({ ...p, instituicao: instituicoes.find(i => i.id === p.instituicaoId) }))
        .filter(p => p.instituicao)
        .sort((a, b) => b.id - a.id);

    const termo = normalizar(busca.trim());

    // Perfis encontrados pelo nome digitado
    const instituicoesFiltradas = termo
        ? instituicoes.filter(i => normalizar(i.nome).includes(termo))
        : [];

    // A busca também filtra os posts pelo nome da instituição
    const postsFiltrados = postsCompletos.filter(p =>
        normalizar(p.instituicao.nome).includes(termo)
    );

    return (
        <div className={styles.pagina}>
            {/* ---------- Barra lateral esquerda ---------- */}
            <BarraLateral onPostou={() => setVersao(v => v + 1)} />

            {/* ---------- Botão mobile de Instituições Locais (ao lado da logo) ---------- */}
            <button
                type="button"
                className={styles.botaoLocaisMobile}
                onClick={() => setLocaisAberto(true)}
                aria-label="Ver instituições locais"
            >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
                     stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 21s-6-5.33-6-10a6 6 0 1 1 12 0c0 4.67-6 10-6 10z" />
                    <circle cx="12" cy="11" r="2.5" />
                </svg>
                <span>Instituições</span>
            </button>

            {locaisAberto && (
                <div className={styles.fundoLocais} onClick={() => setLocaisAberto(false)} />
            )}

            {/* ---------- Área principal ---------- */}
            <main className={styles.principal}>
                <div className={styles.colunas}>
                    <div className={styles.colunaEsquerda}>
                        <h1 className={styles.pergunta}>Procurando uma instituição específica?</h1>

                        <div className={styles.campoBusca} ref={areaBusca}>
                            <div className={styles.busca}>
                                <input
                                    type="text"
                                    placeholder="Digite o nome da instituição..."
                                    value={busca}
                                    onFocus={() => setBuscaAberta(true)}
                                    onChange={(e) => {
                                        setBusca(e.target.value);
                                        setBuscaAberta(true);
                                    }}
                                />
                                {busca && (
                                    <button
                                        type="button"
                                        className={styles.limparBusca}
                                        onClick={() => setBusca('')}
                                        aria-label="Limpar busca"
                                    >
                                        ×
                                    </button>
                                )}
                                <svg width="28" height="28" viewBox="0 0 24 24" fill="none"
                                     stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round"
                                     aria-hidden="true" style={{ flexShrink: 0 }}>
                                    <circle cx="10" cy="10" r="6.5" />
                                    <line x1="15" y1="15" x2="22" y2="22" />
                                </svg>
                            </div>

                            {/* Lista suspensa de perfis correspondentes */}
                            {buscaAberta && termo && (
                                <div className={styles.resultadosBusca}>
                                    {instituicoesFiltradas.length > 0 ? (
                                        <ul>
                                            {instituicoesFiltradas.map(inst => (
                                                <li key={inst.id}>
                                                    <Link
                                                        to={`/instituicao/${inst.id}`}
                                                        onClick={() => setBuscaAberta(false)}
                                                    >
                                                        {inst.imagem
                                                            ? <img src={inst.imagem} alt="" className={styles.fotoResultado} />
                                                            : <div className={styles.fotoResultado} />}
                                                        <div className={styles.infoResultado}>
                                                            <strong>{inst.nome}</strong>
                                                            {(inst.descricao || inst.sobre) && (
                                                                <span>{inst.descricao || inst.sobre}</span>
                                                            )}
                                                        </div>
                                                        <span className={styles.verPerfil}>Ver perfil &gt;</span>
                                                    </Link>
                                                </li>
                                            ))}
                                        </ul>
                                    ) : (
                                        <p className={styles.semResultado}>
                                            Nenhuma instituição encontrada com "{busca.trim()}".
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>

                        <section className={styles.feed}>
                            {erro && (
                                <p className={styles.aviso}>
                                    Não foi possível carregar o feed. Verifique se o servidor está ligado.
                                </p>
                            )}

                            {!erro && postsFiltrados.length === 0 && (
                                <p className={styles.aviso}>Nenhuma publicação encontrada.</p>
                            )}

                            {postsFiltrados.map(post => (
                                <Postagem
                                    key={post.id}
                                    post={post}
                                    podeExcluir={usuario.instituicaoId === post.instituicaoId}
                                    onExcluido={() => setVersao(v => v + 1)}
                                />
                            ))}
                        </section>
                    </div>

                    <aside
                        className={`${styles.locais} ${locaisAberto ? styles.locaisAberta : ''}`}
                        onClick={(e) => { if (e.target.closest('a')) setLocaisAberto(false); }}
                    >
                        <div className={styles.topoLocais}>
                            <h2>Instituições locais &gt;</h2>
                            <button
                                type="button"
                                className={styles.fecharLocais}
                                onClick={() => setLocaisAberto(false)}
                                aria-label="Fechar instituições locais"
                            >
                                ×
                            </button>
                        </div>
                        <ul>
                            {locais.map(item => (
                                <li key={item.id}>
                                    <Link to={`/instituicao/${item.id}`}>
                                        <Miniatura instituicao={item} />
                                        {item.nome}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </aside>
                </div>
            </main>
        </div>
    );
}

export default Feed;