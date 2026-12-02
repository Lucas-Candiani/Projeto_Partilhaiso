import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { useSessao } from '../../utilitarios/sessao';
import styles from './Doacao.module.css';

function Doacao({ instituicao, item, onFechar }){
    const { usuario } = useSessao();
    const estaLogado = Boolean(usuario?.id);

    // Enquanto o popup está aberto: Esc fecha e a página de trás não rola
    useEffect(() => {
        function aoApertar(evento){
            if (evento.key === 'Escape') onFechar();
        }

        document.addEventListener('keydown', aoApertar);
        const overflowAnterior = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        return () => {
            document.removeEventListener('keydown', aoApertar);
            document.body.style.overflow = overflowAnterior;
        };
    }, [onFechar]);

    const enderecoCompleto = instituicao.endereco
        ? `${instituicao.endereco}${instituicao.numero ? `, N° ${instituicao.numero}` : ''}`
        : 'Endereço não informado pela instituição.';

    return createPortal(
        <div
            className={styles.fundo}
            onClick={(e) => { if (e.target === e.currentTarget) onFechar(); }}
        >
            <div
                className={styles.janela}
                role="dialog"
                aria-modal="true"
                aria-labelledby="titulo-doacao"
            >
                <header className={styles.cabecalho}>
                    <h2 id="titulo-doacao">Doação</h2>
                    <button
                        type="button"
                        className={styles.fechar}
                        onClick={onFechar}
                        aria-label="Fechar"
                    >
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none"
                             stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                            <line x1="4" y1="4" x2="20" y2="20" />
                            <line x1="20" y1="4" x2="4" y2="20" />
                        </svg>
                    </button>
                </header>

                <div className={styles.final} style={{ padding: '1.8em 1.5em', lineHeight: 1.6 }}>
                    {item && (
                        <p className={styles.itemEscolhido} style={{ marginBottom: '0.8em' }}>
                            Item selecionado: <strong>{item.nome}</strong>
                        </p>
                    )}

                    <p style={{ fontSize: '1.05rem', marginBottom: '1.2em' }}>
                        Agradecemos muito sua ajuda, entregue sua doação no endereço:{' '}
                        <strong>{enderecoCompleto}</strong>
                    </p>

                    <p style={{ fontSize: '0.95rem', color: '#555555', marginBottom: '1.6em' }}>
                        Tem alguma dúvida sobre a doação?{' '}
                        {estaLogado ? (
                            'Clique no ícone de mensagem no perfil para conversar conosco.'
                        ) : (
                            <>
                                <Link
                                    to="/login"
                                    onClick={onFechar}
                                    style={{ color: 'var(--verdeClaro)', fontWeight: 600 }}
                                >
                                    Faça login
                                </Link>{' '}
                                e envie-nos uma mensagem.
                            </>
                        )}
                    </p>

                    <button type="button" className={styles.doar} onClick={onFechar}>
                        Fechar
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
}

export default Doacao;