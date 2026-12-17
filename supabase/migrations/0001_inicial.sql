-- Flor de Mel: estrutura inicial do banco (Supabase / Postgres)
-- Horários guardados em timestamptz; o fuso do estúdio é America/Sao_Paulo.

-- Equipe: só quem está aqui entra no acesso do estúdio.
create table equipe (
  user_id uuid primary key references auth.users on delete cascade,
  nome text not null,
  papel text not null check (papel in ('dona', 'funcionaria')),
  criado_em timestamptz not null default now()
);

create or replace function eh_equipe() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from equipe where user_id = auth.uid())
$$;

create or replace function eh_dona() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from equipe where user_id = auth.uid() and papel = 'dona')
$$;

-- Catálogo
create table servicos (
  id text primary key,
  nome text not null,
  preco_pix numeric(8,2) not null,
  preco_cartao numeric(8,2) not null,
  duracao_min int not null check (duracao_min > 0),
  ordem int not null default 0,
  ativo boolean not null default true
);

-- Clientes (identificadas pelo celular)
create table clientes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users on delete set null,
  nome text not null,
  celular text not null unique, -- formato E.164, ex.: +5551999990000
  aniversario date,
  aceita_mensagens boolean not null default true,
  bloqueada boolean not null default false,
  observacoes text,
  criado_em timestamptz not null default now()
);

-- Agendamentos
create table agendamentos (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references clientes on delete restrict,
  inicio timestamptz not null,
  fim timestamptz not null, -- já inclui o intervalo de limpeza
  status text not null default 'agendado'
    check (status in ('agendado', 'confirmado', 'remarcar', 'cancelado', 'realizado', 'faltou')),
  criado_por text not null default 'cliente' check (criado_por in ('cliente', 'estudio')),
  lembrete_enviado_em timestamptz,
  criado_em timestamptz not null default now()
);
create index agendamentos_inicio_idx on agendamentos (inicio);

create table agendamento_servicos (
  agendamento_id uuid not null references agendamentos on delete cascade,
  servico_id text not null references servicos,
  preco_pix numeric(8,2) not null,   -- preço do dia do agendamento
  preco_cartao numeric(8,2) not null,
  duracao_min int not null,
  primary key (agendamento_id, servico_id)
);

-- Pagamento registrado no recibo (um por atendimento)
create table pagamentos (
  agendamento_id uuid primary key references agendamentos on delete cascade,
  forma text not null check (forma in ('pix', 'dinheiro', 'credito', 'debito')),
  valor numeric(8,2) not null,
  atendida_por uuid not null references equipe(user_id),
  registrado_em timestamptz not null default now()
);

-- Gastos lançados pela dona (cera, plástico, pagamento da funcionária...)
create table gastos (
  id uuid primary key default gen_random_uuid(),
  descricao text not null,
  valor numeric(8,2) not null check (valor > 0),
  categoria text not null default 'produto' check (categoria in ('produto', 'funcionaria', 'outro')),
  data date not null default (now() at time zone 'America/Sao_Paulo')::date,
  lancado_por uuid not null default auth.uid() references equipe(user_id),
  criado_em timestamptz not null default now()
);

-- Bloqueios de agenda (feriado, folga)
create table bloqueios (
  id uuid primary key default gen_random_uuid(),
  inicio timestamptz not null,
  fim timestamptz not null,
  motivo text
);

-- ============ Segurança (RLS) ============
alter table equipe enable row level security;
alter table servicos enable row level security;
alter table clientes enable row level security;
alter table agendamentos enable row level security;
alter table agendamento_servicos enable row level security;
alter table pagamentos enable row level security;
alter table gastos enable row level security;
alter table bloqueios enable row level security;

create policy "equipe vê equipe" on equipe for select using (eh_equipe());

create policy "todos veem catálogo ativo" on servicos for select using (ativo or eh_equipe());
create policy "dona edita catálogo" on servicos for all using (eh_dona()) with check (eh_dona());

create policy "cliente vê a si mesma" on clientes for select using (user_id = auth.uid() or eh_equipe());
create policy "equipe edita clientes" on clientes for update using (eh_equipe()) with check (eh_equipe());

create policy "cliente vê os seus, equipe vê todos" on agendamentos for select
  using (eh_equipe() or cliente_id in (select id from clientes where user_id = auth.uid()));
create policy "equipe edita agendamentos" on agendamentos for all using (eh_equipe()) with check (eh_equipe());

create policy "itens seguem o agendamento" on agendamento_servicos for select
  using (eh_equipe() or agendamento_id in (
    select a.id from agendamentos a join clientes c on c.id = a.cliente_id where c.user_id = auth.uid()));
create policy "equipe edita itens" on agendamento_servicos for all using (eh_equipe()) with check (eh_equipe());

-- Funcionária registra pagamento, mas só a dona consulta valores.
create policy "equipe registra pagamento" on pagamentos for insert
  with check (eh_equipe() and atendida_por = auth.uid());
