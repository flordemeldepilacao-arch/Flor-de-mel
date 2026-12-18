# Flor de Mel · sistema de agendamento

Site para celular onde a cliente escolhe os serviços, vê os horários livres e agenda.
O estúdio (Maria como dona, Jéssica como funcionária) vê a agenda, registra pagamentos,
cuida das clientes e, no caso da dona, acompanha o caixa e os gastos.

## Como está montado

| Peça | Ferramenta |
|---|---|
| Site (cliente e estúdio) | React + Vite + TypeScript, hospedado na Cloudflare (Worker com assets, ver wrangler.jsonc) |
| Banco, login por código e regras | Supabase (`supabase/migrations`) |
| WhatsApp (confirmação, lembrete, código) | API oficial do WhatsApp (Meta), etapa seguinte |

## Regras da agenda

Definidas em `src/lib/horarios.ts` e conferidas de novo no banco, na função `agendar`:

- Segunda a sábado, 8h20–12h00 e 13h40–18h10. Domingo fechado.
- Duas clientes ao mesmo tempo (duas depiladoras). A cliente não escolhe com quem.
- A duração é a soma dos serviços escolhidos, mais 5 minutos de preparo.
- Horários oferecidos de 20 em 20 minutos, até 30 dias à frente.
- Cada celular só pode ter um horário marcado por vez.
- Cliente bloqueada pela dona não consegue agendar pelo site.
- Cancelar ou remarcar pelo site só até 12 horas antes.

## Quem vê o quê

- **Cliente:** catálogo, horários livres (sem nomes) e os próprios agendamentos.
- **Funcionária:** agenda e clientes; registra o pagamento no recibo, mas não consulta valores depois.
- **Dona:** tudo, incluindo caixa (dia, semana, mês, ano), gastos e bloqueio de clientes.

## Rodar no computador

```bash
npm install
cp .env.example .env   # preencha com os dados do Supabase
npm run dev
npm test
```

## Configurar o Supabase (uma vez)

1. Crie um projeto em supabase.com (região São Paulo).
2. Em SQL Editor, rode `supabase/migrations/0001_inicial.sql` e depois `supabase/seed.sql`.
3. Em Authentication › Providers, ative **Phone** (o código vai pelo WhatsApp quando a Meta estiver pronta).
4. Copie a URL e a chave `anon` do projeto para o `.env`.
5. Depois que a Maria e a Jéssica entrarem uma vez, cadastre as duas na tabela `equipe`
   com `papel` = `dona` e `funcionaria`.
