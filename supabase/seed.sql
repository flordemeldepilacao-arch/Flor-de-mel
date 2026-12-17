insert into servicos (id, nome, preco_pix, preco_cartao, duracao_min, ordem) values
('perna-inteira','Perna inteira',48,50,30,1),('meia-perna','Meia perna',32,34,20,2),
('virilha-completa','Virilha completa',44,46,25,3),('virilha-simples','Virilha simples',34,36,15,4),
('coxa','Coxa',36,38,20,5),('meia-coxa','Meia coxa',26,26,15,6),('gluteos','Glúteos',24,24,10,7),
('lombar','Lombar',22,22,10,8),('barriga','Barriga',24,24,10,9),('umbigo','Umbigo',20,20,5,10),
('axila','Axila',25,25,10,11),('braco-inteiro','Braço inteiro',32,34,20,12),('meio-braco','Meio braço',28,30,15,13),
('buco','Buço',18,18,5,14),('queixo','Queixo',18,18,5,15),('narina','Narina',18,18,5,16),('rosto','Rosto',22,22,15,17),
('sobrancelha-limpeza','Sobrancelha limpeza',30,30,15,18),('sobrancelha-design','Sobrancelha design',40,40,25,19)
on conflict (id) do nothing;
