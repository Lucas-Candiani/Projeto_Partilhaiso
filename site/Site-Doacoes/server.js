require('dotenv').config();
const nodemailer = require('nodemailer');

const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');
const session = require('express-session');
const MySQLStore = require('express-mysql-session')(session);
const { soDigitos, cpfValido, cnpjValido, telefoneValido, normalizarPix } = require('./validadores');
const app = express();
const producao = process.env.NODE_ENV === 'production';

// ---------------------------------------------------------------------------
// Configuração
// ---------------------------------------------------------------------------
const configBanco = {
  host: process.env.DB_HOST || "127.0.0.1",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "partilhaiso",
};

const pool = mysql.createPool({
  ...configBanco,
  waitForConnections: true,
  connectionLimit: 10,
});

let segredo = process.env.SESSION_SECRET;
if (!segredo) {
  // Sem segredo no .env, cria um aleatório (os logins caem a cada reinício).
  segredo = crypto.randomBytes(32).toString("hex");
  console.warn(
    "Aviso: defina SESSION_SECRET no .env para manter os logins entre reinícios.",
  );
}

const origens = (
  process.env.CORS_ORIGIN || "http://localhost:3000,http://127.0.0.1:3000"
)
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.set("trust proxy", 1);

const usandoTunel = process.env.TUNEL === "true" || producao;

// credentials: true deixa o navegador enviar o cookie de login para a API
app.use(cors({ origin: origens, credentials: true }));
app.use(express.json({ limit: "5mb" })); // as fotos viajam como texto (base64)

app.use(
  session({
    name: "partilhaiso.sid",
    secret: segredo,
    store: new MySQLStore(configBanco),
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: usandoTunel ? "none" : "lax",
      secure: usandoTunel,
      maxAge: 1000 * 60 * 60 * 24 * 7,
    },
  }),
);

// ---------------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------------
class ErroHttp extends Error {
  constructor(status, mensagem) {
    super(mensagem);
    this.status = status;
  }
}

// Colunas JSON podem chegar como texto ou como objeto, dependendo do servidor
function lerJson(valor) {
  if (typeof valor !== 'string') return valor;
  try {
    return JSON.parse(valor);
  } catch {
    return null;
  }
}

function instituicaoDaLinha(linha) {
  return {
    ...linha,
    meta: lerJson(linha.meta),
    itens: lerJson(linha.itens) || [],
    voluntarios: lerJson(linha.voluntarios) || { ativo: false, texto: '' }
  };
}

function texto(valor, max, rotulo, { obrigatorio = true } = {}) {
  const limpo = typeof valor === 'string' ? valor.trim() : '';
  if (!limpo && obrigatorio) throw new ErroHttp(400, `Preencha: ${rotulo}.`);
  if (limpo.length > max) throw new ErroHttp(400, `${rotulo} é grande demais.`);
  return limpo;
}

function imagem(valor) {
  if (valor === undefined || valor === null || valor === '') return null;
  if (
    typeof valor !== 'string' ||
    !valor.startsWith('data:image/') ||
    valor.length > 4_000_000
  ) {
    throw new ErroHttp(400, 'Imagem inválida ou grande demais.');
  }
  return valor;
}

function idDaRota(valor) {
  const id = Number(valor);
  if (!Number.isInteger(id) || id <= 0) throw new ErroHttp(400, 'Identificador inválido.');
  return id;
}

function exigirLogin(req, res, next) {
  if (!req.session.contaId) {
    return next(new ErroHttp(401, 'Entre na sua conta para continuar.'));
  }
  next();
}

function exigirInstituicao(req, res, next) {
  if (!req.session.contaId) {
    return next(new ErroHttp(401, 'Entre na sua conta para continuar.'));
  }
  if (!req.session.instituicaoId) {
    return next(new ErroHttp(403, 'Somente contas institucionais podem fazer isso.'));
  }
  next();
}

