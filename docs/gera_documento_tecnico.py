"""Gera o Documento Técnico de Especificação da A3 (GUSTEC) em PDF.

Formato exigido pelo edital: folha de rosto, Arial 12, entrelinhas 1,5, margens de 2,5 cm.
O script monta um HTML (docs/documento_tecnico.html) e usa o Google Chrome em modo
headless para imprimir o PDF, de modo que os diagramas entram como SVG vetorial.

Uso (a partir de A3_Estacionamento/):
    python3 docs/gera_documento_tecnico.py
Saída: entrega/A3_ModelagemSoftware_GustavoPereira_GUSTEC_Estacionamento.pdf

Os catálogos de requisitos são lidos de docs/requisitos.md (fonte única) e o DDL
de banco/schema.sql.
"""
import html
import re
import subprocess
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
# Nome exigido pelo edital: A3_ModelagemSoftware_Turma_NomeDoSistema.pdf.
# O trabalho é individual: a "turma" (equipe) é o próprio aluno, e o sistema é o GUSTEC Estacionamento.
TURMA = sys.argv[1] if len(sys.argv) > 1 else "GustavoPereira"
SAIDA_HTML = RAIZ / "docs" / "documento_tecnico.html"
ENTREGA = RAIZ / "entrega"
ENTREGA.mkdir(exist_ok=True)
SAIDA_PDF = ENTREGA / ("A3_ModelagemSoftware_" + (f"{TURMA}_" if TURMA else "") + "GUSTEC_Estacionamento.pdf")
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"


# ---------------------------------------------------------------- utilidades
def md_inline(texto):
    t = html.escape(texto.strip())
    t = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", t)
    t = re.sub(r"`(.+?)`", r"<code>\1</code>", t)
    return t


def tabelas_md(caminho):
    """Lê as tabelas de um .md e devolve {título da seção: [linhas]}."""
    secoes, atual = {}, None
    for linha in Path(caminho).read_text(encoding="utf-8").splitlines():
        if linha.startswith("## "):
            atual = linha[3:].strip()
            secoes[atual] = []
        elif linha.startswith("|") and atual:
            celulas = [c for c in linha.strip().strip("|").split("|")]
            if not all(set(c.strip()) <= set("-: ") for c in celulas):
                secoes[atual].append([md_inline(c) for c in celulas])
    return secoes


def tabela(linhas, larguras=None, classe=""):
    cols = ""
    if larguras:
        cols = "<colgroup>" + "".join(f'<col style="width:{w}%">' for w in larguras) + "</colgroup>"
    cab = "".join(f"<th>{c}</th>" for c in linhas[0])
    corpo = "".join("<tr>" + "".join(f"<td>{c}</td>" for c in l) + "</tr>" for l in linhas[1:])
    return f'<table class="{classe}">{cols}<thead><tr>{cab}</tr></thead><tbody>{corpo}</tbody></table>'


FIG = [0]


def figura(arquivo, legenda, largura="16cm", quebra=True):
    FIG[0] += 1
    classe = "figura pagina" if quebra else "figura"
    return (f'<figure class="{classe}"><img src="{arquivo}" style="width:{largura}">'
            f"<figcaption>Figura {FIG[0]} – {legenda}</figcaption></figure>")


def diagrama(nome):
    """Copia o SVG do diagrama para docs/figuras/ sem as margens em branco.

    Os SVGs originais têm canvas quadrado (exigência do qlmanage para gerar o PNG);
    aqui o viewBox é ajustado à área desenhada, para o diagrama ocupar a largura da página.
    """
    from PIL import Image, ImageChops

    origem = RAIZ / "diagramas" / f"{nome}.svg"
    svg = origem.read_text(encoding="utf-8")
    larg, alt = (int(v) for v in re.search(r'viewBox="0 0 (\d+) (\d+)"', svg).groups())
    destino = RAIZ / "docs" / "figuras"
    destino.mkdir(exist_ok=True)
    png = destino / f"{nome}.tmp.png"
    subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars",
                    f"--window-size={larg},{alt}", f"--screenshot={png}", origem.as_uri()],
                   check=True, capture_output=True)
    img = Image.open(png).convert("RGB")
    x0, y0, x1, y1 = ImageChops.difference(img, Image.new("RGB", img.size, "white")).getbbox()
    png.unlink()
    m = 12
    x0, y0, x1, y1 = max(0, x0 - m), max(0, y0 - m), min(larg, x1 + m), min(alt, y1 + m)
    w, h = x1 - x0, y1 - y0
    svg = re.sub(r'width="\d+" height="\d+" viewBox="[^"]+"',
                 f'width="{w}" height="{h}" viewBox="{x0} {y0} {w} {h}"', svg, count=1)
    (destino / f"{nome}.svg").write_text(svg, encoding="utf-8")
    return f"figuras/{nome}.svg", w / h


def figura_diagrama(nome, legenda, altura_max_cm=17.0):
    """Figura de diagrama na maior medida que cabe: 16 cm de largura ou a altura máxima dada."""
    arquivo, proporcao = diagrama(nome)
    largura = min(16.0, altura_max_cm * proporcao)
    return figura(arquivo, legenda, f"{largura:.2f}cm", False)


def codigo(texto):
    return f"<pre>{html.escape(texto.strip())}</pre>"


def p(*paragrafos):
    return "".join(f"<p>{t}</p>" for t in paragrafos)


def lista(itens):
    return "<ul>" + "".join(f"<li>{i}</li>" for i in itens) + "</ul>"


req = tabelas_md(RAIZ / "docs" / "requisitos.md")
RF = req["Requisitos Funcionais (RF)"]
RNF = req["Requisitos Não Funcionais (RNF)"]
RN = req["Regras de Negócio (RN)"]
UC = req["Casos de uso (para o diagrama)"]

schema = (RAIZ / "banco" / "schema.sql").read_text(encoding="utf-8")
DDL = schema.split("-- ============================================================================\n-- DML")[0]
DDL = DDL[DDL.index("PRAGMA foreign_keys"):]

S = []  # seções do corpo
add = S.append

# ------------------------------------------------------------ folha de rosto
add("""
<section class="rosto">
  <p class="inst">UNIVERSIDADE SÃO JUDAS TADEU (USJT)</p>
  <p>Unidade Curricular: Modelagem de Software (cód. 0004824)</p>
  <p>Professor: Claudio Boghi</p>
  <p>Período letivo: 2026/2</p>
  <div class="titulo">
    <p class="rotulo">AVALIAÇÃO INTEGRADA A3 – TRABALHO FINAL</p>
    <h1 class="nome">GUSTEC – Sistema de Gestão de Estacionamento</h1>
    <p class="sub">Documento Técnico de Especificação</p>
  </div>
  <div class="autor">
    <p><strong>Aluno:</strong> Gustavo Pereira</p>
    <p><strong>RA:</strong> 826212235</p>
    <p>Trabalho desenvolvido individualmente</p>
  </div>
  <p class="local">São Paulo<br>Novembro de 2026</p>
</section>
""")

