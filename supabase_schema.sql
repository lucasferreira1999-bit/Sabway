-- ==============================================================================
-- NET SUBWAY - SCHEMA DO BANCO DE DADOS POSTGRESQL (SUPABASE)
-- Execute este script no SQL Editor do Supabase para criar as tabelas completas.
-- ==============================================================================

-- 1. Habilitar extensão para geração de UUID
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Tabela de Usuários (users)
CREATE TABLE IF NOT EXISTS public.users (
    id BIGSERIAL PRIMARY KEY,
    uuid UUID DEFAULT uuid_generate_v4() UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    cpf VARCHAR(30) UNIQUE,
    phone VARCHAR(50),
    password_hash VARCHAR(255) NOT NULL,
    balance NUMERIC(12, 2) DEFAULT 0.00 NOT NULL,
    bonus_balance NUMERIC(12, 2) DEFAULT 50.00 NOT NULL,
    role VARCHAR(50) DEFAULT 'player' NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()) NOT NULL
);

-- 3. Tabela de Transações / Carteira (transactions)
CREATE TABLE IF NOT EXISTS public.transactions (
    id BIGSERIAL PRIMARY KEY,
    uuid UUID DEFAULT uuid_generate_v4() UNIQUE NOT NULL,
    user_id BIGINT REFERENCES public.users(id) ON DELETE CASCADE,
    user_uuid UUID,
    type VARCHAR(50) NOT NULL, -- 'deposit', 'withdraw', 'bet', 'win', 'loss', 'bonus'
    amount NUMERIC(12, 2) NOT NULL,
    status VARCHAR(50) DEFAULT 'concluido' NOT NULL, -- 'pendente', 'concluido', 'cancelado'
    details TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()) NOT NULL
);

-- 4. Tabela de Partidas do Jogo (matches)
CREATE TABLE IF NOT EXISTS public.matches (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT REFERENCES public.users(id) ON DELETE CASCADE,
    user_uuid UUID,
    bet_amount NUMERIC(12, 2) NOT NULL,
    target_meta NUMERIC(12, 2) NOT NULL,
    coins_collected INTEGER DEFAULT 0,
    final_result VARCHAR(50) NOT NULL, -- 'win', 'loss', 'abandoned'
    prize_amount NUMERIC(12, 2) DEFAULT 0.00,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()) NOT NULL
);

-- 5. Tabela de Depósitos PIX (pix_deposits)
CREATE TABLE IF NOT EXISTS public.pix_deposits (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT REFERENCES public.users(id) ON DELETE CASCADE,
    amount NUMERIC(12, 2) NOT NULL,
    qr_code TEXT NOT NULL,
    txid VARCHAR(100) UNIQUE NOT NULL,
    status VARCHAR(50) DEFAULT 'pendente' NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()) NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE DEFAULT (TIMEZONE('utc', NOW()) + INTERVAL '30 minutes') NOT NULL
);

-- Índices para buscas rápidas
CREATE INDEX IF NOT EXISTS idx_users_email ON public.users(email);
CREATE INDEX IF NOT EXISTS idx_users_cpf ON public.users(cpf);
CREATE INDEX IF NOT EXISTS idx_transactions_user ON public.transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_matches_user ON public.matches(user_id);

-- 6. Políticas de Segurança (Row Level Security - RLS)
-- Permite leitura e escrita pública com a chave Anon (padrão de jogos rápidos e SPAs)
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pix_deposits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Acesso publico anonimo aos usuarios" 
ON public.users FOR ALL TO anon USING (true) WITH CHECK (true);

CREATE POLICY "Acesso publico anonimo as transacoes" 
ON public.transactions FOR ALL TO anon USING (true) WITH CHECK (true);

CREATE POLICY "Acesso publico anonimo as partidas" 
ON public.matches FOR ALL TO anon USING (true) WITH CHECK (true);

CREATE POLICY "Acesso publico anonimo aos depositos pix" 
ON public.pix_deposits FOR ALL TO anon USING (true) WITH CHECK (true);

-- 7. Dados Iniciais de Demonstração / Administrador
INSERT INTO public.users (name, email, cpf, phone, password_hash, balance, bonus_balance, role)
VALUES 
('Lucas Ferreira', 'lucas@netsubwaybr.com', '12345678901', '(11) 98765-4321', '123456', 250.00, 50.00, 'admin'),
('Jogador VIP', 'vip@netsubwaybr.com', '98765432100', '(21) 99999-8888', '123456', 150.00, 50.00, 'player')
ON CONFLICT (email) DO NOTHING;
