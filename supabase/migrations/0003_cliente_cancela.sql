-- A cliente cancela o próprio horário pelo site até 12 horas antes.
create or replace function cancelar_meu_agendamento(p_id uuid)
returns void
language plpgsql security definer set search_path = public as $$
declare v agendamentos;
begin
  select a.* into v from agendamentos a join clientes c on c.id = a.cliente_id
  where a.id = p_id and c.user_id = auth.uid();
  if v.id is null then raise exception 'agendamento não encontrado'; end if;
  if v.status not in ('agendado', 'confirmado') then raise exception 'esse horário já não está ativo'; end if;
  if v.inicio < now() + interval '12 hours' then
    raise exception 'faltam menos de 12 horas: fale com o estúdio pelo WhatsApp';
  end if;
  update agendamentos set status = 'cancelado' where id = p_id;
end $$;

revoke execute on function cancelar_meu_agendamento(uuid) from public, anon;
grant execute on function cancelar_meu_agendamento(uuid) to authenticated;

-- Só a dona bloqueia ou desbloqueia cliente.
create or replace function so_dona_bloqueia() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.bloqueada is distinct from old.bloqueada and not eh_dona() then
    raise exception 'só a dona pode bloquear clientes';
  end if;
  return new;
end $$;

create trigger clientes_so_dona_bloqueia before update on clientes
  for each row execute function so_dona_bloqueia();

-- Equipe pode cadastrar cliente que ligou ou chamou no WhatsApp.
create policy "equipe cadastra clientes" on clientes for insert with check (eh_equipe());