# ------------------------------------------------------------------- sumário
SUMARIO = [
    "1. Introdução", "2. Justificativa do problema", "3. Escopo e atores",
    "4. Catálogo de requisitos", "5. Modelagem UML", "6. Engenharia de banco de dados",
    "7. Implementação e persistência", "8. Ferramentas e Tecnologias Empregadas",
    "9. Considerações finais", "Referências", "Apêndice A – Script DDL",
]
add('<section class="pagina"><h2 class="sem-numero">Sumário</h2><ol class="sumario">'
    + "".join(f"<li>{s}</li>" for s in SUMARIO) + "</ol></section>")

# ------------------------------------------------------------- 1. introdução
add('<h2 class="pagina">1. Introdução</h2>')
add(p(
    "Este documento apresenta a especificação técnica do <strong>GUSTEC – Sistema de Gestão de "
    "Estacionamento</strong>, trabalho final (A3) da unidade curricular Modelagem de Software. "
    "O GUSTEC é uma aplicação web que controla a entrada e a saída de veículos em um estacionamento "
    "de pequeno ou médio porte: registra a entrada a partir da placa, aloca uma vaga livre e "
    "compatível com o veículo, calcula automaticamente o valor devido na saída a partir da tabela "
    "de tarifas e mantém o histórico de estadias e pagamentos. O sistema atende dois tipos de "
    "cliente: o <strong>avulso</strong>, que entra apenas com a placa e paga pela tarifa, e o "
    "<strong>mensalista</strong>, que tem cadastro e não paga por estadia.",
    "O documento percorre o mesmo caminho seguido no desenvolvimento: análise do problema, "
    "levantamento de requisitos funcionais, não funcionais e regras de negócio, modelagem com "
    "diagramas UML, projeto do banco de dados relacional normalizado até a 3ª Forma Normal e, "
    "por fim, a implementação em JavaScript com SvelteKit e banco Cloudflare D1 (SQLite). "
    "Cada seção indica como os artefatos se relacionam entre si, de modo que um requisito possa "
    "ser acompanhado do catálogo até o caso de uso, a classe, a tabela e o arquivo de código "
    "que o realiza.",
    "Os entregáveis que acompanham este documento são o código-fonte da aplicação "
    "(pasta <code>app/</code>) e o script de banco de dados <code>banco/schema.sql</code>, com o "
    "DDL de criação das tabelas e o DML de carga inicial.",
))

# ---------------------------------------------------------- 2. justificativa
add("<h2>2. Justificativa do problema</h2>")
add(p(
    "Estacionamentos de pequeno e médio porte ainda controlam a entrada e a saída de veículos "
    "com tickets em papel ou planilhas. Esse controle manual gera quatro problemas recorrentes:",
))
add(lista([
    "<strong>Erro de cobrança:</strong> o tempo de permanência e o valor são calculados à mão, "
    "com regras de tolerância, hora adicional e teto de diária que variam por tipo de veículo.",
    "<strong>Falta de visibilidade da ocupação:</strong> não se sabe, sem percorrer o pátio, "
    "quantas vagas estão livres em cada setor nem quais estão em manutenção.",
    "<strong>Inconsistência de dados:</strong> o mesmo veículo pode aparecer em duas vagas, ou "
    "duas fichas podem apontar para a mesma vaga.",
    "<strong>Ausência de histórico confiável:</strong> não há como comprovar qual tarifa estava "
    "em vigor quando uma cobrança foi feita, nem localizar as estadias de um cliente.",
]))
add(p(
    "O GUSTEC trata cada um desses pontos com uma regra explícita: o cálculo é automático e testado "
    "(RN04 e RN05), a ocupação é consultada em um painel (RF07), a unicidade de estadia aberta "
    "por veículo e por vaga é garantida pelo próprio banco de dados (RN01 e RN02) e a tarifa é "
    "versionada, de forma que cada estadia guarda a referência à tarifa vigente na entrada.",
    "O domínio foi escolhido por ser simples de explicar e, ao mesmo tempo, suficiente para "
    "exercitar todos os itens do edital: seis entidades relacionadas, uma regra de negócio "
    "central com algoritmo não trivial e um caso de uso crítico bem definido (Registrar Saída e "
    "Cobrar), que envolve consulta, cálculo e gravação atômica em duas tabelas.",
))

# ------------------------------------------------------------------ 3. escopo
add("<h2>3. Escopo e atores</h2>")
add(p("O sistema possui três atores humanos e um ator secundário:"))
add(tabela([
    ["Ator", "Papel no sistema"],
    ["Operador", "Manobrista. Usa uma tela simplificada, pensada para o celular, com três ações: registrar "
                 "entrada, registrar saída (com desconto de até 20%) e abrir ocorrência."],
    ["Supervisor", "Especialização do Operador: faz tudo o que o Operador faz e, além disso, consulta o painel de "
                   "ocupação, cadastra clientes mensalistas e seus veículos e trata as ocorrências."],
    ["Gerente", "Especialização do Supervisor: além do que o Supervisor faz, mantém vagas e tarifas, consulta o "
                "histórico e cancela estadias."],
    ["Relógio do sistema", "Ator secundário que fornece a data e a hora da entrada e da saída."],
], [22, 78]))
add(p(
    "<strong>Avulso e mensalista.</strong> O cadastro de clientes e de veículos existe apenas "
    "para o mensalista. Na entrada, o operador digita a placa: se ela pertence a um veículo "
    "cadastrado, o sistema reconhece o mensalista; qualquer outra placa entra como avulso, "
    "bastando informar se é carro ou moto. O veículo avulso fica registrado só com placa e tipo, "
    "sem cliente, o que permite reconhecê-lo em uma próxima visita e manter o histórico. Na "
    "saída, o avulso paga pela tarifa e o mensalista não é cobrado (RN09)."
))
add(p(
    "<strong>Tela do operador.</strong> O manobrista trabalha de pé, no pátio, e não deve ser "
    "confundido com menus e cadastros. Por isso o perfil Operador enxerga apenas três botões "
    "grandes (Entrada, Saída e Ocorrência). Na entrada ele digita a placa e o sistema indica a "
    "vaga; o número do prisma e a marca e modelo podem ser informados, mas nunca são exigidos "
    "(RN12 e RF13); na saída o sistema mostra o valor e ele toca na forma de pagamento, podendo conceder "
    "desconto dentro do seu limite (RN10); a ocorrência registra um fato do pátio (avaria, objeto "
    "esquecido, problema na vaga) para o supervisor tratar (RN11)."
))
add(p(
    "<strong>Prisma e marca e modelo.</strong> O prisma é o número colocado no veículo para "
    "localizá-lo no pátio. Ele pertence à estadia, e não ao veículo, porque muda a cada visita; "
    "enquanto a estadia está aberta, o mesmo número não pode estar em outro veículo (RN12), e a "
    "saída pode ser localizada pela placa ou pelo prisma. Para a marca e o modelo, o sistema "
    "sugere opções de carro e de moto enquanto o usuário digita (RF13). O catálogo foi importado "
    "uma única vez da Tabela FIPE, por uma API pública, e fica gravado na aplicação: assim a "
    "entrada de veículos não depende de um serviço externo. Os dois campos são opcionais, para "
    "não atrasar o manobrista."
))
add(p(
    "<strong>Fora do escopo:</strong> autenticação de usuários com senha, integração com meios "
    "de pagamento, cancelas e leitura automática de placas, reserva antecipada de vagas e o "
    "controle financeiro da mensalidade (valor, vencimento e inadimplência). Na implementação, o perfil (Operador, Supervisor ou Gerente) é escolhido em um seletor no "
    "topo da tela, apenas para demonstrar a separação dos casos de uso por ator; isso não é um "
    "mecanismo de segurança e está declarado como limitação na seção 9.",
))

