
require('dotenv').config();

const mysql = require('mysql2/promise');
const dados = require('./db.json');

// Importa só o conteúdo público (instituições, posts, comentários, doações).
// Usuários, conversas e mensagens do db.json eram de teste: agora existem
// contas de verdade, criadas pelas telas de cadastro.

// Converte undefined em NULL e serializa os valores JSON.
const seguro = valor => valor === undefined ? null : valor;

const jsonSeguro = valor =>
  valor === undefined || valor === null
    ? null
    : JSON.stringify(valor);

async function importar() {
  let conexao;

  try {
    conexao = await mysql.createConnection({
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'partilhaiso'
    });

    await conexao.beginTransaction();

    // INSTITUIÇÕES
    for (const r of dados.instituicoes || []) {
      await conexao.execute(
        `INSERT INTO instituicoes
        (id, nome, descricao, recursos, imagem, endereco, numero,
         email, pix, meta, sobre, itens, voluntarios)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
        nome=VALUES(nome),
        descricao=VALUES(descricao),
        recursos=VALUES(recursos),
        imagem=VALUES(imagem),
        endereco=VALUES(endereco),
        numero=VALUES(numero),
        email=VALUES(email),
        pix=VALUES(pix),
        meta=VALUES(meta),
        sobre=VALUES(sobre),
        itens=VALUES(itens),
        voluntarios=VALUES(voluntarios)`,
        [
          seguro(r.id),
          seguro(r.nome),
          seguro(r.descricao),
          seguro(r.recursos),
          seguro(r.imagem),
          seguro(r.endereco),
          seguro(r.numero),
          seguro(r.email),
          seguro(r.pix),
          jsonSeguro(r.meta),
          seguro(r.sobre),
          jsonSeguro(r.itens),
          jsonSeguro(r.voluntarios)
        ]
      );
    }

    // PUBLICAÇÕES
    for (const r of dados.posts || []) {
      await conexao.execute(
        `INSERT INTO posts (id, instituicaoId, tempo, criadoEm, texto, imagem)
         VALUES (?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
         instituicaoId=VALUES(instituicaoId),
         tempo=VALUES(tempo),
         criadoEm=VALUES(criadoEm),
         texto=VALUES(texto),
         imagem=VALUES(imagem)`,
        [
          seguro(r.id),
          seguro(r.instituicaoId),
          seguro(r.tempo),
          seguro(r.criadoEm),
          seguro(r.texto),
          seguro(r.imagem)
        ]
      );
    }

    // DOAÇÕES
    for (const r of dados.doacoes || []) {
      await conexao.execute(
        `INSERT INTO doacoes
         (id, instituicaoId, doador, mensagem, criadoEm, item)
         VALUES (?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
         instituicaoId=VALUES(instituicaoId),
         doador=VALUES(doador),
         mensagem=VALUES(mensagem),
         criadoEm=VALUES(criadoEm),
         item=VALUES(item)`,
        [
          seguro(r.id),
          seguro(r.instituicaoId),
          seguro(r.doador),
          seguro(r.mensagem),
          seguro(r.criadoEm),
          seguro(r.item)
        ]
      );
    }

    // COMENTÁRIOS
    for (const r of dados.comentarios || []) {
      await conexao.execute(
        `INSERT INTO comentarios (id, postId, autor, texto, criadoEm)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
         postId=VALUES(postId),
         autor=VALUES(autor),
         texto=VALUES(texto),
         criadoEm=VALUES(criadoEm)`,
        [
          seguro(r.id),
          seguro(r.postId),
          seguro(r.autor),
          seguro(r.texto),
          seguro(r.criadoEm)
        ]
      );
    }

    await conexao.commit();

    console.log('\nImportação concluída com sucesso!');
    console.log('Instituições:', (dados.instituicoes || []).length);
    console.log('Posts:', (dados.posts || []).length);
    console.log('Doações:', (dados.doacoes || []).length);
    console.log('Comentários:', (dados.comentarios || []).length);

  } catch (erro) {
    if (conexao) {
      try {
        await conexao.rollback();
      } catch (erroRollback) {
        console.error('Erro ao reverter transação:', erroRollback.message);
      }
    }

    console.error('\nFalha na importação:', erro.message);
    process.exitCode = 1;

  } finally {
    if (conexao) {
      await conexao.end();
    }
  }
}

importar();

