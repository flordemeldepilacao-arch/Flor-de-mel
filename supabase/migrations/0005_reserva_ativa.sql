-- Reserva ativa inclui 'remarcar' e o atendimento em andamento (fim > agora).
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
             and status in ('agendado', 'confirmado', 'remarcar') and fim > now()) then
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

revoke execute on function agendar(timestamptz, text[], text) from public, anon;
grant execute on function agendar(timestamptz, text[], text) to authenticated;