// Dados da pessoa logada, no formato que o site espera
async function carregarUsuario(contaId) {
  const [contas] = await pool.execute(
    `SELECT c.id, c.tipo, c.nome, c.imagem, c.instituicaoId, i.nome AS nomeInstituicao
       FROM contas c
       LEFT JOIN instituicoes i ON i.id = c.instituicaoId
      WHERE c.id = ?`,
    [contaId]
  );

  if (!contas.length) return null;

  const conta = contas[0];
  const [seguidos] = await pool.execute(
    'SELECT instituicaoId FROM seguidores WHERE contaId = ? ORDER BY criadoEm',
    [contaId]
  );

  return {
    logado: true,
    id: conta.id,
    tipo: conta.tipo,
    nome: conta.nomeInstituicao || conta.nome,
    imagem: conta.imagem || '',
    instituicaoId: conta.instituicaoId,
    seguindo: seguidos.map(s => s.instituicaoId)
  };
}

// Troca o id da sessão ao entrar (evita "session fixation") e grava o login
function iniciarSessao(req, conta) {
  return new Promise((resolve, reject) => {
    req.session.regenerate(erro => {
      if (erro) return reject(erro);

      req.session.contaId = conta.id;
      req.session.instituicaoId = conta.instituicaoId || null;

      req.session.save(erroSalvar => (erroSalvar ? reject(erroSalvar) : resolve()));
    });
  });
}

// Limite simples de tentativas de login (por IP + email), em memória
const tentativas = new Map();
const MAX_TENTATIVAS = 10;
const JANELA = 15 * 60 * 1000;

function limitarLogin(chave) {
  const agora = Date.now();
  const registro = tentativas.get(chave);

  if (!registro || agora - registro.inicio > JANELA) {
    tentativas.set(chave, { inicio: agora, total: 1 });
    return;
  }

  registro.total += 1;
  if (registro.total > MAX_TENTATIVAS) {
    throw new ErroHttp(429, 'Muitas tentativas. Aguarde alguns minutos e tente de novo.');
  }
}

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validarCadastro(corpo) {
  const email = texto(corpo.email, 150, 'Email').toLowerCase();
  if (!EMAIL_VALIDO.test(email)) throw new ErroHttp(400, 'Email inválido.');

  const telefone = soDigitos(texto(corpo.telefone, 30, 'Telefone'));
  if (!telefoneValido(telefone)) throw new ErroHttp(400, 'Telefone inválido. Informe o DDD e o número.');
  const senha = typeof corpo.senha === 'string' ? corpo.senha : '';
  if (senha.length < 8) throw new ErroHttp(400, 'A senha precisa ter pelo menos 8 caracteres.');
  if (senha.length > 72) throw new ErroHttp(400, 'A senha pode ter no máximo 72 caracteres.');
  if (senha !== corpo.confirmacao) throw new ErroHttp(400, 'As senhas não são iguais.');

  return { email, telefone, senha };
}

function emailJaCadastrado(erro) {
  return erro && erro.code === 'ER_DUP_ENTRY';
}

// Hash de mentira, usado para o login demorar igual quando o email não existe
const HASH_FALSO = bcrypt.hashSync('senha-inexistente', 10);

// ---------------------------------------------------------------------------
// Autenticação
// ---------------------------------------------------------------------------
app.get('/', (req, res) => {
  res.json({ mensagem: 'API PartilhaISO funcionando!' });
});

app.post('/auth/cadastro-pessoal', async (req, res) => {
  const corpo = req.body ?? {};
  const { email, telefone, senha } = validarCadastro(corpo);
  const nome = texto(corpo.perfil, 100, 'Nome de perfil');
  const nomeCompleto = texto(corpo.nome, 150, 'Nome completo');
  const senhaHash = await bcrypt.hash(senha, 10);

  let resultado;
  try {
    [resultado] = await pool.execute(
      `INSERT INTO contas (tipo, nome, nomeCompleto, email, telefone, senhaHash)
       VALUES ('pessoal', ?, ?, ?, ?, ?)`,
      [nome, nomeCompleto, email, telefone, senhaHash]
    );
  } catch (erro) {
    if (emailJaCadastrado(erro)) throw new ErroHttp(409, 'Já existe uma conta com esse email.');
    throw erro;
  }

  await iniciarSessao(req, { id: resultado.insertId });
  res.status(201).json(await carregarUsuario(resultado.insertId));
});