# -------------------------------------------------------------- 4. requisitos
add('<h2 class="pagina">4. Catálogo de requisitos</h2>')
add(p(
    "Os requisitos estão numerados sequencialmente e a coluna de rastreabilidade liga cada "
    "requisito funcional aos casos de uso (UC) e às regras de negócio (RN) correspondentes."
))
add("<h3>4.1 Requisitos funcionais (RF)</h3>")
add(tabela(RF, [9, 63, 28]))
add("<h3>4.2 Requisitos não funcionais (RNF)</h3>")
add(tabela(RNF, [10, 20, 70]))
add("<h3>4.3 Regras de negócio (RN)</h3>")
add(tabela(RN, [9, 55, 36]))
add("<h3>4.4 Matriz de rastreabilidade</h3>")
add(p(
    "A tabela a seguir resume o caminho de cada requisito funcional até o código. Os arquivos "
    "ficam em <code>app/src/</code>."
))
add(tabela([
    ["RF", "Caso de uso", "Regras", "Tabelas", "Implementação"],
    ["RF01", "UC01 Manter Cliente", "RN06, RN07", "cliente", "<code>routes/clientes</code>"],
    ["RF02", "UC02 Manter Veículo", "RN06, RN07", "veiculo", "<code>routes/veiculos</code>, <code>validacao.js</code>"],
    ["RF03", "UC03 Manter Vaga", "RN02", "vaga", "<code>routes/vagas</code>"],
    ["RF04", "UC04 Manter Tarifa", "RN04, RN05", "tarifa", "<code>routes/tarifas</code>"],
    ["RF05", "UC05 Registrar Entrada", "RN01, RN02, RN03, RN09, RN12", "estadia, vaga, veiculo", "<code>routes/estadias/entrada</code>, <code>routes/operador/entrada</code>, <code>ServicoEstadia.registrarEntrada</code>"],
    ["RF06", "UC06 Registrar Saída e Cobrar", "RN04, RN05, RN08, RN09, RN10", "estadia, vaga, tarifa", "<code>routes/estadias/[id]/saida</code>, <code>routes/operador/saida</code>, <code>ServicoEstadia.registrarSaida</code>, <code>CalculadoraTarifa</code>"],
    ["RF07", "UC07 Consultar Ocupação", "–", "vaga, estadia", "<code>routes/+page</code>, <code>ServicoEstadia.painelOcupacao</code>"],
    ["RF08", "UC08 Consultar Histórico", "–", "estadia e junções", "<code>routes/estadias</code>"],
    ["RF09", "UC09 Cancelar Estadia", "RN08", "estadia, vaga", "<code>routes/estadias/[id]/cancelar</code>, <code>ServicoEstadia.cancelar</code>"],
    ["RF10", "UC10 Abrir Ocorrência", "RN06, RN11", "ocorrencia, estadia", "<code>routes/operador/ocorrencia</code>, <code>ServicoOcorrencia.abrir</code>"],
    ["RF11", "UC11 Tratar Ocorrência", "RN11", "ocorrencia", "<code>routes/ocorrencias</code>, <code>ServicoOcorrencia.resolver</code>"],
    ["RF12", "UC05, UC06 e UC10", "–", "–", "<code>routes/operador</code>, <code>hooks.server.js</code> (rotas por perfil)"],
    ["RF13", "UC05 e UC02", "–", "veiculo", "<code>catalogo.js</code>, <code>routes/operador/modelos</code>, <code>CampoModelo.svelte</code>"],
], [8, 22, 16, 16, 38]))

# --------------------------------------------------------------------- 5. UML
add('<h2 class="pagina">5. Modelagem UML</h2>')
add(p(
    "Os diagramas foram produzidos no formato do diagrams.net (draw.io). Os arquivos editáveis "
    "<code>.drawio</code> e as versões em SVG e PNG estão na pasta <code>diagramas/</code>."
))
add("<h3>5.1 Diagrama de casos de uso</h3>")
add(p(
    "O diagrama delimita a fronteira do GUSTEC e mostra os onze casos de uso principais, mais os "
    "casos de uso de apoio ligados por inclusão e extensão. A generalização em cadeia (Gerente, "
    "Supervisor, Operador) evita repetir associações: o Supervisor herda os casos de uso do "
    "Operador, e o Gerente herda os do Supervisor."
))
add(tabela(UC, [9, 30, 20, 41]))
add(lista([
    "<strong>«include»</strong> representa comportamento obrigatório: toda manutenção de veículo "
    "valida a placa; toda entrada seleciona uma vaga compatível; toda saída calcula o valor.",
    "<strong>«extend»</strong> representa comportamento condicional: o registro do veículo avulso "
    "só ocorre quando a placa informada na entrada não tem cadastro; a isenção por tolerância só "
    "ocorre quando a permanência fica dentro do limite da tarifa; o desconto só ocorre quando "
    "quem registra a saída decide concedê-lo, dentro do limite do seu perfil (RN10).",
]))
add('<div class="pagina"></div>')
add(figura_diagrama("GUSTEC_Casos_de_Uso", "Diagrama de casos de uso do GUSTEC.", 22.5))

add('<h3 class="pagina">5.2 Diagrama de classes</h3>')
add(p(
    "O diagrama de classes separa três grupos. As <strong>classes de domínio</strong> (Cliente, "
    "Veiculo, Vaga, Tarifa, Estadia e Ocorrencia) têm atributos privados com tipo e métodos com assinatura "
    "de retorno; as associações trazem multiplicidade nos dois extremos (por exemplo, um Cliente "
    "possui 0..* Veículos e cada Veículo pertence a no máximo 1 Cliente: sem cliente, o veículo é "
    "avulso). As <strong>classes de "
    "serviço</strong> concentram as regras: <code>ServicoEstadia</code> orquestra entrada, saída, "
    "cancelamento e painel, <code>CalculadoraTarifa</code> isola o algoritmo de cobrança e "
    "<code>ServicoOcorrencia</code> abre e resolve ocorrências. A "
    "<strong>persistência</strong> é abstraída pela interface <code>IRepositorio&lt;T&gt;</code>, "
    "realizada por <code>RepositorioD1&lt;T&gt;</code>; o serviço depende da interface, e não do "
    "banco, o que permite testar as regras sem o Cloudflare. Oito enumerações definem os "
    "domínios de valores usados nos atributos."
))
add(figura_diagrama("GUSTEC_Classes", "Diagrama de classes do GUSTEC.", 15.5))

