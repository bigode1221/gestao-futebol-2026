# Gestão de Futebol 26 · Web 0.25.0

[Jogar no navegador](https://bigode1221.github.io/gestao-futebol-2026/) · [APK de teste da versão anterior](https://bigode1221.github.io/gestao-futebol-2026/GestaoDeFutebol-latest.apk)

O código-fonte fica em [app](app). Na versão web, a cidade reage à campanha. Em **Início → Bastidores**, o capitão ajuda a mediar disputas. A tradição do clube aparece em **Perfil & Diretoria**. Nas partidas, **Mais → Torcida** ajusta o volume. O relatório tático permite rever lances de uma ordem temporária.

A janela fechada permite negociar uma compra nacional à vista. O contrato reserva dinheiro e vaga até a apresentação. O jogador permanece no clube de origem durante a espera.

[Ver a galeria](https://bigode1221.github.io/gestao-futebol-2026/index.html?cenas=viagem) · [A camisa antiga](https://bigode1221.github.io/gestao-futebol-2026/index.html?cenas=viagem#15)

## Continuar o desenvolvimento

Consulte a [ordem de desenvolvimento](PLANO_SEMANA_DO_TECNICO.md#ordem-de-desenvolvimento). Preserve os saves e teste com as cenas completas, reduzidas e desligadas.

- [Motor de jogo](app/src/engine) e [interface](app/src/components)
- [Cenas](app/src/engine/cutscene) e [prévia](previa.png)
- [Testes](app/tests)

## Rodar com Node.js 22

```sh
cd app
npm ci
npm run dev
```

## Gerar o APK de teste

Com JDK 21 e Android SDK 35 configurados, execute na pasta app.

```sh
npm run build
npx cap sync android
cd android
./gradlew assembleDebug
```

O APK fica em `app/android/app/build/outputs/apk/debug/app-debug.apk`. A assinatura de teste depende da máquina. A chave privada fica fora do repositório.

## Publicar

A raiz contém a versão compilada do GitHub Pages. Depois de validar as alterações, atualize index.html e assets com o conteúdo de app/dist. Atualize o APK apenas em entregas para Android.
