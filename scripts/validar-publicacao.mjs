#!/usr/bin/env node
// Execute na raiz do repositório após preparar a publicação com git add.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
const git = (...args) => execFileSync('git',args,{ encoding: 'utf8', maxBuffer:32*1024*1024 }).trim();
const check = (ok,message) => { if(!ok) throw new Error(message); };
const args=process.argv.slice(2);
const web=args.includes('--web');
const [base='origin/main',target]=args.filter(v=>v!=='--web'); // Sem revisão, conferir a área preparada para commit.
const file = path => git('show', (target || '')+':'+path);
const history = 'app/src/engine/changelog.ts';
const notes = src => [...src.matchAll(/\bversion:\s*['"](\d+\.\d+\.\d+)['"]/g)].map(m=>m[1]);
const before=notes(git('show',base+':'+history)), next=notes(file(history));
check(before.length && next.length,'Não foi possível identificar a versão.');
git('merge-base','--is-ancestor',base,target||'HEAD');
check(next[0].localeCompare(before[0],'en',{numeric:true})>=0,'A versão é anterior à publicada.');
const missing=before.filter(v=>!next.includes(v));
check(!missing.length,'Histórico incompleto. Faltam as versões '+missing.join(', '));
const deleted=git('diff',...(target?[base,target]:['--cached',base]),'--name-only','--diff-filter=D','--','app/src');
check(!deleted,'Revise os arquivos de código removidos antes de publicar.\n'+deleted);
if (web) {
  const changed=git('diff',...(target?[base,target]:['--cached',base]),'--name-only','--','app/android','*.apk');
  check(!changed,'A publicação web deve preservar o Android e todos os APKs.');
  check(git('rev-parse',base+':GestaoDeFutebol-latest.apk')===git('rev-parse',(target||'')+':GestaoDeFutebol-latest.apk'),'O APK publicado mudou.');
} else {
  check(file('app/android/app/build.gradle').includes('versionName "'+next[0]+'"'),'A versão Android diverge do jogo.');
}
const entry=file('index.html').match(/src="\.\/(assets\/index-[^"]+\.js)"/)?.[1];
check(entry && file(entry).includes(next[0]),'O bundle do site não corresponde ao código.');
if (!target) check(file('index.html')===readFileSync('app/dist/index.html','utf8').trim(),'A raiz do site diverge do build.');
console.log('Publicação conferida',before[0],'→',next[0]);
