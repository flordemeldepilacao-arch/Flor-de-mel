insert into servicos (id, nome, preco_pix, preco_cartao, duracao_min, ordem) values
('perna-inteira','Perna inteira',48,50,10,1),('meia-perna','Meia perna',32,34,5,2),
('virilha-completa','Virilha completa',44,46,15,3),('virilha-simples','Virilha simples',34,36,15,4),
('coxa','Coxa',36,38,10,5),('meia-coxa','Meia coxa',26,28,5,6),('gluteos','Glúteos',24,26,15,7),
('lombar','Lombar',22,24,10,8),('barriga','Barriga',24,26,10,9),('umbigo','Umbigo',20,22,10,10),
('axila','Axila',25,27,10,11),('braco-inteiro','Braço inteiro',32,34,10,12),('meio-braco','Meio braço',28,30,5,13),
('buco','Buço',18,20,5,14),('queixo','Queixo',18,20,5,15),('narina','Narina',18,20,5,16),('rosto','Rosto',22,24,10,17),
('sobrancelha-limpeza','Sobrancelha limpeza',30,32,15,18),('sobrancelha-design','Sobrancelha design',40,42,15,19)
on conflict (id) do nothing;
