-- Cartão (débito ou crédito) custa sempre R$ 2 a mais que o Pix.
update servicos set preco_cartao = preco_pix + 2;
