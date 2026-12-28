import { MailboxView } from './MailboxView';
import React, { useState } from 'react';
import {
  BadgeCheck,
  Heart,
  MessageCircle,
  Repeat2,
  Send,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { PressRoom } from './PressRoom';
import type { Club, GameSave, PlayerInboxMessage, PressTone, SocialPost } from '../engine/types';

interface SocialInboxViewProps {
  save: GameSave;
  userClub: Club;
  subTab: string;
  onToggleFollow: (accountId: string) => void;
  onCreatePost: (text: string) => void;
  onRespondPlayerMessage: (
    msgId: string,
    promise: NonNullable<PlayerInboxMessage['chosenPromise']>
  ) => void;
  onAnswerPress: (pressId: string, tone: PressTone, rude?:boolean) => void;
  onUpdateSave: (next: GameSave) => void;
  onNavigate:(section:string,subTab:string)=>void;
}

export const SocialInboxView: React.FC<SocialInboxViewProps> = ({
  save,
  userClub,
  subTab,
  onToggleFollow,
  onCreatePost,
  onRespondPlayerMessage,
  onAnswerPress,
  onUpdateSave,
  onNavigate,
}) => {
  const [onlyFollowing, setOnlyFollowing] = useState(true);
  const [draft, setDraft] = useState('');
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const accountMap = new Map(save.socialAccounts.map((a) => [a.id, a]));
  const followingCount = save.socialAccounts.filter((a) => a.following).length;

  const visiblePosts: SocialPost[] = save.socialPosts.filter((post) => {
    if (subTab === 'noticias') return Boolean(post.headline);
    if (!onlyFollowing) return true;
    const acc = accountMap.get(post.accountId);
    if (!acc) return true; // posts do próprio treinador
    return acc.following;
  });

  const handlePublish = () => {
    if (!draft.trim()) return;
    onCreatePost(draft.trim());
    setDraft('');
  };

  if (subTab==='mensagens')return <MailboxView save={save} club={userClub} update={onUpdateSave}
    respond={onRespondPlayerMessage} navigate={onNavigate}/>;

  if(subTab==='coletivas')return <PressRoom save={save} update={onUpdateSave} legacy={onAnswerPress} />;

  if (subTab === 'contas') {
    return (
      <div className="h-full bg-[#111929] border border-slate-800 rounded-xl p-3.5 flex flex-col overflow-hidden">
        <div className="text-xs font-extrabold uppercase text-sky-400 mb-2">
          Portais por País, Clubes & Analistas para Seguir
        </div>
        <div className="grid grid-cols-3 gap-2.5 overflow-y-auto flex-1 pr-1">
          {save.socialAccounts.map((acc) => (
            <div
              key={acc.id}
              className="bg-[#0B111E] border border-slate-800 rounded-lg p-3 flex flex-col justify-between gap-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-black text-white shrink-0"
                    style={{ backgroundColor: acc.avatarBg }}
                  >
                    {acc.initials}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate flex items-center gap-1">
                      {acc.name}
                      {acc.verified && <BadgeCheck className="w-3.5 h-3.5 text-sky-400 shrink-0" />}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">
                      {acc.handle} • {acc.country}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => onToggleFollow(acc.id)}
                  className={`px-2 py-1 rounded text-[10px] font-bold flex items-center gap-1 cursor-pointer shrink-0 ${
                    acc.following
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-sky-500 text-slate-950'
                  }`}
                >
                  {acc.following ? <UserCheck className="w-3 h-3" /> : <UserPlus className="w-3 h-3" />}
                  {acc.following ? 'Seguindo' : 'Seguir'}
                </button>
              </div>
              <p className="text-[10px] text-slate-400 leading-snug">{acc.bio}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="h-full grid grid-cols-12 gap-3 overflow-hidden">
      {/* Coluna Esquerda (3 cols): Perfil do Técnico estilo Twitter do FM */}
      <div className="col-span-3 bg-[#111929] border border-slate-800 rounded-xl p-3 flex flex-col justify-between overflow-y-auto">
        <div className="space-y-3">
          <div className="flex flex-col items-center text-center pt-1">
            <div
              className="w-12 h-12 rounded-full flex items-center justify-center font-black text-sm text-white border-2 border-sky-400 shadow"
              style={{ backgroundColor: userClub.primaryColor }}
            >
              {userClub.shortName}
            </div>
            <div className="text-xs font-extrabold text-white mt-1.5">{save.managerName}</div>
            <div className="text-[11px] text-sky-400 font-semibold">{save.managerHandle}</div>
            <div className="text-[10px] text-slate-400 mt-0.5">Treinador • {userClub.name}</div>
          </div>

          <div className="grid grid-cols-2 gap-1.5 text-center text-[10px] bg-[#090D16] p-2 rounded-lg border border-slate-800">
            <div>
              <div className="text-slate-400">Seguindo</div>
              <div className="text-sm font-black text-white">{followingCount}</div>
            </div>
            <div>
              <div className="text-slate-400">Posts no Feed</div>
              <div className="text-sm font-black text-sky-400">{save.socialPosts.length}</div>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-[10px] uppercase font-bold text-slate-400">Filtro do Feed</div>
            <div className="grid grid-cols-2 gap-1">
              <button
                onClick={() => setOnlyFollowing(true)}
                className={`py-1 rounded text-[10px] font-bold cursor-pointer ${
                  onlyFollowing ? 'bg-sky-500 text-slate-950' : 'bg-[#090D16] text-slate-300 border border-slate-800'
                }`}
              >
                Seguindo
              </button>
              <button
                onClick={() => setOnlyFollowing(false)}
                className={`py-1 rounded text-[10px] font-bold cursor-pointer ${
                  !onlyFollowing ? 'bg-sky-500 text-slate-950' : 'bg-[#090D16] text-slate-300 border border-slate-800'
                }`}
              >
                Mundo da Bola
              </button>
            </div>
          </div>
        </div>

        {/* Postar declaração rápida do técnico */}
        <div className="pt-2 border-t border-slate-800 space-y-1.5">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={2}
            placeholder="Mande um recado à torcida..."
            className="w-full bg-[#090D16] border border-slate-700 rounded-lg p-2 text-[11px] text-white resize-none focus:outline-none focus:border-sky-400"
          />
          <button
            onClick={handlePublish}
            className="w-full py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-[11px] font-extrabold flex items-center justify-center gap-1 cursor-pointer"
          >
            <Send className="w-3 h-3" />
            Publicar Post
          </button>
        </div>
      </div>

      {/* Centro (6 cols): Feed Social Vivo */}
      <div className="col-span-6 bg-[#111929] border border-slate-800 rounded-xl p-3 flex flex-col overflow-hidden">
        <div className="flex items-center justify-between pb-2 border-b border-slate-800">
          <span className="text-xs font-extrabold uppercase tracking-wider text-sky-400">
            {subTab === 'noticias' ? '📰 Manchetes dos Portais' : '🐦 Twitter da Bola — Timeline'}
          </span>
          <span className="text-[10px] text-slate-400">{visiblePosts.length} publicações</span>
        </div>

        <div className="flex-1 overflow-y-auto space-y-2.5 mt-2 pr-1">
          {visiblePosts.map((post) => {
            const acc = accountMap.get(post.accountId);
            const isUserPost = post.accountId === 'user-manager';
            const liked = likedIds.includes(post.id);

            return (
              <article
                key={post.id}
                className={`p-3 rounded-xl border transition ${
                  post.isBreaking
                    ? 'bg-[#0D1829] border-sky-500/40'
                    : 'bg-[#0B111E] border-slate-800/80'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-black text-white shrink-0"
                    style={{ backgroundColor: isUserPost ? userClub.primaryColor : acc?.avatarBg ?? '#334155' }}
                  >
                    {isUserPost ? userClub.shortName.slice(0, 2) : acc?.initials ?? 'NB'}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1 min-w-0">
                        <span className="text-xs font-extrabold text-white truncate">
                          {isUserPost ? save.managerName : acc?.name ?? 'Portal'}
                        </span>
                        {(isUserPost || acc?.verified) && <BadgeCheck className="w-3.5 h-3.5 text-sky-400 shrink-0" />}
                      </div>
                      <span className="text-[10px] text-slate-500 shrink-0">{post.dateLabel}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[10px] text-slate-400 mt-0.5">
                      <span className="truncate">{isUserPost ? save.managerHandle : acc?.handle}</span>
                      {acc?.country && (
                        <span className="text-[9px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-300 shrink-0">
                          {acc.country}
                        </span>
                      )}
                    </div>

                    {post.headline && (
                      <div className="text-xs font-extrabold text-emerald-300 mt-1">{post.headline}</div>
                    )}
                    <p className="text-[11px] text-slate-200 mt-1 leading-relaxed">{post.body}</p>

                    {post.hashtags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-1.5">
                        {post.hashtags.map((tag) => (
                          <span key={tag} className="text-[10px] font-semibold text-sky-400">
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center gap-5 mt-2 pt-1.5 border-t border-slate-800/70 text-[10px] text-slate-400">
                      <button
                        onClick={() =>
                          setLikedIds((prev) =>
                            prev.includes(post.id) ? prev.filter((i) => i !== post.id) : [...prev, post.id]
                          )
                        }
                        className={`flex items-center gap-1 cursor-pointer ${liked ? 'text-rose-400 font-bold' : 'hover:text-rose-400'}`}
                      >
                        <Heart className={`w-3 h-3 ${liked ? 'fill-current' : ''}`} />
                        {post.likes + (liked ? 1 : 0)}
                      </button>
                      <span className="flex items-center gap-1">
                        <Repeat2 className="w-3 h-3" />
                        {post.reposts}
                      </span>
                      <span className="flex items-center gap-1">
                        <MessageCircle className="w-3 h-3" />
                        {post.replies}
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Direita (3 cols): Portais e Pessoas para Seguir */}
      <div className="col-span-3 bg-[#111929] border border-slate-800 rounded-xl p-3 flex flex-col overflow-hidden">
        <div className="text-[10px] uppercase font-extrabold text-slate-400 pb-2 border-b border-slate-800">
          Portais & Clubes a Seguir
        </div>
        <div className="flex-1 overflow-y-auto space-y-1.5 mt-2 pr-1">
          {save.socialAccounts.map((acc) => (
            <div
              key={acc.id}
              className="bg-[#0B111E] border border-slate-800/80 rounded-lg px-2 py-1.5 flex items-center justify-between gap-1.5"
            >
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-bold text-white truncate">{acc.name}</div>
                <div className="text-[9px] text-slate-400 truncate">{acc.country} • {acc.category}</div>
              </div>
              <button
                onClick={() => onToggleFollow(acc.id)}
                className={`px-2 py-0.5 rounded text-[9px] font-bold cursor-pointer shrink-0 ${
                  acc.following
                    ? 'bg-slate-800 text-emerald-300 border border-emerald-500/40'
                    : 'bg-sky-500 text-slate-950'
                }`}
              >
                {acc.following ? '✓' : '+'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
