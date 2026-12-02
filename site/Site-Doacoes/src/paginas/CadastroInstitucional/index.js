import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Cabecalho from '../../componentes/Cabecalho';
import CampoSenha from '../../componentes/CampoSenha';
import Rodape from '../../componentes/Rodape';
import { api } from '../../utilitarios/api';
import { useSessao } from '../../utilitarios/sessao';
import styles from './CadastroInstitucional.module.css';
import {
    mascaraTelefone, mascaraCPF, mascaraCNPJ,
    telefoneValido, cpfValido, cnpjValido
} from '../../utilitarios/formatar';
function CadastroInstitucional(){
    const navigate = useNavigate();
    const { entrar } = useSessao();
    const [enviando, setEnviando] = useState(false);
    const [tipoDoc, setTipoDoc] = useState('CPF');
    const [erro, setErro] = useState('');

    // Um único useState guarda todos os campos do formulário
    const [dados, setDados] = useState({
        nome: '',
        documento: '',
        responsavel: '',
        email: '',
        telefone: '',
        senha: '',
        confirmacao: ''
    });

    // O "name" de cada input diz qual campo do objeto deve ser atualizado
    function alterar(evento){
        const { name, value } = evento.target;
        let novo = value;
        if (name === 'telefone') novo = mascaraTelefone(value);
        if (name === 'documento') novo = tipoDoc === 'CPF' ? mascaraCPF(value) : mascaraCNPJ(value);
        // Forma funcional: sempre parte do valor mais recente do estado
        setDados((atual) => ({ ...atual, [name]: novo }));
    }

    function trocarDocumento(tipo){
        setTipoDoc(tipo);
        setErro('');
        setDados((atual) => ({ ...atual, documento: '' }));
    }

    async function enviar(evento){
        evento.preventDefault();

        const documentoOk = tipoDoc === 'CPF' ? cpfValido(dados.documento) : cnpjValido(dados.documento);
        if (!documentoOk){
            setErro(`${tipoDoc} inválido. Confira os números digitados.`);
            return;
        }
        if (!telefoneValido(dados.telefone)){
            setErro('Telefone inválido. Informe DDD e número, ex.: (35) 99999-9999.');
            return;
        }
        // Mesmas regras de senha do servidor, para o erro aparecer logo
        if (dados.senha.length < 8){
            setErro('A senha precisa ter pelo menos 8 caracteres.');
            return;
        }
        if (dados.senha !== dados.confirmacao){
            setErro('As senhas não são iguais.');
            return;
        }
        setErro('');
        setEnviando(true);

        try {
            // O servidor cria a instituição e a conta juntas e já deixa a pessoa logada
            const usuario = await api('/auth/cadastro-institucional', {
                metodo: 'POST',
                corpo: { ...dados, tipoDoc }
            });

            entrar(usuario);
            // Leva direto para o perfil, para completar as informações
            navigate('/editar-perfil');
        } catch (e) {
            setErro(e.message);
            setEnviando(false);
        }
    }

    return (
        <div className={styles.pagina}>
            <Cabecalho mostrarLogin={false} />

            <main className={styles.principal}>
                <div className={styles.topo}>
                    <button
                        className={styles.voltar}
                        onClick={() => navigate(-1)}
                        aria-label="Voltar"
                    >
                        ←
                    </button>
                    <h1 className={styles.titulo}>
                        Vamos fazer seu <br />
                        <span className={styles.naoQuebrar}>cadastro institucional</span>
                    </h1>
                </div>

                <form className={styles.formulario} onSubmit={enviar}>
                    <div className={styles.campo}>
                        <label htmlFor="nome">Nome da instituição</label>
                        <input
                            id="nome"
                            name="nome"
                            type="text"
                            placeholder="Insira o nome da instituição"
                            value={dados.nome}
                            onChange={alterar}
                            required
                        />
                        <p className={styles.dica}>
                            Esse nome aparecerá nas páginas públicas do site.
                            É possível alterá-lo a qualquer momento
                        </p>
                    </div>

                    <div className={styles.campo}>
                        <div className={styles.abas}>
                            {['CPF', 'CNPJ'].map((tipo) => (
                                <button
                                    key={tipo}
                                    type="button"
                                    className={`${styles.aba} ${tipoDoc === tipo ? styles.abaAtiva : ''}`}
                                    onClick={() => trocarDocumento(tipo)}
                                >
                                    {tipo}
                                </button>
                            ))}
                        </div>
                        <input
                            id="documento"
                            name="documento"
                            type="text"
                            inputMode="numeric"
                            maxLength={tipoDoc === 'CPF' ? 14 : 18}
                            placeholder={
                                tipoDoc === 'CPF'
                                    ? 'Insira o CPF do responsável'
                                    : 'Insira o CNPJ da instituição'
                            }
                            value={dados.documento}
                            onChange={alterar}
                            required
                        />
                    </div>

                    <div className={styles.campo}>
                        <label htmlFor="responsavel">Nome Completo</label>
                        <input
                            id="responsavel"
                            name="responsavel"
                            type="text"
                            placeholder="Insira o nome completo do responsável"
                            value={dados.responsavel}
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
                            placeholder="Email institucional ou do responsável"
                            value={dados.email}
                            onChange={alterar}
                            required
                        />
                    </div>

                    <div className={styles.campo}>
                        <label htmlFor="telefone">Telefone (WhatsApp)</label>
                        <input
                            id="telefone"
                            name="telefone"
                            type="tel"
                            placeholder="(00) 00000-0000"
                            maxLength={15}
                            autoComplete="tel"
                            value={dados.telefone}
                            onChange={alterar}
                            required
                        />
                    </div>

                    <CampoSenha
                        id="senha"
                        rotulo="Senha"
                        placeholder="Insira uma senha"
                        value={dados.senha}
                        onChange={alterar}
                    />

                    <CampoSenha
                        id="confirmacao"
                        rotulo="Confirmação da senha"
                        placeholder="Repita a senha"
                        value={dados.confirmacao}
                        onChange={alterar}
                    />

                    {erro && <p className={styles.erro}>{erro}</p>}

                    <button type="submit" className={styles.criar} disabled={enviando}>
                        {enviando ? 'Criando...' : 'Criar conta'}
                    </button>

                    <Link to="/login" className={styles.jaTenho}>Já tenho conta</Link>
                </form>
            </main>

            <Rodape />
        </div>
    );
}

export default CadastroInstitucional;