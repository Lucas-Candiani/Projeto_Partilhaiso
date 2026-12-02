import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import BarraLateral from '../../componentes/BarraLateral';
import Postagem from '../../componentes/Postagem';
import Doacao from '../../componentes/Doacao';
import { alternarSeguir } from '../../utilitarios/seguir';
import { api } from '../../utilitarios/api';
import { reduzirImagem } from '../../utilitarios/reduzirImagem';
import { useSessao } from '../../utilitarios/sessao';
import styles from './Perfil.module.css';
import { formatarChavePix } from '../../utilitarios/formatar';

function moeda(valor){
    return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function textoEstoque(item){
    if (item.dinheiro) {
        return `${moeda(item.atual)} / ${moeda(item.meta)}`;
    }
    return `Qtd em estoque: ${item.atual}${item.meta ? `/${item.meta}` : ''}`;
}

function Perfil(){
    const { id } = useParams();
    const { hash } = useLocation();
    const navigate = useNavigate();
    const { usuario, recarregar } = useSessao();
    const inputCapa = useRef(null);

    const [instituicao, setInstituicao] = useState(null);
    const [posts, setPosts] = useState([]);
    const [erro, setErro] = useState(false);
    const [versao, setVersao] = useState(0);
    const [doando, setDoando] = useState(null); // null = fechado; { item } = aberto

    useEffect(() => {
        setInstituicao(null);
        setErro(false);

        Promise.all([
            api(`/instituicoes/${id}`),
            api(`/posts?instituicaoId=${id}`)
        ])
            .then(([dadosInst, dadosPosts]) => {
                const listaPosts = Array.isArray(dadosPosts) ? dadosPosts : [];

                setInstituicao(dadosInst);
                setPosts(
                    listaPosts
                        .map(p => ({ ...p, instituicao: dadosInst }))
                        .sort((a, b) => b.id - a.id)
                );
            })
            .catch(() => setErro(true));
    }, [id, versao]);

    // Se o link veio de "Compartilhar" (#post-3), rola até aquela postagem
    useEffect(() => {
        if (!hash || posts.length === 0) return;
        document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'center' });
    }, [hash, posts]);

    const estaLogado = Boolean(usuario?.id);

    // É o dono quando a instituição da pessoa logada é esta
    const ehDono = Boolean(instituicao && usuario?.instituicaoId === instituicao.id);

    async function trocarCapa(evento){
        const arquivo = evento.target.files[0];
        evento.target.value = '';
        if (!arquivo) return;

        try {
            const imagemReduzida = await reduzirImagem(arquivo, 1200);

            setInstituicao(anterior => ({ ...anterior, capa: imagemReduzida }));

            await api(`/instituicoes/${id}`, {
                metodo: 'PATCH',
                corpo: { capa: imagemReduzida }
            });
        } catch (e) {
            alert(e.message || 'Não foi possível salvar a foto de capa.');
        }
    }

    async function compartilhar(){
        const url = window.location.href;
        const titulo = instituicao?.nome
            ? `${instituicao.nome} — Partilhaíso`
            : 'Partilhaíso';

        if (navigator.share) {
            try {
                await navigator.share({
                    title: titulo,
                    text: `Conheça ${instituicao?.nome || 'esta instituição'} no Partilhaíso:`,
                    url
                });
                return;
            } catch (erro) {
                if (erro?.name === 'AbortError') return;
            }
        }

        try {
            await navigator.clipboard.writeText(url);
            alert('Link do perfil copiado!');
        } catch {
            const campoTemp = document.createElement('input');
            campoTemp.value = url;
            document.body.appendChild(campoTemp);
            campoTemp.select();
            document.execCommand('copy');
            document.body.removeChild(campoTemp);
            alert('Link do perfil copiado!');
        }
    }

    // Quem a pessoa segue vem da sessão (o servidor é a fonte da verdade)
    const seguindo = Boolean(instituicao && usuario?.seguindo?.includes(instituicao.id));

    async function seguir(){
        try {
            await alternarSeguir(instituicao.id);
            await recarregar(); // atualiza o botão e a lista da barra lateral
        } catch (e) {
            alert(e.message);
        }
    }

    // Abre (ou cria) a conversa com a instituição e vai para o chat
    async function conversar(){
        try {
            const conversa = await api('/chat/conversas', {
                metodo: 'POST',
                corpo: { instituicaoId: instituicao.id }
            });
            navigate('/chat', { state: { conversaId: conversa.id } });
        } catch (e) {
            alert(e.message);
        }
    }

    // Só os itens ligados aparecem, e os prioritários vêm primeiro
    const itens = (instituicao?.itens || [])
        .filter(item => item.ativo !== false)
        .sort((a, b) => Number(Boolean(b.urgente)) - Number(Boolean(a.urgente)));

    return (
        <div className={styles.pagina}>
            <BarraLateral
                perfilId={Number(id)}
                onPostou={() => setVersao(v => v + 1)}
            />

            <main className={styles.principal}>
                {erro && (
                    <p className={styles.aviso}>
                        Não foi possível carregar esta instituição. Verifique se o servidor está ligado.
                    </p>
                )}
                {!erro && !instituicao && <p className={styles.aviso}>Carregando...</p>}

                {instituicao && (
                    <>
                        <section
                            className={styles.capa}
                            style={instituicao.capa ? {
                                backgroundImage: `url(${instituicao.capa})`,
                                backgroundSize: 'cover',
                                backgroundPosition: 'center'
                            } : undefined}
                        >
                            {/* Só o dono pode trocar a capa */}
                            {ehDono && (
                                <>
                                    <button
                                        type="button"
                                        className={styles.camera}
                                        onClick={() => inputCapa.current.click()}
                                        aria-label="Trocar capa"
                                        title="Trocar foto de capa"
                                    >
                                        <svg width="28" height="28" viewBox="0 0 24 24" fill="none"
                                             stroke="currentColor" strokeWidth="1.8"
                                             strokeLinecap="round" strokeLinejoin="round">
                                            <path d="M3 8a2 2 0 0 1 2-2h2l1.500-2h7L17 6h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8z" />
                                            <circle cx="12" cy="13" r="3.500" />
                                        </svg>
                                    </button>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        ref={inputCapa}
                                        onChange={trocarCapa}
                                        hidden
                                    />
                                </>
                            )}
                        </section>

                        <section className={styles.cabecalho}>
                            <div className={styles.identidade}>
                                {instituicao.imagem
                                    ? <img src={instituicao.imagem} alt="" className={styles.avatar} />
                                    : <div className={styles.avatar} />}
                                <h1 className={styles.nome}>{instituicao.nome}</h1>
                            </div>

                            <div className={styles.dados}>
                                {/* Quem é dono do perfil não segue nem doa para si mesmo */}
                                {!ehDono && (
                                    <div className={styles.botoesPerfil}>
                                        {estaLogado && (
                                            <button
                                                type="button"
                                                className={`${styles.seguir} ${seguindo ? styles.jaSegue : ''}`}
                                                onClick={seguir}
                                            >
                                                {seguindo ? 'Seguindo' : 'Seguir'}
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            className={styles.seguir}
                                            onClick={() => setDoando({ item: null })}
                                        >
                                            Doar
                                        </button>
                                    </div>
                                )}

                                {instituicao.endereco && (
                                    <p>
                                        {instituicao.endereco}
                                        {instituicao.numero ? `, N${instituicao.numero}` : ''}
                                    </p>
                                )}
                                {instituicao.email && <p>Email: {instituicao.email}</p>}
                                {instituicao.pix && (
                                    <>
                                        <p>Chave pix: {formatarChavePix(instituicao.pix)}</p>
                                        <small>Faça sua doação por essa chave pix</small>
                                    </>
                                )}
                            </div>

                            <div className={styles.icones}>
                                {estaLogado && !ehDono && (
                                    <button
                                        type="button"
                                        className={styles.icone}
                                        onClick={conversar}
                                        aria-label="Conversar"
                                        title="Enviar mensagem"
                                    >
                                        <svg width="36" height="36" viewBox="0 0 24 24" fill="currentColor">
                                            <path d="M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" />
                                        </svg>
                                    </button>
                                )}
                                <button
                                    type="button"
                                    className={styles.icone}
                                    onClick={compartilhar}
                                    aria-label="Compartilhar"
                                    title="Compartilhar perfil"
                                >
                                    <svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor">
                                        <circle cx="18" cy="5" r="3" />
                                        <circle cx="6" cy="12" r="3" />
                                        <circle cx="18" cy="19" r="3" />
                                        <path d="M8.500 10.500l7-4M8.500 13.500l7 4" stroke="currentColor" strokeWidth="2" />
                                    </svg>
                                </button>
                            </div>
                        </section>

                        <div className={styles.conteudo}>
                            {instituicao.meta && (
                                <section>
                                    <div className={styles.barra}>
                                        <div
                                            className={styles.progresso}
                                            style={{
                                                width: `${Math.min(100, (instituicao.meta.atual / instituicao.meta.total) * 100)}%`
                                            }}
                                        />
                                        <span>
                                            Meta: {moeda(instituicao.meta.atual)} de {moeda(instituicao.meta.total)}
                                        </span>
                                    </div>
                                    <small className={styles.legenda}>
                                        Esse dinheiro ajuda a manter a instituição funcionando
                                    </small>
                                </section>
                            )}

                            {itens.length > 0 && (
                                <>
                                    <h2 className={styles.secao}>Itens que você pode doar:</h2>
                                    <div className={styles.itens}>
                                        {itens.map(item => (
                                            <button
                                                key={item.nome}
                                                type="button"
                                                className={`${styles.item} ${item.urgente ? styles.urgente : ''}`}
                                                onClick={() => { if (!ehDono) setDoando({ item }); }}
                                            >
                                                <strong>{item.nome}</strong>
                                                <span className={styles.emoji}>{item.icone}</span>
                                                <span>{textoEstoque(item)}</span>
                                            </button>
                                        ))}
                                    </div>
                                </>
                            )}

                            <h2 className={styles.secao}>Sobre a instituição:</h2>
                            <p className={styles.sobre}>{instituicao.sobre}</p>
                        </div>

                        <section className={styles.publicacoes}>
                            <h2 className={styles.secao}>Publicações:</h2>
                            <div className={styles.posts}>
                                {posts.length === 0 && <p>Nenhuma publicação ainda.</p>}
                                {posts.map(post => (
                                    <Postagem
                                        key={post.id}
                                        post={post}
                                        podeExcluir={ehDono}
                                        onExcluido={() => setVersao(v => v + 1)}
                                    />
                                ))}
                            </div>
                        </section>
                    </>
                )}
            </main>

            {doando && instituicao && (
                <Doacao
                    instituicao={instituicao}
                    item={doando.item}
                    onFechar={() => setDoando(null)}
                />
            )}
        </div>
    );
}

export default Perfil;