add('<h3 class="pagina">5.3 Diagramas de sequência</h3>')
add(p(
    "Foram modelados dois cenários. O primeiro é o fluxo principal do caso de uso mais crítico, "
    "<strong>Registrar Saída e Cobrar (UC06)</strong>: a tela aciona o serviço, que busca a "
    "estadia aberta, obtém a tarifa gravada na entrada, delega o cálculo à "
    "<code>CalculadoraTarifa</code> (com as chamadas internas que aplicam a RN04 e a RN05) e, por "
    "fim, grava o fechamento da estadia e a liberação da vaga em uma única transação. O fragmento "
    "<em>alt</em> trata a ausência de estadia aberta (RN08). O diagrama mostra o caso do cliente "
    "avulso; quando o veículo é de mensalista, o serviço não aciona a calculadora e o valor é "
    "zero (RN09)."
))
add(figura_diagrama("GUSTEC_Sequencia_Registrar_Saida", "Diagrama de sequência – Registrar Saída e Cobrar (UC06).", 17.5))
add('<div class="pagina"></div>')
add(p(
    "O segundo cenário é <strong>Registrar Entrada (UC05)</strong>. O serviço localiza o veículo "
    "pela placa (se ela não tem cadastro e o tipo ainda não foi informado, a tela pede o tipo para "
    "registrar o veículo como avulso), verifica se já há "
    "estadia aberta (RN01), confere se a vaga está livre (RN02) e se é compatível com o veículo "
    "(RN03), busca a tarifa ativa do tipo e só então abre a estadia e ocupa a vaga."
))
add(figura_diagrama("GUSTEC_Sequencia_Registrar_Entrada", "Diagrama de sequência – Registrar Entrada (UC05).", 20))

add('<h3 class="pagina">5.4 Diagrama de atividades</h3>')
add(p(
    "O diagrama de atividades detalha o algoritmo da regra de negócio central, a cobrança na "
    "saída. Possui nó inicial e dois nós finais, dois desvios condicionais (estadia encontrada? "
    "e veículo de mensalista ou permanência dentro da tolerância?), um nó de união dos caminhos isento e cobrado e uma "
    "barra de divisão e junção: fechar a estadia e liberar a vaga são ações independentes que "
    "ocorrem em paralelo e precisam terminar juntas, o que na implementação corresponde às duas "
    "instruções do mesmo lote atômico do banco."
))
add(figura_diagrama("GUSTEC_Atividades_Registrar_Saida", "Diagrama de atividades – Registrar Saída e Cobrar.", 17.5))

add('<h3 class="pagina">5.5 Diagrama complementar: implantação</h3>')
add(p(
    "Como diagrama complementar foi escolhido o de <strong>implantação</strong>, por mostrar onde "
    "cada parte do sistema executa. O navegador do operador acessa, por HTTPS, a aplicação "
    "SvelteKit publicada como Worker na borda da Cloudflare; o Worker conversa com o banco D1 por "
    "meio de um <em>binding</em> (<code>platform.env.DB</code>), sem expor credenciais nem abrir "
    "conexão de rede própria. O mesmo artefato roda localmente com <code>wrangler dev</code>, que "
    "simula o ambiente de execução e o D1 em um arquivo SQLite."
))
add(figura_diagrama("GUSTEC_Implantacao", "Diagrama de implantação do GUSTEC.", 17))

# ------------------------------------------------------------------- 6. dados
add('<h2 class="pagina">6. Engenharia de banco de dados</h2>')
add("<h3>6.1 Justificativa do SGBD</h3>")
add(p(
    "Foi adotada a <strong>abordagem relacional</strong>. O domínio tem relacionamentos bem "
    "definidos (uma estadia liga um veículo, uma vaga e uma tarifa) e exige integridade "
    "transacional na entrada e na saída, características que o modelo relacional atende com "
    "chaves estrangeiras, restrições e transações.",
    "O SGBD é o <strong>Cloudflare D1</strong>, um banco relacional gerenciado baseado em "
    "<strong>SQLite</strong>. Ele aceita DDL em SQL padrão, com chaves primárias e estrangeiras, "
    "<code>CHECK</code>, índices únicos parciais e transações. A escolha se justifica por três "
    "razões: integra-se nativamente à aplicação publicada no Cloudflare Workers; não exige "
    "instalar nem administrar um servidor de banco; e o mesmo script <code>schema.sql</code> "
    "executa no D1 remoto, no D1 local do <code>wrangler</code> e no <code>sqlite3</code>, o que "
    "garante a demonstração em laboratório mesmo sem internet.",
    "<strong>Limitação conhecida:</strong> a API do D1 não oferece <code>BEGIN</code> e "
    "<code>COMMIT</code> explícitos. A atomicidade das operações de entrada, saída e cancelamento "
    "é obtida com <code>db.batch([...])</code>, que executa as instruções do lote em uma única "
    "transação: se uma falha, nenhuma é gravada.",
))
add('<h3 class="pagina">6.2 Modelo conceitual (DER)</h3>')
add(p(
    "O modelo conceitual segue a notação de Chen, com cardinalidades (mín, máx) na convenção do "
    "brModelo. São seis entidades e cinco relacionamentos:"
))
add(tabela([
    ["Entidade A", "Card.", "Relacionamento", "Card.", "Entidade B", "Leitura"],
    ["CLIENTE", "(0,n)", "possui", "(0,1)", "VEÍCULO", "Um cliente (mensalista) possui zero ou muitos veículos; um veículo pertence a no máximo um cliente. Veículo sem cliente é avulso."],
    ["VEÍCULO", "(0,n)", "realiza", "(1,1)", "ESTADIA", "Um veículo realiza zero ou muitas estadias; uma estadia é de exatamente um veículo."],
    ["VAGA", "(0,n)", "ocupa", "(1,1)", "ESTADIA", "Uma vaga é ocupada por zero ou muitas estadias ao longo do tempo; uma estadia ocupa exatamente uma vaga."],
    ["TARIFA", "(0,n)", "aplica", "(1,1)", "ESTADIA", "Uma tarifa aplica-se a zero ou muitas estadias; uma estadia usa a tarifa vigente no momento da entrada."],
    ["ESTADIA", "(0,n)", "gera", "(0,1)", "OCORRÊNCIA", "Uma estadia gera zero ou muitas ocorrências; uma ocorrência refere-se a no máximo uma estadia (a do pátio, sem veículo, não tem estadia)."],
], [12, 8, 20, 8, 12, 40]))
add(figura_diagrama("GUSTEC_DER_Conceitual", "Diagrama Entidade-Relacionamento (modelo conceitual).", 12.5))
add('<h3 class="pagina">6.3 Modelo lógico</h3>')
add(p(
    "No modelo lógico cada entidade vira uma tabela com chave primária substituta "
    "(<code>id</code>), e cada relacionamento 1:N vira uma chave estrangeira no lado N. Todas as "
    "chaves estrangeiras usam <code>ON DELETE RESTRICT</code>. As chaves estrangeiras opcionais "
    "são <code>veiculo.cliente_id</code> (nula indica veículo avulso) e "
    "<code>ocorrencia.estadia_id</code> (nula indica ocorrência não ligada a uma estadia)."
))
add(tabela([
    ["Tabela", "Colunas (PK em negrito, FK em itálico)"],
    ["cliente", "<strong>id</strong>, nome, cpf (único), telefone, criado_em"],
    ["veiculo", "<strong>id</strong>, <em>cliente_id</em> → cliente (opcional), placa (única), modelo (marca e modelo; opcional no avulso), cor, tipo {carro, moto}, pcd {0, 1}, criado_em"],
    ["vaga", "<strong>id</strong>, setor, numero, tipo {carro, moto, pcd}, status {livre, ocupada, manutencao}; único (setor, numero)"],
    ["tarifa", "<strong>id</strong>, tipo_veiculo {carro, moto}, valor_primeira_hora, valor_hora_adicional, valor_diaria, tolerancia_min, vigente_desde, ativa {0, 1}; único (tipo_veiculo, vigente_desde)"],
    ["estadia", "<strong>id</strong>, <em>veiculo_id</em> → veiculo, <em>vaga_id</em> → vaga, <em>tarifa_id</em> → tarifa, entrada, prisma (opcional), saida, valor_cobrado, desconto_percentual, forma_pagamento, status {aberta, fechada, cancelada}, motivo_cancelamento"],
    ["ocorrencia", "<strong>id</strong>, <em>estadia_id</em> → estadia (opcional), placa (opcional), tipo {avaria, objeto, vaga, outro}, descricao, status {aberta, resolvida}, aberta_em, resolvida_em, resolucao"],
], [14, 86]))
add(figura_diagrama("GUSTEC_Modelo_Logico", "Modelo lógico relacional (notação pé de galinha).", 13))

