# Venyx: hero noturno, com a lua, o foguete e o astronauta

Adaptação do prompt "Zênite" (pasta `zenite/`) para a Venyx Technology. A técnica é a mesma: uma cena única feita de recortes em camadas que se movem em profundidades diferentes. Mudam o tema, o objeto central, as cores, os textos e o projeto em que ele é construído.

O site anterior está guardado na tag `antes-hero-nuvens` (igual à branch `main`).
As imagens são geradas por `docs/hero-cena-3d/`.

## A ideia
**Software é o foguete: leva o negócio para outro patamar.**
Sobre a curva de uma lua que nasce de um mar de nuvens, um astronauta (o engenheiro) opera telas flutuantes: um site, um aplicativo e um painel de sistema, as três coisas que a Venyx constrói. Das telas saem trilhas de luz, no desenho de circuito da marca, que correm pela superfície até a base de lançamento e alimentam o foguete. **Quando a pessoa rola a página, o foguete decola**, e a fumaça do lançamento vira a parede de nuvens que leva ao resto do site.

Tom: confiante e sério, acessível para quem não é da área. Cena realista, em miniatura de estúdio; nada de mascote, desenho infantil ou ícone de foguete.

## O que mudou em relação ao Zênite
| Zênite | Venyx |
|---|---|
| Ilha de terra com casa e placas solares | Lua com astronauta, telas e foguete |
| Céu de manhã, sol quente | Noite: `#030712` no alto, azul elétrico no horizonte |
| Cordilheira ao longe | Planetas em órbitas finas, estrelas e meteoros |
| Nuvens brancas e creme | As mesmas nuvens, recoloridas para luz de lua |
| Asterisco de sol girando | Pequena órbita com um planeta girando |
| HUD: geração de energia | HUD: hora de Brasília e altitude, que sobe com a rolagem |
| Saída: a câmera cai na nuvem | Saída: o foguete decola e a fumaça cobre a tela |
| Bloco de fechamento com números | Frase e fotos dos quatro sócios |
| Creme e IBM Plex Mono | Paleta e tipografia da Venyx (só Archivo) |
| Vite sem framework, projeto novo | React + Tailwind, dentro do site atual |

## Cores
Só a família azul da marca; nenhuma segunda cor.
- Céu: `#030712`, `#050d22`, `#0a1c47`, `#1a44a8`, horizonte `#5f97f5`.
- Texto: branco e `#e2e8f0`. Botão: `#2563eb`. Fim da saída: `#030712`, a cor do site.

## A cena, de trás para a frente
1. **Céu**: degradê, estrelas (poucas piscam), brilho azul no horizonte.
2. **Sistema solar**: planetas renderizados na mesma luz, sobre órbitas finas; **meteoros** raros e rápidos.
3. **Nuvens distantes** e **mar de nuvens no horizonte**.
4. **Lua**: centro em 51,5% da largura, topo da curva perto de 42% da altura; base sempre escondida pelas nuvens.
5. **Foguete**: camada própria, alinhada à lua, para poder decolar.
6. **Nuvens da frente**, sombra para leitura do texto, nome e textos.
7. **Parede de fumaça** (saída) e um único grão sobre a cena.

Posições e velocidades das nuvens: as do `zenite/CLAUDE.md`, já copiadas para `src/components/hero/clouds.js`.

## Textos
- Nome gigante: **Venyx**, com a órbita no lugar do asterisco.
- Parágrafo: "Software que leva o seu negócio / para outro patamar. Sites, aplicativos / e sistemas feitos sob medida."
- Botão: "Falar com um sócio" (leva ao contato).
- HUD: hora de Brasília e "Resposta em até 24h úteis" à esquerda; "Altitude" à direita.
- Dica: "Role para decolar".
- Depois das nuvens: "Você conversa com quem **escreve o código.**", com as fotos dos sócios, os dois botões e os três fatos.

Nenhum número de cliente, resultado ou prêmio inventado.

## Movimento
- Entrada em camadas (~4 s): céu, nuvens, lua subindo, nome letra por letra, texto linha por linha.
- Contínuo: nuvens à deriva em laço sem emenda, lua flutuando de leve, planeta da órbita, meteoros.
- Mouse: paralaxe por profundidade.
- Rolagem (`p` de 0 a 1): o motor acende, o foguete sobe mais rápido que tudo, a altitude conta, a fumaça cobre a tela e a página sai em `#030712`.
- O menu do site (com logo) se esconde ao descer e volta ao subir durante o hero.

## Regras que não se perdem
1. Uma cena só: mesma luz em tudo, vinda do alto à direita.
2. Nenhuma linha reta de borda de camada na tela, em nenhum ponto da rolagem.
3. Texto sempre legível, com contraste AA.
4. Celular tão bem-acabado quanto o desktop, sem rolagem lateral.
5. Com "reduzir movimento": cena parada, inteira e legível, sem a fixação da rolagem.
6. Por quadro, só `transform` e `opacity`. Tudo pausa fora da tela.

## Como conferir
`npm run build` e `npm run lint` sem erros novos e console limpo. Capturas em 1456×840 e 390×844: depois da entrada, saída em 15, 30, 45, 62 e 80%, bloco dos sócios e movimento reduzido.
