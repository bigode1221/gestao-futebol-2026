# Gestão de Futebol 26 · 0.20.1

[Jogar no navegador](https://bigode1221.github.io/gestao-futebol-2026/) · [Baixar APK de teste](https://bigode1221.github.io/gestao-futebol-2026/GestaoDeFutebol-latest.apk)

O código-fonte fica em [app](app). Esta publicação usa a cópia de desenvolvimento 0.17.8 com as novas cenas de carreira. A versão web anterior 0.20.0 está no commit 9743def.

## Continuar o desenvolvimento

Consulte a [ordem de desenvolvimento](PLANO_SEMANA_DO_TECNICO.md#ordem-de-desenvolvimento). As próximas etapas são 4, consequências no campo, e 5, mundo ampliado. Confira o que já existe antes de implementar cada item. Preserve os saves e teste com as cenas completas, reduzidas e desligadas.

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

A raiz contém a versão compilada do GitHub Pages. Depois de validar as alterações, atualize index.html e assets com o conteúdo de app/dist e substitua GestaoDeFutebol-latest.apk pela compilação correspondente.
