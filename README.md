# FINO

![Rua molhada à noite entre letreiros de neon. No meio dela, a palavra FINO em tubos de luz rosa, em pé e refletida no asfalto. Na frente, a traseira de um cupê preto com as lanternas acesas](capa.jpg)

Um jogo de dirigir à noite, com o celular deitado e dois polegares. Você costura o trânsito de uma cidade molhada, meio Tóquio e meio São Paulo, e passa o mais rente que conseguir. O jogo mede cada passe em centímetros. Quanto mais fino, mais a cidade acende, e a luz acumulada vira turbo.

**[Jogar no navegador](https://josesouzapereira.github.io/FINO/)**

Seis bairros, 176 carros e uma garagem com 92 opções. Não precisa instalar nada.

![Oito telas do jogo: os bairros Centro, Liberdade, Túnel, Marginal, Minhocão e Apagão, a garagem com um carro laranja no elevador e a tela de fim com a foto do passe mais fino](telas.jpg)

## Como jogar

| | Celular | Computador |
| --- | --- | --- |
| Virar | Polegar esquerdo, para os lados | Setas ou A e D |
| Acelerar | Polegar direito, segurando | Seta para cima ou W |
| Turbo | Polegar direito para cima | Espaço ou Shift |
| Frear | Polegar direito para baixo | Seta para baixo ou S |
| Pausa | Dois risquinhos no canto | P ou Esc |

- Passe perto dos carros sem encostar. Passes seguidos valem mais.
- Peça e carro se ganham por façanha, nunca por compra. O que você abriu fica salvo no navegador.
- No menu do navegador, "Adicionar à Tela de Início" abre o jogo em tela cheia.
- Está engasgando? Toque em "Gráficos" na abertura e escolha o leve.

## Rodar no computador

Não tem instalação nem biblioteca. Baixe a pasta e abra o `index.html`, ou suba um servidor:

```
python3 -m http.server 8000
```

Depois abra `http://localhost:8000`. O navegador precisa ter WebGL 2.

O rádio só toca pelo servidor. Aberto direto da pasta, o jogo usa uma trilha sintetizada no lugar dele.

## Arquivos

| Arquivo | O que tem |
| --- | --- |
| `index.html`, `letras.css` | As telas, o desenho delas e as duas letras embutidas |
| `js/jogo.js`, `js/regras.js` | O laço do jogo, a física, o trânsito e a pontuação |
| `js/pintor.js`, `js/sombra.js`, `js/gl.js` | O motor em WebGL 2 e todos os shaders |
| `js/bairros.js`, `js/cidade.js`, `js/lojas.js` | Os bairros, os quarteirões e as lojas |
| `js/materiais.js`, `js/atlas.js`, `js/fita.js` | Texturas, letreiros e a luz que eles jogam na rua |
| `js/pecas.js`, `js/pecas2.js`, `js/vida.js` | Poste, ponto, trem, chuva, gente e o que acontece na rua |
| `js/carros.js`, `js/frota.js`, `js/interiores.js`, `js/malhas*.js` | Ficha, pele, interior e malha dos carros |
| `js/garagem.js`, `js/adesivos.js` | Peças, adesivos e o que abre cada um |
| `js/som.js`, `js/radio.js`, `js/faixas.js` | Os efeitos sintetizados, o rádio e a lista de músicas |
| `js/tela.js` | Os textos e o toque |
| `musica/` | As músicas do rádio |
| `frota/` | Um arquivo por carro, baixado só quando ele aparece |
| `capa.jpg`, `telas.jpg`, `icone*.png` | Imagem de compartilhamento, telas deste texto e ícones |
| `licencas/` | Licença da letra japonesa |

## Como é feito

- HTML, CSS, JavaScript e WebGL 2 puros.
- O asfalto é um espelho: a cidade é desenhada duas vezes, a segunda de ponta-cabeça.
- Cada letreiro, vitrine e janela ilumina a calçada, a lataria e quem passa por perto.
- As texturas da cidade, os letreiros e os efeitos de som são gerados na hora, por código. Não tem foto.
- A música é o rádio do carro: abafa com a cidade apagada, abre quando ela acende, acelera no turbo e para na batida.
- A qualidade do desenho sobe e desce sozinha, conforme o aparelho aguenta.
- Os carros e as marcas são inventados.

## Créditos

- Conceito e direção: José Pietro
- Letra do jogo: Fino, desenhada para ele, em tubos que nunca se encostam
- Letreiros em japonês: recorte da [M PLUS Rounded 1c](https://github.com/google/fonts/tree/main/ofl/roundedmplus1c), SIL OFL 1.1

### Músicas

| Faixa | Quem fez | Licença |
| --- | --- | --- |
| [Neon Underworld](https://punchdeck.bandcamp.com/track/neon-underworld) | Punch Deck | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.pt-br) |
| [Cave Dwellers](https://holiznacc0.bandcamp.com/album/jungle-mother-ps2-jungle) | Holizna | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.pt-br) |
| [808 Lotus](https://punchdeck.bandcamp.com/track/808-lotus) | Punch Deck | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.pt-br) |
| [Drive](https://punchdeck.bandcamp.com/track/drive) | Punch Deck | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.pt-br) |
| [Night Owl](https://freemusicarchive.org/music/Broke_For_Free/Directionless_EP/Broke_For_Free_-_Directionless_EP_-_01_Night_Owl/) | Broke For Free | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/deed.pt-br) |
| [Who da Illest](https://freemusicarchive.org/music/Ketsa/boom-bap-bop/who-da-illest/) | Ketsa | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.pt-br) |
| [City In The Rearview](https://holiznacc0.bandcamp.com/album/we-drove-all-night) | Holizna | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.pt-br) |

O jogo usa um trecho de cada faixa e mexe no volume, na velocidade e no filtro dela enquanto você dirige.