add('<h3 class="pagina">6.4 Comprovação de normalização até a 3FN</h3>')
add(p(
    "<strong>1ª Forma Normal.</strong> Todas as colunas são atômicas e não há grupos repetitivos: "
    "os veículos de um cliente não ficam em colunas <code>veiculo1</code>, <code>veiculo2</code>, "
    "mas em linhas da tabela <code>veiculo</code>; as estadias de um veículo ficam em linhas de "
    "<code>estadia</code>. Toda tabela tem chave primária.",
    "<strong>2ª Forma Normal.</strong> Todas as chaves primárias são simples (<code>id</code>), "
    "portanto não pode existir dependência parcial de chave composta. Os únicos identificadores "
    "compostos são restrições <code>UNIQUE</code> (<code>vaga(setor, numero)</code> e "
    "<code>tarifa(tipo_veiculo, vigente_desde)</code>), e nenhum atributo depende de apenas uma "
    "parte deles.",
    "<strong>3ª Forma Normal.</strong> Não há dependência transitiva entre atributos não chave. "
    "A tabela a seguir lista os pontos em que ela poderia surgir e a solução adotada.",
))
add(tabela([
    ["Risco de dependência transitiva", "Solução adotada"],
    ["Guardar <code>nome_cliente</code> em <code>veiculo</code> (dependeria de <code>cliente_id</code>, não de <code>veiculo.id</code>).",
     "<code>veiculo</code> guarda apenas <code>cliente_id</code>; o nome é obtido por junção."],
    ["Guardar <code>placa</code> ou o tipo do veículo em <code>estadia</code>.", "<code>estadia</code> guarda apenas <code>veiculo_id</code>."],
    ["Guardar <code>setor</code> e <code>numero</code> da vaga em <code>estadia</code>.", "<code>estadia</code> guarda apenas <code>vaga_id</code>."],
    ["Copiar os valores da tarifa para <code>estadia</code>, a fim de “congelar” o preço usado.",
     "<code>estadia</code> guarda <code>tarifa_id</code>, e a tabela <code>tarifa</code> é versionada por "
     "<code>vigente_desde</code> e <code>ativa</code>. A tarifa antiga permanece íntegra e o valor histórico é "
     "reproduzível sem copiar colunas."],
    ["<code>valor_cobrado</code> em <code>estadia</code> é derivável de entrada, saída e tarifa.",
     "Mantido deliberadamente como <strong>atributo derivado persistido</strong>: o valor efetivamente pago é um "
     "fato do negócio e precisa constar no histórico sem recálculo. É uma exceção documentada, prática comum "
     "em sistemas financeiros. O <code>desconto_percentual</code> guardado ao lado permite reconstituir o valor calculado."],
    ["<code>placa</code> em <code>ocorrencia</code>, quando há <code>estadia_id</code>, poderia ser obtida pela estadia.",
     "A coluna registra a placa <strong>informada pelo operador</strong>, que é um fato da ocorrência e existe "
     "mesmo quando o veículo não está no pátio (sem estadia). Não é cópia de <code>veiculo.placa</code>: é o "
     "identificador do relato."],
], [45, 55]))

add("<h3>6.5 Regras de negócio garantidas pelo esquema</h3>")
add(p(
    "Sempre que possível, a regra de negócio foi colocada no próprio banco, de modo que continue "
    "valendo mesmo que a aplicação falhe ou que duas operações ocorram ao mesmo tempo."
))
add(tabela([
    ["RN", "Mecanismo no <code>schema.sql</code>"],
    ["RN01", "Índice único parcial <code>idx_estadia_veiculo_aberta</code> em <code>estadia(veiculo_id) WHERE status = 'aberta'</code>"],
    ["RN02", "Índice único parcial <code>idx_estadia_vaga_aberta</code> e <code>CHECK</code> do domínio de <code>vaga.status</code>"],
    ["RN03", "<code>CHECK</code> dos domínios de <code>vaga.tipo</code> e <code>veiculo.tipo</code>; a compatibilidade é validada na aplicação"],
    ["RN04, RN05", "Colunas da tarifa com <code>CHECK &gt;= 0</code>; o cálculo fica na aplicação (<code>tarifa.js</code>)"],
    ["RN06", "<code>UNIQUE</code> e <code>CHECK(length)</code> em <code>cpf</code> e <code>placa</code>; formato e dígitos verificadores validados na aplicação"],
    ["RN07", "<code>FOREIGN KEY ... ON DELETE RESTRICT</code> em todas as chaves estrangeiras"],
    ["RN08", "<code>CHECK</code> que amarra <code>status</code> aos campos <code>saida</code>, <code>valor_cobrado</code> e <code>motivo_cancelamento</code>"],
    ["RN09", "<code>veiculo.cliente_id</code> opcional: preenchido indica mensalista, nulo indica avulso; a isenção é aplicada na aplicação (<code>estadia.js</code>)"],
    ["RN10", "<code>CHECK (desconto_percentual BETWEEN 0 AND 100)</code>; o limite por perfil é validado na aplicação (<code>regras.js</code> e <code>estadia.js</code>)"],
    ["RN11", "<code>CHECK</code> que amarra <code>ocorrencia.status</code> aos campos <code>resolvida_em</code> e <code>resolucao</code>"],
    ["RN12", "<code>CHECK (prisma BETWEEN 1 AND 9999)</code> e índice único parcial <code>idx_estadia_prisma_aberta</code> em <code>estadia(prisma) WHERE status = 'aberta' AND prisma IS NOT NULL</code>"],
    ["Tarifa única", "Índice único parcial <code>idx_tarifa_ativa</code>: no máximo uma tarifa ativa por tipo de veículo"],
], [16, 84]))
add("<h3>6.6 Script físico e carga inicial</h3>")
add(p(
    "O script <code>banco/schema.sql</code> contém o DDL (reproduzido no Apêndice A) e o DML de "
    "carga inicial, com pelo menos três registros por entidade:"
))
add(tabela([
    ["Tabela", "Registros", "Observação"],
    ["cliente", "4", "Um deles sem telefone"],
    ["veiculo", "8", "Cinco de mensalistas (carros, motos e um PCD) e três avulsos"],
    ["vaga", "8", "Setores A, B e C; vagas livres, ocupadas e uma em manutenção"],
    ["tarifa", "3", "Uma antiga inativa (histórico) e duas vigentes (carro e moto)"],
    ["estadia", "8", "Cinco fechadas (quatro de avulsos, uma delas com 10% de desconto, e uma de mensalista, sem cobrança), uma cancelada e duas abertas (uma delas com prisma)"],
    ["ocorrencia", "3", "Duas resolvidas (uma ligada a uma estadia e uma do pátio) e uma aberta, ligada a uma estadia aberta"],
], [16, 14, 70]))
add(p(
    "As estadias fechadas de avulsos são também casos de teste do cálculo: 2h10 de carro "
    "resulta em R$ 24,00; 10 minutos ficam dentro da tolerância e resultam em R$ 0,00; 26 horas "
    "de carro resultam em R$ 63,00 (uma diária de R$ 45,00 mais duas horas); e 1h30 de carro "
    "resulta em R$ 18,00, que com 10% de desconto ficam em R$ 16,20 (RN10)."
))

