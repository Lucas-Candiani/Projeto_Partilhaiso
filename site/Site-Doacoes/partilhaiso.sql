-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: localhost
-- Tempo de geração: 16/11/2026 às 16:33
-- Versão do servidor: 10.4.32-MariaDB
-- Versão do PHP: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Banco de dados: `partilhaiso`
--

-- --------------------------------------------------------

--
-- Estrutura para tabela `comentarios`
--

CREATE TABLE `comentarios` (
  `id` int(11) NOT NULL,
  `postId` int(11) NOT NULL,
  `contaId` int(11) DEFAULT NULL,
  `autor` varchar(150) NOT NULL,
  `texto` text NOT NULL,
  `criadoEm` bigint(20) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Despejando dados para a tabela `comentarios`
--

INSERT INTO `comentarios` (`id`, `postId`, `contaId`, `autor`, `texto`, `criadoEm`) VALUES
(4, 2, 4, 'Lucas', 'Gostei', 1793108648564);

-- --------------------------------------------------------

--
-- Estrutura para tabela `contas`
--

CREATE TABLE `contas` (
  `id` int(11) NOT NULL,
  `tipo` enum('pessoal','institucional') NOT NULL,
  `nome` varchar(100) NOT NULL,
  `nomeCompleto` varchar(150) NOT NULL,
  `email` varchar(150) NOT NULL,
  `telefone` varchar(30) NOT NULL,
  `tipoDocumento` enum('CPF','CNPJ') DEFAULT NULL,
  `documento` varchar(20) DEFAULT NULL,
  `senhaHash` varchar(100) NOT NULL,
  `imagem` mediumtext DEFAULT NULL,
  `instituicaoId` int(11) DEFAULT NULL,
  `criadoEm` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Despejando dados para a tabela `contas`
--

INSERT INTO `contas` (`id`, `tipo`, `nome`, `nomeCompleto`, `email`, `telefone`, `tipoDocumento`, `documento`, `senhaHash`, `imagem`, `instituicaoId`, `criadoEm`) VALUES
(1, 'pessoal', 'jonas232', 'jonas mirabda', 'teste@gmail.com', '3535313322', NULL, NULL, '$2b$10$YW3OVkYolOnu0vhTd/iCrOWKx9V2m0MtM/q3yaBqwDXH6kXpqvC6G', NULL, NULL, '2026-10-25 17:13:00'),
(3, 'institucional', 'Crescer', 'Jose de Souza', 'rdsds3@gmail.com', '3535313322', 'CPF', '12343223421', '$2b$10$PwraGKX5gw/3vtrAm8eDWuE9LIzx9ZD2u9vY27DJoJrgLj.xWFqLu', NULL, NULL, '2026-10-25 17:21:10'),
(4, 'pessoal', 'Lucas', 'Lucas Candiani', 'lucas@gmail.com', '35998915439', NULL, NULL, '$2b$10$gunLW58LtdjongFFWR4u0uPVBpFsSWXQuHBHHoMDz1DUC6F3nBUsO', NULL, NULL, '2026-10-27 13:41:33'),
(5, 'pessoal', 'Jonata', 'Jonata da Silva Miranda', 'mirandajhon099@gmail.com', '35 3135-3432', NULL, NULL, '$2b$10$t8zUCYPsIetllLNWwK2xtutij8vE80yq1hnxdPKTB1r9lfCiaBhaa', NULL, NULL, '2026-11-16 11:21:22'),
(6, 'institucional', 'Lar São Vincente', 'Jose de Souza', 'jonata.miranda@estudante.ufla.br', '3535313322', 'CPF', '52980077815', '$2b$10$4BJBjiyPMNGhrVBph9Lr6eDUuA9HAJxA6flmWHpF8UXaGkNLT59SO', NULL, 7, '2026-11-16 11:41:17'),
(8, 'pessoal', 'jonas232', 'jonas mirabda', 'mirandajh434on099@gmail.com', '35998915439', NULL, NULL, '$2b$10$IPnf.2ex/6ix1wLAtomaguZU3UEPuTZxVhEttFm5m5gpIsamNEkEi', NULL, NULL, '2026-11-16 13:42:16'),
(9, 'institucional', 'jonas mirabda', 'ddf fdaf sdgffd', 'sdfds@gmail.com', '3535313322', 'CPF', '52980077836', '$2b$10$aMB1C9g9QNP6DaLqGhaw6eYJ8XgqV2Oe9Aiu6JmQVlaAJiBfBYRc2', NULL, 8, '2026-11-16 13:59:46'),
(11, 'pessoal', 'Jonatã Miranda', 'Jonata da Silva Miranda', 'jonata.miranda1@estudante.ufla.br', '35992012543', NULL, NULL, '$2b$10$MaL83NAoxwWys2OaUCL58O.X0CR3gF0AYlM/kvbigmFle7t/6Lr4.', NULL, NULL, '2026-11-16 14:28:01'),
(12, 'pessoal', 'Jonatã', 'Jonatã da Silva Miranda', 'jonatamiranda3@gmail.com', '35992012543', NULL, NULL, '$2b$10$BUAQPHhoMG16Dwf7nravTOCFVLMOAJpEBwgPJEjvr88gkP/8lcEM.', NULL, NULL, '2026-11-16 14:29:55'),
(13, 'institucional', 'SOS Dogs', 'Maria Lurdes da Silva', 'maria.lurdes464@gmail.com', '35913453353', 'CNPJ', '87522363000175', '$2b$10$DyvgBw/x.oJCXD/f9uqtuOS74cAlVHprWICjRHDIfhvXZXIrDdTw2', NULL, 9, '2026-11-16 14:32:35');

-- --------------------------------------------------------

--
-- Estrutura para tabela `conversas`
--

CREATE TABLE `conversas` (
  `id` int(11) NOT NULL,
  `contaA` int(11) NOT NULL,
  `contaB` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Despejando dados para a tabela `conversas`
--

INSERT INTO `conversas` (`id`, `contaA`, `contaB`) VALUES
(1, 3, 4);

-- --------------------------------------------------------

--
-- Estrutura para tabela `doacoes`
--

CREATE TABLE `doacoes` (
  `id` int(11) NOT NULL,
  `instituicaoId` int(11) NOT NULL,
  `contaId` int(11) DEFAULT NULL,
  `doador` varchar(150) DEFAULT NULL,
  `mensagem` text DEFAULT NULL,
  `item` varchar(150) DEFAULT NULL,
  `criadoEm` bigint(20) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Despejando dados para a tabela `doacoes`
--

INSERT INTO `doacoes` (`id`, `instituicaoId`, `contaId`, `doador`, `mensagem`, `item`, `criadoEm`) VALUES
(1, 2, NULL, 'Nome', 'Olá! Gostaria de doar: Cobertores.', 'Cobertores', 1792362469318),
(2, 2, NULL, 'Nome', 'Olá! Gostaria de doar: Cobertores.', 'Cobertores', 1792362484037),
(3, 2, NULL, 'Nome', '', '', 1792362487643),
(4, 2, NULL, 'Nome', '', '', 1792367540214),
(7, 2, 4, 'Lucas', 'da um real', NULL, 1793108758966);

-- --------------------------------------------------------

--
-- Estrutura para tabela `instituicoes`
--

CREATE TABLE `instituicoes` (
  `id` int(11) NOT NULL,
  `nome` varchar(150) NOT NULL,
  `descricao` varchar(255) DEFAULT NULL,
  `recursos` varchar(255) DEFAULT NULL,
  `imagem` mediumtext DEFAULT NULL,
  `endereco` varchar(255) DEFAULT NULL,
  `numero` varchar(20) DEFAULT NULL,
  `email` varchar(150) DEFAULT NULL,
  `pix` varchar(150) DEFAULT NULL,
  `meta` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`meta`)),
  `sobre` text DEFAULT NULL,
  `itens` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`itens`)),
  `voluntarios` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`voluntarios`))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Despejando dados para a tabela `instituicoes`
