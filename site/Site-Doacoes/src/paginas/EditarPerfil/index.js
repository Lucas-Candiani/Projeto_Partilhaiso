import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../utilitarios/api';
import { reduzirImagem } from '../../utilitarios/reduzirImagem';
import { useSessao } from '../../utilitarios/sessao';
import {
    mascaraChavePix,
    formatarChavePix,
    tipoDaChavePix,
    chavePixParaSalvar,
    validarChavePix
} from '../../utilitarios/formatar';
import styles from './EditarPerfil.module.css';

// Texto de exemplo de cada tipo de chave Pix
const PLACEHOLDER_PIX = {
    cpf: '000.000.000-00',
    cnpj: '00.000.000/0000-00',
    telefone: '(00) 00000-0000',
    email: 'instituicao@email.com',
    aleatoria: '00000000-0000-0000-0000-000000000000'
};

// Formata dígitos no estilo de banco: "7880" -> "R$ 78,80"
function mascaraMoeda(valor) {
    const digitos = String(valor ?? '').replace(/\D/g, '');
    if (!digitos) return '';
    const numero = Number(digitos) / 100;
    return numero.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

// Converte número salvo no banco (ex: 78.8) para texto mascarado ("R$ 78,80")
function numeroParaMoeda(valor) {
    if (valor === '' || valor === null || valor === undefined) return '';
    const numero = Number(valor);
    if (Number.isNaN(numero)) return '';
    return numero.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

// Converte texto mascarado ("R$ 1.250,50") de volta para número (1250.5)
function moedaParaNumero(texto) {
    const digitos = String(texto ?? '').replace(/\D/g, '');
    if (!digitos) return 0;
    return Number(digitos) / 100;
}

// Botão "sim | não". O lado escolhido fica cinza, como no design
function SimNao({ valor, onChange }){
    return (
        <div className={styles.simNao}>
            <button
                type="button"
                className={valor ? styles.escolhido : ''}
                onClick={() => onChange(true)}
            >
                sim
            </button>
            <button
                type="button"
                className={!valor ? styles.escolhido : ''}
                onClick={() => onChange(false)}
            >
                não
            </button>
        </div>
    );
}

function EditarPerfil(){
    const navigate = useNavigate();
    const { usuario, recarregar } = useSessao();
    const inputFoto = useRef(null);

    const [instituicaoId, setInstituicaoId] = useState(null);
    const [carregando, setCarregando] = useState(true);
    const [semPermissao, setSemPermissao] = useState(false);
    const [salvando, setSalvando] = useState(false);
    const [erro, setErro] = useState('');

    // Tipo da chave Pix escolhida (cpf, cnpj, telefone, email ou aleatoria)
    const [pixTipo, setPixTipo] = useState('cpf');

    // Um único useState guarda todos os campos do formulário
    const [form, setForm] = useState({
        imagem: '',
        nome: '',
        email: '',
        pix: '',
        endereco: '',
        numero: '',
        voluntariosAtivo: false,
        voluntariosTexto: '',
        sobre: '',
        metaAtiva: false,
        metaAtual: '',
        metaTotal: ''
    });

    // Preenche o formulário com os dados atuais da instituição
    useEffect(() => {
        // Só quem tem uma instituição pode editar um perfil
        if (!usuario.instituicaoId){
            setSemPermissao(true);
            setCarregando(false);
            return;
        }

        setInstituicaoId(usuario.instituicaoId);

        api(`/instituicoes/${usuario.instituicaoId}`)
            .then(inst => {
                // Descobre o tipo da chave salva e mostra ela com a máscara
                setPixTipo(tipoDaChavePix(inst.pix));

                setForm({
                    imagem: inst.imagem || '',
                    nome: inst.nome || '',
                    email: inst.email || '',
                    pix: formatarChavePix(inst.pix || ''),
                    endereco: inst.endereco || '',
                    numero: inst.numero || '',
                    voluntariosAtivo: inst.voluntarios?.ativo || false,
                    voluntariosTexto: inst.voluntarios?.texto || '',
                    sobre: inst.sobre || '',
                    metaAtiva: Boolean(inst.meta),
                    metaAtual: numeroParaMoeda(inst.meta?.atual),
                    metaTotal: numeroParaMoeda(inst.meta?.total)
                });
                setCarregando(false);
            })
            .catch(() => {
                setErro('Não foi possível carregar os dados. Verifique se o servidor está ligado.');
                setCarregando(false);
            });
    }, [usuario.instituicaoId]);

    // Atualiza um campo de texto usando o "name" do input
    function alterar(evento){
        setForm({ ...form, [evento.target.name]: evento.target.value });
    }

    // Atualiza campos de moeda com máscara estilo banco (R$ 0,00)
    function alterarMoeda(evento){
        setForm({
            ...form,
            [evento.target.name]: mascaraMoeda(evento.target.value)
        });
    }

    // Atualiza um campo direto (usado pelos botões sim/não)
    function definir(campo, valor){
        setForm({ ...form, [campo]: valor });
    }

    // Trocou o tipo da chave Pix: limpa o campo para digitar de novo
    function trocarTipoPix(evento){
        setPixTipo(evento.target.value);
        setForm({ ...form, pix: '' });
    }

    // Digitando a chave Pix: aplica a máscara do tipo escolhido
    function alterarPix(evento){
        setForm({ ...form, pix: mascaraChavePix(pixTipo, evento.target.value) });
    }

    async function escolherFoto(evento){
        const arquivo = evento.target.files[0];
        if (!arquivo) return;

        try {
            const imagem = await reduzirImagem(arquivo);
            definir('imagem', imagem);
        } catch {
            setErro('Não foi possível usar essa imagem.');
        }
    }

    async function salvar(evento){
        evento.preventDefault();
        setErro('');

        const erroPix = validarChavePix(pixTipo, form.pix);
        if (erroPix){
            setErro(erroPix);
            return;
        }

        const atualNumerico = moedaParaNumero(form.metaAtual);
        const totalNumerico = moedaParaNumero(form.metaTotal);

        if (form.metaAtiva && totalNumerico <= 0){
            setErro('Informe o valor total da meta financeira.');
            return;
        }

        setSalvando(true);

        const corpo = {
            imagem: form.imagem,
            nome: form.nome,
            email: form.email,
            // CPF/CNPJ vão só com números; telefone vai como +55DDDNUMERO
            pix: chavePixParaSalvar(pixTipo, form.pix),
            endereco: form.endereco,
            numero: form.numero,
            sobre: form.sobre,
            voluntarios: {
                ativo: form.voluntariosAtivo,
                texto: form.voluntariosTexto
            },
            // Se a meta estiver desligada, ela é removida do perfil
            meta: form.metaAtiva
                ? { atual: atualNumerico, total: totalNumerico }
                : null
        };

        try {
            // PATCH altera só os campos enviados, sem apagar o resto da instituição
            await api(`/instituicoes/${instituicaoId}`, { metodo: 'PATCH', corpo });

            await recarregar(); // o nome novo aparece na barra lateral
            navigate(`/instituicao/${instituicaoId}`);
        } catch (e) {
            setErro(e.message);
            setSalvando(false);
        }
    }

    if (carregando){
        return <p className={styles.aviso}>Carregando...</p>;
    }

    if (semPermissao){
        return <p className={styles.aviso}>Somente instituições podem editar um perfil.</p>;
    }

    return (
        <div className={styles.pagina}>
            <form className={styles.cartao} onSubmit={salvar}>
                {/* ---------- Parte de cima ---------- */}
                <section className={styles.secao}>
                    <div className={styles.topo}>
                        <button
                            type="button"
                            className={styles.voltar}
                            onClick={() => navigate(-1)}
                            aria-label="Voltar"
                        >
                            ←
                        </button>
                        <h1 className={styles.titulo}>Editar perfil</h1>
                    </div>

                    <div className={styles.foto}>
                        {form.imagem
                            ? <img src={form.imagem} alt="" className={styles.avatar} />
                            : <div className={styles.avatar} />}

                        <input
                            type="file"
                            accept="image/*"
                            ref={inputFoto}
                            onChange={escolherFoto}
                            hidden
                        />
                        <button
                            type="button"
                            className={styles.editarFoto}
                            onClick={() => inputFoto.current.click()}
                        >
                            Editar foto
                        </button>
                    </div>

                    <div className={styles.colunas}>
                        <div>
                            <div className={styles.campo}>
                                <label htmlFor="nome">Nome</label>
                                <input
                                    id="nome"
                                    name="nome"
                                    type="text"
                                    placeholder="Nome"
                                    value={form.nome}
                                    onChange={alterar}
                                    required
                                />
                            </div>

                            <div className={styles.campo}>
                                <label htmlFor="email">Email</label>
                                <input
                                    id="email"
                                    name="email"
                                    type="email"
                                    placeholder="instituicao@gmail.com"
                                    value={form.email}
                                    onChange={alterar}
                                />
                            </div>

                            <div className={styles.campo}>
                                <label htmlFor="pix">Chave pix para receber doações</label>
                                <select
                                    id="pixTipo"
                                    value={pixTipo}
                                    onChange={trocarTipoPix}
                                    style={{ marginBottom: '0.4em' }}
                                >
                                    <option value="cpf">CPF</option>
                                    <option value="cnpj">CNPJ</option>
                                    <option value="telefone">Telefone</option>
                                    <option value="email">Email</option>
                                    <option value="aleatoria">Chave aleatória</option>
                                </select>
                                <input
                                    id="pix"
                                    name="pix"
                                    type="text"
                                    placeholder={PLACEHOLDER_PIX[pixTipo]}
                                    value={form.pix}
                                    onChange={alterarPix}
                                />
                            </div>
                        </div>

                        <div>
                            <div className={styles.endereco}>
                                <div className={styles.campo}>
                                    <label htmlFor="endereco">Endereço</label>
                                    <input
                                        id="endereco"
                                        name="endereco"
                                        type="text"
                                        placeholder="Rua Alecrim Dourado"
                                        value={form.endereco}
                                        onChange={alterar}
                                    />
                                </div>
                                <div className={styles.campo}>
                                    <label htmlFor="numero">Número</label>
                                    <input
                                        id="numero"
                                        name="numero"
                                        type="text"
                                        placeholder="35"
                                        value={form.numero}
                                        onChange={alterar}
                                    />
                                </div>
                            </div>

                            <div className={styles.campo}>
                                <div className={styles.rotuloComToggle}>
                                    <label htmlFor="voluntariosTexto">Convocar voluntários</label>
                                    <SimNao
                                        valor={form.voluntariosAtivo}
                                        onChange={(v) => definir('voluntariosAtivo', v)}
                                    />
                                </div>
                                <p className={styles.nota}>
                                    Neste campo, informe ao voluntário qual será a função
                                    dele na instituição
                                </p>
                                <div className={styles.areaTexto}>
                                    <textarea
                                        id="voluntariosTexto"
                                        name="voluntariosTexto"
                                        placeholder="Precisamos de voluntários para ajudar os idosos na parte da manhã"
                                        maxLength={150}
                                        value={form.voluntariosTexto}
                                        onChange={alterar}
                                        disabled={!form.voluntariosAtivo}
                                        rows={4}
                                    />
                                    <span className={styles.contador}>
                                        limite de caracteres {form.voluntariosTexto.length}/150
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* ---------- Parte de baixo ---------- */}
                <section className={`${styles.secao} ${styles.baixo}`}>
                    <div className={styles.colunas}>
                        <div className={styles.campo}>
                            <label htmlFor="sobre">Sobre a instituição</label>
                            <div className={styles.areaTexto}>
                                <textarea
                                    id="sobre"
                                    name="sobre"
                                    placeholder="Fale um pouco sobre a instituição..."
                                    maxLength={250}
                                    value={form.sobre}
                                    onChange={alterar}
                                    rows={9}
                                />
                                <span className={styles.contador}>
                                    limite de caracteres {form.sobre.length}/250
                                </span>
                            </div>
                        </div>

                        <div className={styles.campo}>
                            <div className={styles.rotuloComToggle}>
                                <label>Meta financeira</label>
                                <SimNao
                                    valor={form.metaAtiva}
                                    onChange={(v) => definir('metaAtiva', v)}
                                />
                            </div>
                            <p className={styles.nota}>
                                Você pode adicionar no perfil da instituição uma meta
                                financeira de doações
                            </p>

                            <div className={styles.valores}>
                                <div>
                                    <label htmlFor="metaAtual">Valor arrecadado</label>
                                    <input
                                        id="metaAtual"
                                        name="metaAtual"
                                        type="text"
                                        inputMode="numeric"
                                        placeholder="R$ 0,00"
                                        value={form.metaAtual}
                                        onChange={alterarMoeda}
                                        disabled={!form.metaAtiva}
                                    />
                                </div>
                                <div>
                                    <label htmlFor="metaTotal">Meta total</label>
                                    <input
                                        id="metaTotal"
                                        name="metaTotal"
                                        type="text"
                                        inputMode="numeric"
                                        placeholder="R$ 0,00"
                                        value={form.metaTotal}
                                        onChange={alterarMoeda}
                                        disabled={!form.metaAtiva}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    {erro && <p className={styles.erro}>{erro}</p>}

                    <div className={styles.acoes}>
                        <button type="submit" className={styles.salvar} disabled={salvando}>
                            {salvando ? 'Salvando...' : 'Salvar alterações'}
                        </button>
                    </div>
                </section>
            </form>
        </div>
    );
}

export default EditarPerfil;