# ----------------------------------------------------------- 7. implementação
add('<h2 class="pagina">7. Implementação e persistência</h2>')
add("<h3>7.1 Arquitetura</h3>")
add(p(
    "A aplicação foi escrita em <strong>JavaScript</strong> com o framework "
    "<strong>SvelteKit</strong> e o adaptador para Cloudflare. As páginas são renderizadas no "
    "servidor, e as operações de gravação usam <em>form actions</em> (formulários HTML "
    "processados no servidor), o que dispensa uma API separada e mantém toda a validação no "
    "servidor (RNF03). O código está organizado em três camadas (RNF04):"
))
add(tabela([
    ["Camada", "Local", "Responsabilidade"],
    ["Interface", "<code>src/routes/</code>", "Páginas Svelte e <em>form actions</em>. Leem o formulário, chamam a camada de regras e exibem o resultado."],
    ["Regras de negócio", "<code>src/lib/server/estadia.js</code>, <code>ocorrencia.js</code>, <code>tarifa.js</code>, <code>validacao.js</code>, <code>catalogo.js</code>; <code>src/lib/regras.js</code>", "<code>ServicoEstadia</code>, <code>ServicoOcorrencia</code>, <code>CalculadoraTarifa</code>, validações de placa, CPF e prisma, sugestão de marca e modelo e as regras de compatibilidade de vaga, de mensalista e de limite de desconto."],
    ["Acesso a dados", "<code>src/lib/server/db.js</code>", "<code>RepositorioD1</code> e os repositórios por entidade. Todo SQL é parametrizado com <code>prepare().bind()</code>."],
], [18, 34, 48]))
add("<h3>7.2 Do diagrama de classes ao código</h3>")
add(p(
    "Os nomes de classes e métodos do diagrama foram mantidos no código para preservar a "
    "rastreabilidade. As classes de domínio são representadas pelos registros devolvidos pelo "
    "repositório (objetos simples com os mesmos atributos das tabelas), e seus métodos de "
    "validação foram implementados como funções do módulo correspondente."
))
add(tabela([
    ["Elemento do modelo", "Onde está no código"],
    ["<code>IRepositorio&lt;T&gt;</code> / <code>RepositorioD1&lt;T&gt;</code>: listar, buscar, salvar, excluir", "Classe <code>RepositorioD1</code> em <code>db.js</code>, com uma subclasse por entidade"],
    ["<code>ServicoEstadia</code>: registrarEntrada, registrarSaida, cancelar, painelOcupacao", "Classe <code>ServicoEstadia</code> em <code>estadia.js</code>"],
    ["<code>CalculadoraTarifa</code>: calcular, horasCobraveis, aplicarTetoDiaria", "Classe <code>CalculadoraTarifa</code> em <code>tarifa.js</code>"],
    ["<code>ServicoOcorrencia</code>: abrir, resolver", "Classe <code>ServicoOcorrencia</code> em <code>ocorrencia.js</code>"],
    ["<code>Veiculo.validarPlaca</code>, <code>Cliente.validarCpf</code>", "Funções <code>validarPlaca</code> e <code>validarCpf</code> em <code>validacao.js</code>"],
    ["<code>Veiculo.compativelCom(vaga)</code>, <code>Veiculo.ehMensalista</code>", "Funções <code>compativelCom</code> e <code>ehMensalista</code> em <code>regras.js</code>, usadas pelo serviço e pela tela de entrada"],
    ["<code>Veiculo.possuiEstadiaAberta</code>", "<code>RepositorioVeiculos.possuiEstadiaAberta</code> em <code>db.js</code>"],
    ["Mensagens 17 e 22 das sequências (gravação atômica)", "<code>RepositorioEstadias.fecharEstadiaELiberarVaga</code> e <code>abrir</code>, com <code>db.batch</code>"],
    ["Enumerações (TipoVeiculo, StatusVaga etc.)", "Restrições <code>CHECK</code> no banco e rótulos em <code>src/lib/formato.js</code>"],
], [50, 50]))
add("<h3>7.3 Regra central: cálculo da tarifa</h3>")
add(p("O trecho a seguir é o núcleo de <code>CalculadoraTarifa</code>, que realiza a RN04 e a RN05:"))
add(codigo("""
calcular(entrada, saida, tarifa) {
  const minutos = this.minutosDePermanencia(entrada, saida);
  const horas = this.horasCobraveis(minutos, tarifa.tolerancia_min);
  if (horas === 0) return 0; // RN04: isenção por tolerância

  // RN05: cada período completo de 24 h vale uma diária
  const dias = Math.floor(horas / HORAS_POR_DIA);
  const horasRestantes = horas % HORAS_POR_DIA;

  let valor = dias * tarifa.valor_diaria;
  if (horasRestantes > 0) {
    const parcial = tarifa.valor_primeira_hora
                  + (horasRestantes - 1) * tarifa.valor_hora_adicional;
    valor += this.aplicarTetoDiaria(parcial, tarifa);
  }
  return Math.round(valor * 100) / 100;
}
"""))
add(p(
    "A calculadora vale para o cliente avulso. A decisão de não cobrar o mensalista (RN09) fica "
    "em <code>ServicoEstadia</code>, que só aciona o cálculo quando o veículo não tem cliente:"
))
add(codigo("""
const mensalista = ehMensalista(estadia);   // veículo vinculado a um cliente
const valor = mensalista ? 0 : this.calculadora.calcular(entrada, saida, tarifa);
"""))
add("<h3>7.4 Persistência atômica</h3>")
add(p(
    "Entrada, saída e cancelamento alteram duas tabelas (estadia e vaga). Para atender ao RNF06, "
    "as duas instruções são enviadas no mesmo lote, que o D1 executa como uma transação. O "
    "exemplo abaixo é a gravação da saída; a cláusula <code>WHERE status = 'aberta'</code> "
    "garante a RN08 mesmo se duas pessoas confirmarem a mesma saída ao mesmo tempo."
))
add(codigo("""
const [fechamento] = await this.db.batch([
  this.db.prepare(
    `UPDATE estadia
        SET saida = ?, valor_cobrado = ?, desconto_percentual = ?,
            forma_pagamento = ?, status = 'fechada'
      WHERE id = ? AND status = 'aberta'`
  ).bind(saidaSql, valor, descontoPercentual, formaPagamento, id),
  this.db.prepare(LIBERAR_VAGA).bind(vagaId)
]);
return fechamento.meta.changes > 0;
"""))
add("<h3>7.5 Operações CRUD</h3>")
add(p(
    "O edital exige as quatro operações CRUD em pelo menos duas entidades. O GUSTEC as implementa "
    "em quatro: Cliente e Veículo (entidades principais, que formam o cadastro do mensalista), Vaga e Tarifa. Estadia tem um fluxo "
    "operacional próprio (abrir, fechar e cancelar), pois estadias encerradas são imutáveis (RN08)."
))
add(tabela([
    ["Entidade", "Create", "Read", "Update", "Delete"],
    ["Cliente", "<code>/clientes/novo</code>", "<code>/clientes</code> (busca e paginação)", "<code>/clientes/:id</code>", "Botão Excluir; bloqueado se houver veículos (RN07)"],
    ["Veículo", "<code>/veiculos/novo</code>", "<code>/veiculos</code> (busca e paginação)", "<code>/veiculos/:id</code>", "Botão Excluir; bloqueado se houver estadias (RN07)"],
    ["Vaga", "<code>/vagas/novo</code>", "<code>/vagas</code>", "<code>/vagas/:id</code>", "Bloqueado se ocupada ou com histórico"],
    ["Tarifa", "<code>/tarifas/novo</code> (nova versão)", "<code>/tarifas</code>", "<code>/tarifas/:id</code>, se ainda não usada", "Bloqueado se já usada em estadias"],
], [12, 20, 24, 20, 24]))
add(figura("telas/05_clientes.png", "Listagem de clientes mensalistas, com busca, edição e exclusão.", "16cm", False))
add(figura("telas/06_veiculos.png", "Listagem de veículos, com o vínculo (mensalista ou avulso) e a situação.", "16cm", False))
add(figura("telas/07_veiculo_form.png", "Formulário de alteração de veículo de mensalista.", "16cm", False))
add(p(
    "A ocorrência não é um cadastro completo: é criada pelo operador (RF10), consultada e "
    "resolvida pelo supervisor (RF11) e nunca é excluída, para preservar o histórico."
))
add('<h3 class="pagina">7.6 Telas do fluxo operacional</h3>')
add(p(
    "As quatro primeiras figuras mostram a tela do operador (manobrista), em formato de celular; "
    "as seguintes mostram as telas do supervisor."
))
add(figura("telas/08_operador.png", "Tela do operador: início com as três ações, entrada de placa sem cadastro com prisma e marca e modelo opcionais (RN12 e RF13), saída com desconto (RN10) e abertura de ocorrência (RF10).", "16cm", False))
add(figura("telas/09_ocorrencias.png", "Ocorrências (RF11) na tela do supervisor, com o registro da resolução.", "16cm", False))
add(figura("telas/01_painel.png", "Painel de ocupação (RF07): indicadores, mapa de vagas por setor e veículos no pátio, com o prisma de cada um.", "16cm", False))
add(figura("telas/02_entrada_avulso.png", "Registro de entrada (RF05) de placa sem cadastro: cliente avulso, tipo do veículo, vagas compatíveis e os campos opcionais de prisma e de marca e modelo, com sugestões (RF13).", "16cm", False))
add(figura("telas/03_saida_avulso.png", "Registro de saída (RF06) de avulso, com o valor calculado pela tarifa da entrada.", "16cm", False))
add(figura("telas/04_saida_mensalista.png", "Registro de saída de mensalista: sem cobrança (RN09).", "16cm", False))
add("<h3>7.7 Testes automatizados</h3>")
add(p(
    "O projeto tem 72 testes automatizados (Vitest), executados com <code>npm test</code>. Eles "
    "cobrem o cálculo da tarifa (incluindo os três casos da carga inicial e os limites de "
    "tolerância e de diária), as validações de placa e CPF e o <code>ServicoEstadia</code>, com a "
    "entrada de avulso de primeira vez, o avulso que retorna e a saída de mensalista sem cobrança, a entrada rápida do operador, o limite de desconto por "
    "perfil (RN10), a abertura e resolução de ocorrências (RN11), o prisma opcional e sem repetição no pátio (RN12) "
    "e a sugestão de marca e modelo (RF13). Os "
    "testes do serviço rodam contra o <code>schema.sql</code> real, carregado em um SQLite em "
    "memória, de modo que as restrições do banco (RN01, RN02, RN07, RN08 e RN12) também são exercitadas.",
    "Além disso, os fluxos de entrada, saída, cancelamento, ocorrência e os quatro CRUDs foram exercitados "
    "manualmente com a aplicação em execução no ambiente local do Cloudflare (<code>wrangler "
    "dev</code>), conferindo as mensagens de erro de cada regra de negócio."
))
add("<h3>7.8 Como executar</h3>")
add(codigo("""
cd app
npm install
npm run db:local     # executa banco/schema.sql no D1 local (tabelas + carga)
npm run dev          # aplicação em http://localhost:5173
npm test             # testes automatizados
"""))