app.post('/auth/cadastro-institucional', async (req, res) => {
  const corpo = req.body ?? {};
  const { email, telefone, senha } = validarCadastro(corpo);
  const nome = texto(corpo.nome, 150, 'Nome da instituição');
  const responsavel = texto(corpo.responsavel, 150, 'Nome completo');

  const tipoDocumento = corpo.tipoDoc === 'CNPJ' ? 'CNPJ' : 'CPF';
  const documento = soDigitos(texto(corpo.documento, 30, tipoDocumento));
  const documentoValido = tipoDocumento === 'CPF' ? cpfValido(documento) : cnpjValido(documento);
  if (!documentoValido) throw new ErroHttp(400, `${tipoDocumento} inválido.`);

  const senhaHash = await bcrypt.hash(senha, 10);

  // A instituição e a conta nascem juntas: se uma falhar, nenhuma é criada
  const conexao = await pool.getConnection();
  let contaId;
  let instituicaoId;

  try {
    await conexao.beginTransaction();

    const [inst] = await conexao.execute(
      `INSERT INTO instituicoes (nome, email, itens, voluntarios)
       VALUES (?, ?, ?, ?)`,
      [nome, email, '[]', JSON.stringify({ ativo: false, texto: '' })]
    );
    instituicaoId = inst.insertId;

    const [conta] = await conexao.execute(
      `INSERT INTO contas
         (tipo, nome, nomeCompleto, email, telefone, tipoDocumento, documento, senhaHash, instituicaoId)
       VALUES ('institucional', ?, ?, ?, ?, ?, ?, ?, ?)`,
      [nome, responsavel, email, telefone, tipoDocumento, documento, senhaHash, instituicaoId]
    );
    contaId = conta.insertId;

    await conexao.commit();
  } catch (erro) {
    await conexao.rollback();
    if (emailJaCadastrado(erro)) throw new ErroHttp(409, 'Já existe uma conta com esse email.');
    throw erro;
  } finally {
    conexao.release();
  }

  await iniciarSessao(req, { id: contaId, instituicaoId });
  res.status(201).json(await carregarUsuario(contaId));
});

app.post('/auth/login', async (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const senha = typeof req.body?.senha === 'string' ? req.body.senha : '';

  if (!email || !senha) throw new ErroHttp(400, 'Informe email e senha.');

  limitarLogin(`${req.ip}|${email}`);

  const [contas] = await pool.execute(
    'SELECT id, senhaHash, instituicaoId FROM contas WHERE email = ?',
    [email]
  );

  const conta = contas[0];
  const confere = await bcrypt.compare(senha, conta ? conta.senhaHash : HASH_FALSO);

  if (!conta || !confere) throw new ErroHttp(401, 'Email ou senha incorretos.');

  tentativas.delete(`${req.ip}|${email}`);
  await iniciarSessao(req, conta);
  res.json(await carregarUsuario(conta.id));
});

app.post('/auth/logout', (req, res, next) => {
  req.session.destroy(erro => {
    if (erro) return next(erro);
    res.clearCookie('partilhaiso.sid');
    res.json({});
  });
});

// O site chama isto ao abrir para saber se existe alguém logado
app.get('/auth/me', async (req, res) => {
  if (!req.session.contaId) return res.json({ logado: false });

  const usuario = await carregarUsuario(req.session.contaId);

  if (!usuario) {
    // A conta foi apagada: encerra a sessão
    return req.session.destroy(() => res.json({ logado: false }));
  }

  res.json(usuario);
});

