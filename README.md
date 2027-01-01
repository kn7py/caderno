# Caderno

Caderno pessoal para o telemóvel: despesas, receitas e hábitos. Custo zero, sem contas e sem servidor. Antes chamava-se Dia a Dia e o endereço era `/dia-a-dia/`; os dados guardados no telemóvel não mudaram, porque o domínio é o mesmo.

- **Site:** https://kn7py.github.io/caderno/
- **Dados:** ficam só no telemóvel, no armazenamento do browser (`localStorage`). Não saem do aparelho.
- **Cópia de segurança:** o botão "Copiar cópia de segurança" copia os dados para a área de transferência (para colar numa nota ou email). "Restaurar cópia" repõe os dados.
- **Guardar em ficheiro:** o botão "Guardar ficheiro .json" guarda a mesma cópia no telemóvel como `caderno-copia-AAAA-MM-DD.json` (na pasta "Transferências" do iPhone).
- **Restaurar de ficheiro:** o botão "Restaurar ficheiro .json" abre a app Ficheiros do iPhone e repõe os dados a partir de uma cópia guardada. O botão "Restaurar cópia" continua a aceitar texto colado.
- **Exportar:** cada separador tem um botão "⬇ CSV" (`despesas.csv` e `habitos.csv`), pronto para abrir no Excel ou Google Sheets (separador `;` e vírgula decimal).

## Separadores

### Despesas
- Mês navegável (‹ › e botão "Hoje").
- Totais do mês: **Gastou**, **Recebeu** e **Saldo**.
- Formulário: Data, Valor, Descrição e Categoria. Categorias: Alimentação, Subscrições, Lazer, Essenciais, Investimentos e Receita.
- Tabela dos lançamentos do mês. Tocar num lançamento abre-o para corrigir; o botão × apaga (pede confirmação).
- Tabela "Por categoria" com o total de cada categoria no mês.
- Pesquisa por descrição (sem ligar a acentos), filtro por categoria e escolha entre "Neste mês" ou "Em todos os meses".
- Gráfico simples dos gastos dos últimos 12 meses, com comparação entre o mês atual e o anterior. Tocar numa barra abre esse mês.

### Hábitos
- Lista editável (começa vazia). Adicionar pelo campo em baixo; tocar no nome muda o nome; o botão × apaga o hábito e o histórico.
- Grelha do mês: hábitos nas linhas, dias 1 a 31 nas colunas. Tocar num dia marca ou desmarca; dias futuros ficam desativados.
- "Seguidos": número de dias seguidos marcados até hoje.
- Em cada hábito: percentagem do mês e recorde de dias seguidos.

### Subscrições
- Lista de subscrições fixas: nome, valor, frequência e dia do mês ou data da primeira cobrança.
- Frequências: "Todos os meses" (num dia fixo do mês) e "A cada 15 dias" (de 15 em 15 dias a partir da data da primeira cobrança, inclusive).
- Ao adicionar, a subscrição entra logo nas Despesas (categoria Subscrições) e é acrescentada automaticamente nos meses seguintes.
- Um dia 31 fica no último dia dos meses mais curtos.
- Nas de 15 em 15 dias, alguns meses têm 2 ou 3 cobranças. O total por mês e por ano é uma média (cerca de 24 cobranças por ano).
- Cada subscrição ativa mostra a data da próxima cobrança. As pausadas não mostram.
- Editar, Pausar (não entra nos meses seguintes) e Apagar. Os totais mostram quantas estão ativas e o custo por mês e por ano.
- Os lançamentos criados por subscrições não se editam nem apagam nas Despesas; muda-se na aba Subscrições.

## Ficheiros

- `index.html`: página única.
- `estilo.css`: aspeto escuro, pensado para o telemóvel.
- `dados.js`: utilidades e dados guardados no telemóvel.
- `despesas.js`: separador das despesas e receitas.
- `habitos.js`: separador dos hábitos.
- `subscricoes.js`: separador das subscrições fixas e lançamentos automáticos.
- `inicio.js`: abas, cópia de segurança e arranque.
- `manifest.json` e `sw.js`: abrir como app no ecrã principal e funcionar sem rede.
- `icons.py`: gera os ícones PNG durante a publicação.
- `.github/workflows/paginas.yml`: publica no GitHub Pages a cada alteração na `main`.