add(p(
    "A aplicação também está publicada no Cloudflare Workers, e o código-fonte está em um "
    "repositório público:"
))
add(lista([
    "Aplicação: https://a3-estacionamento-gustavo.gustec.workers.dev",
    "Código-fonte: https://github.com/gupereirah/gustec-estacionamento",
]))

# ------------------------------------------------------------- 8. ferramentas
add('<h2 class="pagina">8. Ferramentas e Tecnologias Empregadas</h2>')
add(tabela([
    ["Finalidade", "Ferramenta ou tecnologia"],
    ["Linguagem e framework", "JavaScript (Node.js 24), SvelteKit 2 e Svelte 5"],
    ["Execução e implantação", "Cloudflare Workers, com <code>wrangler</code> para execução local e publicação"],
    ["Banco de dados", "Cloudflare D1 (SQLite); <code>sqlite3</code> para conferência do script"],
    ["Testes", "Vitest"],
    ["Controle de versão", "Git, com repositório público no GitHub"],
    ["Catálogo de marcas e modelos", "Tabela FIPE, importada uma única vez pela API pública Parallelum (<code>banco/gera_catalogo_modelos.js</code>)"],
    ["Modelagem UML e de dados", "diagrams.net (draw.io): arquivos <code>.drawio</code>, exportados em SVG e PNG"],
    ["Inteligência artificial generativa", "Claude Code (Anthropic), como apoio na organização do trabalho"],
], [32, 68]))
add("<h3>Declaração de uso de inteligência artificial generativa</h3>")
add(p(
    "Conforme autoriza a seção 5 do edital, declaro que utilizei o assistente <strong>Claude "
    "Code (Anthropic)</strong> como ferramenta de apoio na organização deste trabalho: "
    "estruturação do documento e dos arquivos de entrega e padronização da apresentação dos "
    "artefatos.",
    "Assumo a responsabilidade pelo conteúdo e estou apto a explicar, na arguição oral, "
    "qualquer diagrama, estrutura de classe ou linha de código apresentada.",
))