create policy "dona vê pagamentos" on pagamentos for select using (eh_dona());
create policy "dona corrige pagamentos" on pagamentos for update using (eh_dona()) with check (eh_dona());
create policy "dona apaga pagamentos" on pagamentos for delete using (eh_dona());

create policy "dona cuida dos gastos" on gastos for all using (eh_dona()) with check (eh_dona());

create policy "todos veem bloqueios" on bloqueios for select using (true);
create policy "equipe edita bloqueios" on bloqueios for all using (eh_equipe()) with check (eh_equipe());

-- Quem atendeu (sem valor), para a funcionária ver na agenda.
create or replace view atendimentos_registrados with (security_invoker = false) as
  select p.agendamento_id, e.nome as atendida_por, p.registrado_em
  from pagamentos p join equipe e on e.user_id = p.atendida_por
  where eh_equipe();

-- ============ Agendar (chamado pelo site da cliente) ============
-- Faz todas as checagens no servidor: bloqueio, uma reserva por vez e vaga.
create or replace function agendar(p_inicio timestamptz, p_servicos text[], p_nome text)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_cliente clientes;
  v_duracao int;
  v_fim timestamptz;
  v_pico int;
  v_id uuid;
  v_celular text;
begin
  if auth.uid() is null then raise exception 'precisa entrar com o celular'; end if;
  select phone into v_celular from auth.users where id = auth.uid();
  if v_celular is null then raise exception 'celular não confirmado'; end if;
  v_celular := '+' || ltrim(v_celular, '+');

  insert into clientes (user_id, nome, celular) values (auth.uid(), p_nome, v_celular)
  on conflict (celular) do update set user_id = excluded.user_id
  returning * into v_cliente;

  if v_cliente.bloqueada then
    raise exception 'agendamento online indisponível, fale com o estúdio';
  end if;

  if exists (select 1 from agendamentos where cliente_id = v_cliente.id
             and status in ('agendado', 'confirmado') and inicio > now()) then
    raise exception 'você já tem um horário marcado';
  end if;

  if p_inicio < now() or p_inicio > now() + interval '30 days' then
    raise exception 'data fora do período de agendamento';
  end if;

  select sum(duracao_min) into v_duracao from servicos where id = any(p_servicos) and ativo;
  if v_duracao is null then raise exception 'escolha pelo menos um serviço'; end if;

  -- dentro do horário de funcionamento (seg–sáb, 8h20–12h00 e 13h40–18h10)
  declare
    v_local timestamp := p_inicio at time zone 'America/Sao_Paulo';
    v_ini int := extract(hour from v_local)::int * 60 + extract(minute from v_local)::int;
    v_fim_min int := v_ini + v_duracao;
  begin
    if extract(dow from v_local) = 0
       or not ((v_ini >= 500 and v_fim_min <= 720) or (v_ini >= 820 and v_fim_min <= 1090)) then
      raise exception 'fora do horário de atendimento';
    end if;
  end;
  v_fim := p_inicio + make_interval(mins => v_duracao + 5);

  -- trava a agenda do dia para dois pedidos não ocuparem a mesma vaga
  perform pg_advisory_xact_lock(hashtext('agenda:' || (p_inicio at time zone 'America/Sao_Paulo')::date));

  select coalesce(max(n), 0) into v_pico from (
    select count(*) as n from agendamentos a,
      (select p_inicio as t union select inicio from agendamentos
        where inicio > p_inicio and inicio < v_fim and status in ('agendado','confirmado','remarcar')) pts
    where a.status in ('agendado','confirmado','remarcar') and a.inicio <= pts.t and a.fim > pts.t
    group by pts.t) s;
  if v_pico >= 2 then raise exception 'esse horário acabou de ser ocupado'; end if;

  if exists (select 1 from bloqueios where inicio < v_fim and fim > p_inicio) then
    raise exception 'horário indisponível';
  end if;

  insert into agendamentos (cliente_id, inicio, fim) values (v_cliente.id, p_inicio, v_fim)
  returning id into v_id;
  insert into agendamento_servicos (agendamento_id, servico_id, preco_pix, preco_cartao, duracao_min)
    select v_id, id, preco_pix, preco_cartao, duracao_min from servicos where id = any(p_servicos);
  return v_id;
end $$;

-- Ocupação pública (só horários, sem nomes) para o site montar os horários livres.
create or replace function ocupacao_do_dia(p_dia date)
returns table (inicio timestamptz, fim timestamptz)
language sql stable security definer set search_path = public as $$
  select inicio, fim from agendamentos
  where (inicio at time zone 'America/Sao_Paulo')::date = p_dia
    and status in ('agendado', 'confirmado', 'remarcar')
  union all
  select inicio, fim from bloqueios
  where (inicio at time zone 'America/Sao_Paulo')::date <= p_dia
    and (fim at time zone 'America/Sao_Paulo')::date >= p_dia
$$;

grant execute on function agendar(timestamptz, text[], text) to authenticated;
grant execute on function ocupacao_do_dia(date) to anon, authenticated;