app.patch('/auth/perfil', exigirLogin, async (req, res) => {
  const foto = imagem(req.body?.imagem);

  await pool.execute(
    'UPDATE contas SET imagem = ? WHERE id = ?',
    [foto, req.session.contaId]
  );

  res.json(await carregarUsuario(req.session.contaId));
});

// ---------------------------------------------------------------------------
// Instituições
// ---------------------------------------------------------------------------
app.get('/instituicoes', async (req, res) => {
  const [linhas] = await pool.query('SELECT * FROM instituicoes ORDER BY id');
  res.json(linhas.map(instituicaoDaLinha));
});

app.get('/instituicoes/:id', async (req, res) => {
  const [linhas] = await pool.execute(
    'SELECT * FROM instituicoes WHERE id = ?',
    [idDaRota(req.params.id)]
  );

  if (!linhas.length) throw new ErroHttp(404, 'Instituição não encontrada.');
  res.json(instituicaoDaLinha(linhas[0]));
});

// Só o dono altera o próprio perfil e os próprios pedidos
app.patch('/instituicoes/:id', exigirInstituicao, async (req, res) => {
  const id = idDaRota(req.params.id);
  if (id !== req.session.instituicaoId) {
    throw new ErroHttp(403, 'Você só pode editar a sua própria instituição.');
  }

  const corpo = req.body ?? {};
  const campos = {};

  if ('nome' in corpo) campos.nome = texto(corpo.nome, 150, 'Nome da instituição');
  if ('descricao' in corpo) campos.descricao = texto(corpo.descricao, 255, 'Descrição', { obrigatorio: false }) || null;
  if ('recursos' in corpo) campos.recursos = texto(corpo.recursos, 255, 'Recursos', { obrigatorio: false }) || null;
  if ('email' in corpo) campos.email = texto(corpo.email, 150, 'Email', { obrigatorio: false }) || null;
  if ('pix' in corpo) {
    const bruto = texto(corpo.pix, 150, 'Chave pix', { obrigatorio: false });
    try {
      campos.pix = normalizarPix(bruto);
    } catch (e) {
      throw new ErroHttp(400, e.message);
    }
  }
  if ('endereco' in corpo) campos.endereco = texto(corpo.endereco, 255, 'Endereço', { obrigatorio: false }) || null;
  if ('numero' in corpo) campos.numero = texto(String(corpo.numero ?? ''), 20, 'Número', { obrigatorio: false }) || null;
  if ('sobre' in corpo) campos.sobre = texto(corpo.sobre, 5000, 'Sobre', { obrigatorio: false }) || null;
  if ('imagem' in corpo) campos.imagem = imagem(corpo.imagem);
  if ('capa' in corpo) campos.capa = imagem(corpo.capa);

  if ('meta' in corpo) {
    const meta = corpo.meta;
    if (meta === null) {
      campos.meta = null;
    } else {
      const atual = Number(meta?.atual);
      const total = Number(meta?.total);
      if (!Number.isFinite(atual) || !Number.isFinite(total) || atual < 0 || total <= 0) {
        throw new ErroHttp(400, 'Meta financeira inválida.');
      }
      campos.meta = JSON.stringify({ atual, total });
    }
  }

  if ('voluntarios' in corpo) {
    const v = corpo.voluntarios;
    campos.voluntarios = JSON.stringify({
      ativo: Boolean(v?.ativo),
      texto: texto(v?.texto ?? '', 1000, 'Texto de voluntários', { obrigatorio: false })
    });
  }

  if ('itens' in corpo) {
    if (!Array.isArray(corpo.itens) || corpo.itens.length > 200) {
      throw new ErroHttp(400, 'Lista de pedidos inválida.');
    }
    campos.itens = JSON.stringify(corpo.itens);
  }

  const nomes = Object.keys(campos);
  if (nomes.length) {
    await pool.execute(
      `UPDATE instituicoes SET ${nomes.map(n => `\`${n}\` = ?`).join(', ')} WHERE id = ?`,
      [...nomes.map(n => campos[n]), id]
    );
  }

  const [linhas] = await pool.execute('SELECT * FROM instituicoes WHERE id = ?', [id]);
  res.json(instituicaoDaLinha(linhas[0]));
});

// Seguir / deixar de seguir (alterna a cada chamada)
app.post('/seguir/:id', exigirLogin, async (req, res) => {
  const id = idDaRota(req.params.id);
  const contaId = req.session.contaId;

  if (id === req.session.instituicaoId) {
    throw new ErroHttp(400, 'Uma instituição não pode seguir a si mesma.');
  }

  const [inst] = await pool.execute('SELECT id FROM instituicoes WHERE id = ?', [id]);
  if (!inst.length) throw new ErroHttp(404, 'Instituição não encontrada.');

  const [removido] = await pool.execute(
    'DELETE FROM seguidores WHERE contaId = ? AND instituicaoId = ?',
    [contaId, id]
  );

  if (!removido.affectedRows) {
    await pool.execute(
      'INSERT IGNORE INTO seguidores (contaId, instituicaoId) VALUES (?, ?)',
      [contaId, id]
    );
  }

  const usuario = await carregarUsuario(contaId);
  res.json({ seguindo: usuario.seguindo });
});

// ---------------------------------------------------------------------------
// Postagens e comentários
// ---------------------------------------------------------------------------
app.get('/posts', async (req, res) => {
  let sql = 'SELECT * FROM posts';
  const parametros = [];

  if (req.query.instituicaoId !== undefined) {
    sql += ' WHERE instituicaoId = ?';
    parametros.push(idDaRota(req.query.instituicaoId));
  }

  const [linhas] = await pool.execute(`${sql} ORDER BY id DESC`, parametros);
  res.json(linhas);
});

// O post sempre pertence à instituição da conta logada (não vem do navegador)
app.post('/posts', exigirInstituicao, async (req, res) => {
  const corpo = req.body ?? {};
  const legenda = texto(corpo.texto, 2000, 'Legenda', { obrigatorio: false });
  const foto = imagem(corpo.imagem);

  if (!legenda && !foto) throw new ErroHttp(400, 'Adicione uma foto ou escreva uma legenda.');

  const [resultado] = await pool.execute(
    'INSERT INTO posts (instituicaoId, criadoEm, texto, imagem) VALUES (?, ?, ?, ?)',
    [req.session.instituicaoId, Date.now(), legenda, foto]
  );

  const [linhas] = await pool.execute('SELECT * FROM posts WHERE id = ?', [resultado.insertId]);
  res.status(201).json(linhas[0]);
});

// Os comentários da postagem são apagados junto (ON DELETE CASCADE)
app.delete('/posts/:id', exigirInstituicao, async (req, res) => {
  const [resultado] = await pool.execute(
    'DELETE FROM posts WHERE id = ? AND instituicaoId = ?',
    [idDaRota(req.params.id), req.session.instituicaoId]
  );

  if (!resultado.affectedRows) {
    throw new ErroHttp(404, 'Publicação não encontrada ou não é da sua instituição.');
  }

  res.json({});
});
app.get('/comentarios', async (req, res) => {
  const [linhas] = await pool.execute(
    `SELECT com.id,
            com.postId,
            com.autor,
            com.texto,
            com.criadoEm,
            COALESCE(i.imagem, c.imagem) AS imagem
       FROM comentarios com
       LEFT JOIN contas c ON c.id = com.contaId
       LEFT JOIN instituicoes i ON i.id = c.instituicaoId
      WHERE com.postId = ?
      ORDER BY com.criadoEm, com.id`,
    [idDaRota(req.query.postId)]
  );
  res.json(linhas);
});

app.post('/comentarios', exigirLogin, async (req, res) => {
  const corpo = req.body ?? {};
  const postId = idDaRota(corpo.postId);
  const conteudo = texto(corpo.texto, 1000, 'Comentário');

  const [posts] = await pool.execute('SELECT id FROM posts WHERE id = ?', [postId]);
  if (!posts.length) throw new ErroHttp(404, 'Publicação não encontrada.');

  // O nome do autor vem da conta logada, nunca do navegador
  const usuario = await carregarUsuario(req.session.contaId);

  const [resultado] = await pool.execute(
    'INSERT INTO comentarios (postId, contaId, autor, texto, criadoEm) VALUES (?, ?, ?, ?, ?)',
    [postId, usuario.id, usuario.nome, conteudo, Date.now()]
  );

  const [linhas] = await pool.execute(
    `SELECT com.id,
            com.postId,
            com.autor,
            com.texto,
            com.criadoEm,
            COALESCE(i.imagem, c.imagem) AS imagem
       FROM comentarios com
       LEFT JOIN contas c ON c.id = com.contaId
       LEFT JOIN instituicoes i ON i.id = c.instituicaoId
      WHERE com.id = ?`,
    [resultado.insertId]
  );
  res.status(201).json(linhas[0]);
});

// ---------------------------------------------------------------------------
// Chat (conversa entre duas contas)
// ---------------------------------------------------------------------------
function par(a, b) {
  return a < b ? [a, b] : [b, a];
}

async function acharOuCriarConversa(contaId, outraContaId) {
  const [contaA, contaB] = par(contaId, outraContaId);

  await pool.execute('INSERT IGNORE INTO conversas (contaA, contaB) VALUES (?, ?)', [contaA, contaB]);

  const [linhas] = await pool.execute(
    'SELECT id FROM conversas WHERE contaA = ? AND contaB = ?',
    [contaA, contaB]
  );
  return linhas[0].id;
}

async function exigirParticipante(conversaId, contaId) {
  const [linhas] = await pool.execute(
    'SELECT id FROM conversas WHERE id = ? AND (contaA = ? OR contaB = ?)',
    [conversaId, contaId, contaId]
  );
  if (!linhas.length) throw new ErroHttp(404, 'Conversa não encontrada.');
}

// "de" vira "eu" ou "outro", como a tela já espera
function mensagemDaLinha(linha, contaId) {
  return {
    id: linha.id,
    conversaId: linha.conversaId,
    de: linha.remetenteId === contaId ? 'eu' : 'outro',
    texto: linha.texto || '',
    imagem: linha.imagem || '',
    enviadoEm: Number(linha.enviadoEm)
  };
}

async function gravarMensagem(conversaId, remetenteId, conteudo, foto) {
  const [resultado] = await pool.execute(
    'INSERT INTO mensagens (conversaId, remetenteId, texto, imagem, enviadoEm) VALUES (?, ?, ?, ?, ?)',
    [conversaId, remetenteId, conteudo || null, foto, Date.now()]
  );

  const [linhas] = await pool.execute('SELECT * FROM mensagens WHERE id = ?', [resultado.insertId]);
  return linhas[0];
}

app.get('/chat/conversas', exigirLogin, async (req, res) => {
  const eu = req.session.contaId;

  const [linhas] = await pool.execute(
    `SELECT c.id,
            COALESCE(i.nome, o.nome)     AS nome,
            COALESCE(i.imagem, o.imagem) AS imagem
       FROM conversas c
       JOIN contas o ON o.id = IF(c.contaA = ?, c.contaB, c.contaA)
       LEFT JOIN instituicoes i ON i.id = o.instituicaoId
      WHERE c.contaA = ? OR c.contaB = ?
      ORDER BY (SELECT MAX(m.enviadoEm) FROM mensagens m WHERE m.conversaId = c.id) DESC, c.id DESC`,
    [eu, eu, eu]
  );

  res.json(linhas);
});

// Começa (ou retoma) a conversa com a conta de uma instituição
app.post('/chat/conversas', exigirLogin, async (req, res) => {
  const instituicaoId = idDaRota(req.body?.instituicaoId);

  const [donas] = await pool.execute(
    'SELECT id FROM contas WHERE instituicaoId = ?',
    [instituicaoId]
  );

  if (!donas.length) {
    throw new ErroHttp(404, 'Essa instituição ainda não tem uma conta para receber mensagens.');
  }
  if (donas[0].id === req.session.contaId) {
    throw new ErroHttp(400, 'Você não pode conversar consigo mesmo.');
  }

  const id = await acharOuCriarConversa(req.session.contaId, donas[0].id);
  res.json({ id });
});

app.get('/chat/conversas/:id/mensagens', exigirLogin, async (req, res) => {
  const eu = req.session.contaId;
  const id = idDaRota(req.params.id);
  await exigirParticipante(id, eu);

  const [linhas] = await pool.execute(
    'SELECT * FROM mensagens WHERE conversaId = ? ORDER BY enviadoEm, id',
    [id]
  );
  res.json(linhas.map(l => mensagemDaLinha(l, eu)));
});

app.post('/chat/conversas/:id/mensagens', exigirLogin, async (req, res) => {
  const eu = req.session.contaId;
  const id = idDaRota(req.params.id);
  await exigirParticipante(id, eu);

  const conteudo = texto(req.body?.texto, 500, 'Mensagem', { obrigatorio: false });
  const foto = imagem(req.body?.imagem);
  if (!conteudo && !foto) throw new ErroHttp(400, 'A mensagem está vazia.');

  const linha = await gravarMensagem(id, eu, conteudo, foto);
  res.status(201).json(mensagemDaLinha(linha, eu));
});

// ---------------------------------------------------------------------------
// Doações
// ---------------------------------------------------------------------------
// Registra o interesse em doar. Quem doa pode estar sem login; se estiver
// logado, a mensagem também chega no chat da instituição.
app.post('/doacoes', async (req, res) => {
  const corpo = req.body ?? {};
  const instituicaoId = idDaRota(corpo.instituicaoId);
  const mensagem = texto(corpo.mensagem, 1000, 'Mensagem', { obrigatorio: false });
  const item = texto(corpo.item, 150, 'Item', { obrigatorio: false });

  const [inst] = await pool.execute('SELECT id FROM instituicoes WHERE id = ?', [instituicaoId]);
  if (!inst.length) throw new ErroHttp(404, 'Instituição não encontrada.');

  const usuario = req.session.contaId ? await carregarUsuario(req.session.contaId) : null;

  const [resultado] = await pool.execute(
    `INSERT INTO doacoes (instituicaoId, contaId, doador, mensagem, item, criadoEm)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [instituicaoId, usuario ? usuario.id : null, usuario ? usuario.nome : null, mensagem || null, item || null, Date.now()]
  );

  if (usuario && mensagem) {
    const [donas] = await pool.execute('SELECT id FROM contas WHERE instituicaoId = ?', [instituicaoId]);

    if (donas.length && donas[0].id !== usuario.id) {
      const conversaId = await acharOuCriarConversa(usuario.id, donas[0].id);
      await gravarMensagem(conversaId, usuario.id, mensagem, null);
    }
  }

  res.status(201).json({ id: resultado.insertId });
});
// ---------------------------------------------------------------------------
// Recuperação de senha por email
// ---------------------------------------------------------------------------
const emailer = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 465),
  secure: Number(process.env.SMTP_PORT || 465) === 465,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
});