# -------------------------------------------------------------- 9. conclusões
add("<h2>9. Considerações finais</h2>")
add(p(
    "O GUSTEC cumpre o ciclo proposto pela disciplina: partiu de um problema real, passou pela "
    "especificação de requisitos e pela modelagem em UML, teve o banco de dados projetado e "
    "normalizado e resultou em uma aplicação funcional, na qual cada requisito pode ser "
    "rastreado até o código. A principal decisão de projeto foi colocar as regras críticas em "
    "mais de uma camada: a aplicação valida e devolve mensagens claras ao usuário, e o banco "
    "garante, com índices únicos parciais, restrições <code>CHECK</code> e chaves estrangeiras, "
    "que os dados permaneçam consistentes mesmo sob concorrência.",
    "<strong>Limitações e trabalhos futuros.</strong> O sistema não possui autenticação: o perfil "
    "é apenas selecionado na tela. Uma evolução natural é incluir login e controle de acesso por "
    "usuário, emissão de recibo em PDF, controle financeiro da mensalidade (valor, vencimento e "
    "inadimplência) e relatórios de faturamento por período. A estrutura em camadas e a tarifa versionada foram pensadas para que essas "
    "extensões não exijam alterar o modelo já existente.",
))

# -------------------------------------------------------------- referências
add('<h2 class="sem-numero">Referências</h2>')
add('<div class="refs">' + p(
    "CLOUDFLARE. <em>Cloudflare D1: documentação</em>. Disponível em: https://developers.cloudflare.com/d1/. Acesso em: 30 nov. 2026.",
    "ELMASRI, Ramez; NAVATHE, Shamkant B. <em>Sistemas de banco de dados</em>. 7. ed. São Paulo: Pearson Education do Brasil, 2018.",
    "FIPE – FUNDAÇÃO INSTITUTO DE PESQUISAS ECONÔMICAS. <em>Tabela FIPE: preço médio de veículos</em>. Disponível em: https://veiculos.fipe.org.br/. Acesso em: 30 nov. 2026. Dados obtidos pela API pública Parallelum (https://parallelum.com.br/fipe/api/v1).",
    "FOWLER, Martin; SCOTT, Kendall. <em>UML essencial: um breve guia para a linguagem-padrão de modelagem de objetos</em>. 3. ed. Porto Alegre: Bookman, 2004.",
    "LARMAN, Craig. <em>Utilizando UML e padrões: uma introdução à análise e ao projeto orientados a objetos e ao desenvolvimento iterativo</em>. 3. ed. Porto Alegre: Bookman, 2007.",
    "PRESSMAN, Roger S.; MAXIM, Bruce R. <em>Engenharia de software: uma abordagem profissional</em>. 8. ed. Porto Alegre: Bookman, 2016.",
    "SVELTE. <em>SvelteKit: documentação</em>. Disponível em: https://svelte.dev/docs/kit. Acesso em: 30 nov. 2026.",
    "VALENTE, Marco Túlio. <em>Engenharia de software moderna: princípios e práticas para desenvolvimento de software com produtividade</em>. Edição independente, 2020.",
    "Claude Code (Anthropic) – ferramenta de IA utilizada como apoio na organização deste trabalho: https://claude.com/claude-code",
) + "</div>")

# ----------------------------------------------------------------- apêndice
add('<h2 class="pagina sem-numero">Apêndice A – Script DDL</h2>')
add(p(
    "Trecho de criação das estruturas do arquivo <code>banco/schema.sql</code>. O mesmo arquivo "
    "contém, na sequência, o DML de carga inicial."
))
add(f'<pre class="ddl">{html.escape(DDL.strip())}</pre>')

CSS = """
@page { size: A4; margin: 2.5cm; @bottom-center { content: counter(page); font: 10pt Arial, sans-serif; } }
@page :first { @bottom-center { content: none; } }
* { box-sizing: border-box; }
body { font-family: Arial, Helvetica, sans-serif; font-size: 12pt; line-height: 1.5; color: #000; margin: 0; }
p { margin: 0 0 10pt; text-align: justify; }
h2 { font-size: 14pt; margin: 18pt 0 8pt; break-after: avoid; }
h3 { font-size: 12pt; margin: 14pt 0 6pt; break-after: avoid; }
.pagina { break-before: page; }
h2.pagina, h3.pagina { margin-top: 0; }
ul { margin: 0 0 10pt; padding-left: 1.1cm; }
li { text-align: justify; margin-bottom: 4pt; }
code { font-family: Menlo, 'Courier New', monospace; font-size: 0.86em; }
table { width: 100%; border-collapse: collapse; margin: 4pt 0 12pt; font-size: 10pt; line-height: 1.25; table-layout: fixed; }
th, td { border: 0.6pt solid #555; padding: 4pt 5pt; vertical-align: top; text-align: left; overflow-wrap: anywhere; }
th { background: #1f3a5f; color: #fff; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
tr { break-inside: avoid; }
thead { display: table-header-group; }
pre { font-family: Menlo, 'Courier New', monospace; font-size: 8.6pt; line-height: 1.3; background: #f3f5f8;
      border: 0.6pt solid #b8c1cd; padding: 7pt 9pt; margin: 4pt 0 12pt; white-space: pre-wrap; break-inside: avoid;
      -webkit-print-color-adjust: exact; print-color-adjust: exact; }
pre.ddl { font-size: 7.6pt; break-inside: auto; }
figure { margin: 6pt 0 12pt; text-align: center; break-inside: avoid; }
figure img { max-width: 100%; border: 0.6pt solid #b8c1cd; }
figcaption { font-size: 10pt; margin-top: 4pt; }
.rosto { height: 24.2cm; display: flex; flex-direction: column; align-items: center; text-align: center; }
.rosto p { text-align: center; margin: 0 0 4pt; }
.rosto .inst { font-weight: bold; font-size: 14pt; margin-bottom: 10pt; }
.rosto .titulo { margin-top: 5cm; }
.rosto .rotulo { letter-spacing: 0.5pt; margin-bottom: 14pt; }
.rosto .nome { font-size: 22pt; line-height: 1.25; margin: 0 0 10pt; }
.rosto .sub { font-size: 14pt; }
.rosto .autor { margin-top: 3.5cm; }
.rosto .local { margin-top: auto; }
.sumario { list-style: none; padding: 0; margin: 0; }
.sumario li { border-bottom: 0.6pt dotted #888; padding: 3pt 0; }
.refs p { text-align: left; }
"""

SAIDA_HTML.write_text(
    f'<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">'
    f"<title>GUSTEC – Documento Técnico de Especificação</title><style>{CSS}</style></head>"
    f"<body>{''.join(S)}</body></html>",
    encoding="utf-8",
)

subprocess.run(
    [CHROME, "--headless=new", "--disable-gpu", "--no-pdf-header-footer",
     f"--print-to-pdf={SAIDA_PDF}", SAIDA_HTML.as_uri()],
    check=True, capture_output=True,
)
print(f"ok: {SAIDA_PDF.name} ({SAIDA_PDF.stat().st_size // 1024} KB)")