--

INSERT INTO `instituicoes` (`id`, `nome`, `descricao`, `recursos`, `imagem`, `endereco`, `numero`, `email`, `pix`, `meta`, `sobre`, `itens`, `voluntarios`) VALUES
(2, 'Lar de idosos', 'Instituição cuidadora de idosos', 'Cesta básica, cobertas e fraldas', '/imagens/idosos.jpg', NULL, NULL, NULL, '00.00.000', NULL, 'Um lar acolhedor para idosos de São Sebastião do Paraíso.', '[{\"nome\":\"Cobertores\",\"icone\":\"🛏️\",\"atual\":0,\"meta\":10,\"ativo\":true},{\"nome\":\"Fraldas\",\"icone\":\"🧷\",\"atual\":0,\"meta\":20,\"ativo\":true}]', NULL),
(3, 'ONG dos patos', 'Primeira ONG que cuida de patos sem lagos', 'Ração', '/imagens/patos.jpg', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
(4, 'Projeto Criança', 'Projeto de ensino integral para crianças de até 10 anos', 'Roupas infantil e cesta básica', '/imagens/balao.jpg', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
(7, 'Lar São Vincente', NULL, NULL, NULL, NULL, NULL, 'jonata.miranda@estudante.ufla.br', '35318100', NULL, 'LEgal', '[]', '{\"ativo\":false,\"texto\":\"\"}'),
(8, 'Teste', NULL, NULL, NULL, NULL, NULL, 'sdfds@gmail.com', '52980077836', NULL, NULL, '[]', '{\"ativo\":false,\"texto\":\"\"}'),
(9, 'SOS Dogs', NULL, NULL, NULL, 'Rua José de Belo', '34', 'maria.lurdes464@gmail.com', '87522363000175', NULL, 'Instituição de cuidado de doguinhos', '[]', '{\"ativo\":true,\"texto\":\"Precisamos de volunetários para dar banho nos dogs\"}');

-- --------------------------------------------------------

--
-- Estrutura para tabela `mensagens`
--

CREATE TABLE `mensagens` (
  `id` int(11) NOT NULL,
  `conversaId` int(11) NOT NULL,
  `remetenteId` int(11) NOT NULL,
  `texto` text DEFAULT NULL,
  `imagem` mediumtext DEFAULT NULL,
  `enviadoEm` bigint(20) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Despejando dados para a tabela `mensagens`
--

INSERT INTO `mensagens` (`id`, `conversaId`, `remetenteId`, `texto`, `imagem`, `enviadoEm`) VALUES
(1, 1, 4, 'bom dia', NULL, 1793108789139),
(2, 1, 4, 'quero doar', NULL, 1793108822463),
(3, 1, 3, 'boa noite', NULL, 1794784362254);

-- --------------------------------------------------------

--
-- Estrutura para tabela `posts`
--

CREATE TABLE `posts` (
  `id` int(11) NOT NULL,
  `instituicaoId` int(11) NOT NULL,
  `tempo` varchar(20) DEFAULT NULL,
  `criadoEm` bigint(20) DEFAULT NULL,
  `texto` text DEFAULT NULL,
  `imagem` mediumtext DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Despejando dados para a tabela `posts`
--

INSERT INTO `posts` (`id`, `instituicaoId`, `tempo`, `criadoEm`, `texto`, `imagem`) VALUES
(2, 2, '13h', NULL, 'Hoje o dia foi marcado por muito aprendizado, como usar o whatssap!', '/imagens/post-idosos.jpg');

-- --------------------------------------------------------

--
-- Estrutura para tabela `redefinicoes_senha`
--

CREATE TABLE `redefinicoes_senha` (
  `id` int(11) NOT NULL,
  `contaId` int(11) NOT NULL,
  `tokenHash` char(64) NOT NULL,
  `expiraEm` bigint(20) NOT NULL,
  `usado` tinyint(1) NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Despejando dados para a tabela `redefinicoes_senha`
--

INSERT INTO `redefinicoes_senha` (`id`, `contaId`, `tokenHash`, `expiraEm`, `usado`) VALUES
(1, 5, '6a041b5cfb8c094772c593d4de677ab41b451c816fd46156f9535dd27e75c3cb', 1794832392812, 1);

-- --------------------------------------------------------

--
-- Estrutura para tabela `seguidores`
--

CREATE TABLE `seguidores` (
  `contaId` int(11) NOT NULL,
  `instituicaoId` int(11) NOT NULL,
  `criadoEm` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Despejando dados para a tabela `seguidores`
--

INSERT INTO `seguidores` (`contaId`, `instituicaoId`, `criadoEm`) VALUES
(3, 2, '2026-11-15 23:14:43'),
(4, 2, '2026-10-27 13:45:50'),
(5, 2, '2026-11-16 11:21:35');

-- --------------------------------------------------------

--
-- Estrutura para tabela `sessions`
--

CREATE TABLE `sessions` (
  `session_id` varchar(128) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  `expires` int(11) UNSIGNED NOT NULL,
  `data` mediumtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Índices para tabelas despejadas
--

--
-- Índices de tabela `comentarios`
--
ALTER TABLE `comentarios`
  ADD PRIMARY KEY (`id`),
  ADD KEY `postId` (`postId`),
  ADD KEY `contaId` (`contaId`);

--
-- Índices de tabela `contas`
--
ALTER TABLE `contas`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`),
  ADD UNIQUE KEY `instituicaoId` (`instituicaoId`);

--
-- Índices de tabela `conversas`
--
ALTER TABLE `conversas`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `par` (`contaA`,`contaB`),
  ADD KEY `contaB` (`contaB`);

--
-- Índices de tabela `doacoes`
--
ALTER TABLE `doacoes`
  ADD PRIMARY KEY (`id`),
  ADD KEY `instituicaoId` (`instituicaoId`),
  ADD KEY `contaId` (`contaId`);

--
-- Índices de tabela `instituicoes`
--
ALTER TABLE `instituicoes`
  ADD PRIMARY KEY (`id`);

--
-- Índices de tabela `mensagens`
--
ALTER TABLE `mensagens`
  ADD PRIMARY KEY (`id`),
  ADD KEY `conversaId` (`conversaId`),
  ADD KEY `remetenteId` (`remetenteId`);

--
-- Índices de tabela `posts`
--
ALTER TABLE `posts`
  ADD PRIMARY KEY (`id`),
  ADD KEY `instituicaoId` (`instituicaoId`);

--
-- Índices de tabela `redefinicoes_senha`
--
ALTER TABLE `redefinicoes_senha`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `tokenHash` (`tokenHash`),
  ADD KEY `contaId` (`contaId`);

--
-- Índices de tabela `seguidores`
--
ALTER TABLE `seguidores`
  ADD PRIMARY KEY (`contaId`,`instituicaoId`),
  ADD KEY `instituicaoId` (`instituicaoId`);

--
-- Índices de tabela `sessions`
--
ALTER TABLE `sessions`
  ADD PRIMARY KEY (`session_id`);

--
-- AUTO_INCREMENT para tabelas despejadas
--

--
-- AUTO_INCREMENT de tabela `comentarios`
--
ALTER TABLE `comentarios`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT de tabela `contas`
--
ALTER TABLE `contas`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=14;

--
-- AUTO_INCREMENT de tabela `conversas`
--
ALTER TABLE `conversas`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT de tabela `doacoes`
--
ALTER TABLE `doacoes`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT de tabela `instituicoes`
--
ALTER TABLE `instituicoes`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=10;

--
-- AUTO_INCREMENT de tabela `mensagens`
--
ALTER TABLE `mensagens`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT de tabela `posts`
--
ALTER TABLE `posts`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT de tabela `redefinicoes_senha`
--
ALTER TABLE `redefinicoes_senha`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- Restrições para tabelas despejadas
--

--
-- Restrições para tabelas `comentarios`
--
ALTER TABLE `comentarios`
  ADD CONSTRAINT `comentarios_ibfk_1` FOREIGN KEY (`postId`) REFERENCES `posts` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `comentarios_ibfk_2` FOREIGN KEY (`contaId`) REFERENCES `contas` (`id`) ON DELETE SET NULL;

--
-- Restrições para tabelas `contas`
--
ALTER TABLE `contas`
  ADD CONSTRAINT `contas_ibfk_1` FOREIGN KEY (`instituicaoId`) REFERENCES `instituicoes` (`id`) ON DELETE SET NULL;

--
-- Restrições para tabelas `conversas`
--
ALTER TABLE `conversas`
  ADD CONSTRAINT `conversas_ibfk_1` FOREIGN KEY (`contaA`) REFERENCES `contas` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `conversas_ibfk_2` FOREIGN KEY (`contaB`) REFERENCES `contas` (`id`) ON DELETE CASCADE;

--
-- Restrições para tabelas `doacoes`
--
ALTER TABLE `doacoes`
  ADD CONSTRAINT `doacoes_ibfk_1` FOREIGN KEY (`instituicaoId`) REFERENCES `instituicoes` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `doacoes_ibfk_2` FOREIGN KEY (`contaId`) REFERENCES `contas` (`id`) ON DELETE SET NULL;

--
-- Restrições para tabelas `mensagens`
--
ALTER TABLE `mensagens`
  ADD CONSTRAINT `mensagens_ibfk_1` FOREIGN KEY (`conversaId`) REFERENCES `conversas` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `mensagens_ibfk_2` FOREIGN KEY (`remetenteId`) REFERENCES `contas` (`id`) ON DELETE CASCADE;

--
-- Restrições para tabelas `posts`
--
ALTER TABLE `posts`
  ADD CONSTRAINT `posts_ibfk_1` FOREIGN KEY (`instituicaoId`) REFERENCES `instituicoes` (`id`) ON DELETE CASCADE;

--
-- Restrições para tabelas `redefinicoes_senha`
--
ALTER TABLE `redefinicoes_senha`
  ADD CONSTRAINT `redefinicoes_senha_ibfk_1` FOREIGN KEY (`contaId`) REFERENCES `contas` (`id`) ON DELETE CASCADE;

--
-- Restrições para tabelas `seguidores`
--
ALTER TABLE `seguidores`
  ADD CONSTRAINT `seguidores_ibfk_1` FOREIGN KEY (`contaId`) REFERENCES `contas` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `seguidores_ibfk_2` FOREIGN KEY (`instituicaoId`) REFERENCES `instituicoes` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