const hashDoToken = token => crypto.createHash('sha256').update(token).digest('hex');
const UMA_HORA = 1000 * 60 * 60;

app.post('/auth/esqueci-senha', async (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  if (!EMAIL_VALIDO.test(email)) throw new ErroHttp(400, 'Email inválido.');

  limitarLogin(`esqueci|${req.ip}`);

  // A resposta é sempre a mesma, exista a conta ou não (não revela quem tem cadastro)
  const resposta = { mensagem: 'Se o email estiver cadastrado, enviamos um link para redefinir a senha.' };

  const [contas] = await pool.execute('SELECT id, nome FROM contas WHERE email = ?', [email]);
  if (!contas.length) return res.json(resposta);

  const conta = contas[0];
  const token = crypto.randomBytes(32).toString('hex');

  await pool.execute('DELETE FROM redefinicoes_senha WHERE contaId = ?', [conta.id]);
  await pool.execute(
    'INSERT INTO redefinicoes_senha (contaId, tokenHash, expiraEm) VALUES (?, ?, ?)',
    [conta.id, hashDoToken(token), Date.now() + UMA_HORA]
  );

  const link = `${process.env.SITE_URL || 'http://localhost:3000'}/redefinir-senha/${token}`;

  try {
    await emailer.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: email,
      subject: 'Partilhaíso - redefinição de senha',
      text:
        `Olá, ${conta.nome}!\n\n` +
        `Para criar uma nova senha, acesse o link abaixo (vale por 1 hora):\n${link}\n\n` +
        `Se você não pediu isso, ignore este email.`,
      html:
        `<p>Olá, ${conta.nome}!</p>` +
        `<p>Para criar uma nova senha, clique no link abaixo (vale por 1 hora):</p>` +
        `<p><a href="${link}">Redefinir minha senha</a></p>` +
        `<p>Se você não pediu isso, ignore este email.</p>`
    });
  } catch (erro) {
    console.error('Falha ao enviar email de recuperação:', erro.message);
  }

  res.json(resposta);
});

