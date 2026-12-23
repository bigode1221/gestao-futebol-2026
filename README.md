# Gestão de Futebol 26 · Versão de teste 0.22.0

[Jogar no navegador](https://bigode1221.github.io/gestao-futebol-2026/) · [Baixar o APK de teste](https://bigode1221.github.io/gestao-futebol-2026/GestaoDeFutebol-latest.apk)

Esta é a versão de testes da partida 3D, do mercado e do orçamento. No navegador, comece uma nova carreira. Os saves da [edição web 0.29.0](https://github.com/bigode1221/gestao-futebol-2026/tree/5a72ed45d7a34b62226767cc510eb910d3e72d66) ficam separados neste dispositivo.

## O que testar

- No modo **3D → TV automática → 1× Dinâmico**, confira a saída do goleiro sob pressão, as disputas de rebote, os chutes no mano a mano e os cartões.
- Em **Transferências**, teste ofertas de outras divisões e a lista de observação.
- Em **Orçamentos**, acompanhe o saldo previsto depois de uma contratação.

O código está em [app](app). Consulte os [testes](app/tests) e o [histórico da versão](app/src/engine/changelog.ts).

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
