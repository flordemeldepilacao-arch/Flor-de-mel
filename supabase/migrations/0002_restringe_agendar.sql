-- Só quem entrou com o celular pode chamar agendar.
-- eh_equipe/eh_dona ficam executáveis porque as regras de acesso (RLS) dependem delas;
-- ocupacao_do_dia é pública de propósito (só horários, sem nomes).
revoke execute on function agendar(timestamptz, text[], text) from public, anon;
grant execute on function agendar(timestamptz, text[], text) to authenticated;
