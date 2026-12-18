-- Tempos combinados com o estúdio (sem contar os 5 min de limpeza).
update servicos set duracao_min = case
  when id in ('virilha-completa','virilha-simples','gluteos','sobrancelha-limpeza','sobrancelha-design') then 15
  when id in ('meia-perna','meia-coxa','meio-braco','buco','queixo','narina') then 5
  else 10 end;