app.post('/auth/redefinir-senha', async (req, res) => {
  const token = typeof req.body?.token === 'string' ? req.body.token : '';
  const senha = typeof req.body?.senha === 'string' ? req.body.senha : '';

  if (senha.length < 8) throw new ErroHttp(400, 'A senha precisa ter pelo menos 8 caracteres.');
  if (senha.length > 72) throw new ErroHttp(400, 'A senha pode ter no máximo 72 caracteres.');
  if (senha !== req.body.confirmacao) throw new ErroHttp(400, 'As senhas não são iguais.');

  const [linhas] = await pool.execute(
    'SELECT id, contaId FROM redefinicoes_senha WHERE tokenHash = ? AND usado = 0 AND expiraEm > ?',
    [hashDoToken(token), Date.now()]
  );
  if (!linhas.length) throw new ErroHttp(400, 'Link inválido ou expirado. Peça um novo.');

  const senhaHash = await bcrypt.hash(senha, 10);
  await pool.execute('UPDATE contas SET senhaHash = ? WHERE id = ?', [senhaHash, linhas[0].contaId]);
  await pool.execute('UPDATE redefinicoes_senha SET usado = 1 WHERE contaId = ?', [linhas[0].contaId]);

  res.json({ mensagem: 'Senha alterada! Já pode entrar.' });
});
// ---------------------------------------------------------------------------
// Erros
// ---------------------------------------------------------------------------
app.use((req, res) => {
  res.status(404).json({ erro: 'Rota não encontrada.' });
});

app.use((erro, req, res, next) => {
  if (res.headersSent) return next(erro);

  if (erro instanceof ErroHttp) {
    return res.status(erro.status).json({ erro: erro.message });
  }

  // Erros do express.json (JSON quebrado, corpo grande demais)
  if (erro.status === 413) return res.status(413).json({ erro: 'Arquivo grande demais.' });
  if (erro.type === 'entity.parse.failed') return res.status(400).json({ erro: 'Dados inválidos.' });

  console.error('Erro na API:', erro);
  res.status(500).json({ erro: 'Ocorreu um erro ao processar a solicitação.' });
});

async function iniciar() {
  try {
    const conexao = await pool.getConnection();
    await conexao.ping();
    conexao.release();

    const porta = Number(process.env.API_PORT || 3001);

    app.listen(porta, () => {
      console.log(`API PartilhaISO rodando em http://localhost:${porta}`);
    });
  } catch (erro) {
    console.error('Não foi possível conectar ao MySQL:', erro.message);
    process.exit(1);
  }
}

iniciar();