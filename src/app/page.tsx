// src/app/page.tsx
"use client";

import { useState, useEffect } from "react";
import { io, Socket } from "socket.io-client";
import { GAME_CLASSES } from "../game/classes";

let socket: Socket;

export default function Home() {
  const [nome, setNome] = useState("");
  const [classeSelecionada, setClasseSelecionada] = useState(GAME_CLASSES[0].id);
  const [jogadoresNoLobby, setJogadoresNoLobby] = useState<any[]>([]);
  const [faseJogo, setFaseJogo] = useState<'selecao' | 'lobby' | 'batalha' | 'evolucao' | 'fim'>('selecao');
  const [boss, setBoss] = useState<{id: string, nome: string, hpMax: number, hpAtual: number} | null>(null);
  const [jogadorDaVezId, setJogadorDaVezId] = useState<string>("");
  const [mensagemCombate, setMensagemCombate] = useState<string>("A batalha começou. Preparem-se!");
  
  const [habilidadeHover, setHabilidadeHover] = useState<any | null>(null);
  const [habilidadePreparada, setHabilidadePreparada] = useState<any | null>(null);

  const [habilidadesEquipadas, setHabilidadesEquipadas] = useState<any[]>([]);
  const [skillAvancadaParaTrocar, setSkillAvancadaParaTrocar] = useState<any | null>(null);
  const [skillEquipadaParaRemover, setSkillEquipadaParaRemover] = useState<any | null>(null);
  const [estouProntoEvolucao, setEstouProntoEvolucao] = useState(false);

  useEffect(() => {
    socket = io();
    
    socket.on("atualizar_lobby", (listaDeJogadores: any[]) => setJogadoresNoLobby(listaDeJogadores));
    
    socket.on("batalha_iniciada", (dadosDoBoss: any) => { 
      setBoss(dadosDoBoss); 
      setFaseJogo('batalha'); 
      setEstouProntoEvolucao(false); 
    });
    
    socket.on("atualizar_boss", (dadosAtualizados: any) => setBoss(dadosAtualizados));
    
    socket.on("atualizar_turno", (idDoTurno: string) => {
      if (idDoTurno === 'fim') {
        setFaseJogo('fim');
      } else {
        setJogadorDaVezId(idDoTurno);
        setHabilidadePreparada(null); 
      }
    });
    
    socket.on("mensagem_combate", (mensagem: string) => setMensagemCombate(mensagem));

    socket.on("jogo_reiniciado", () => {
      setFaseJogo('selecao');
      setMensagemCombate("A batalha começou. Preparem-se!");
    });

    socket.on("iniciar_evolucao", () => {
      setFaseJogo('evolucao');
      setSkillAvancadaParaTrocar(null);
      setSkillEquipadaParaRemover(null);
    });

    return () => { socket.disconnect(); };
  }, []);

  const handleEntrar = () => {
    if (nome.trim() === "") return alert("Por favor, digita o teu nome de herói!");
    const classeDetalhes = GAME_CLASSES.find(c => c.id === classeSelecionada);
    
    const magiasIniciais = classeDetalhes?.skills.filter(s => !s.isAdvanced) || [];
    setHabilidadesEquipadas(magiasIniciais);
    
    socket.emit("entrar_lobby", { nome, classeId: classeSelecionada, hpMax: classeDetalhes?.baseStats.hp });
    setFaseJogo('lobby');
  };

  const handleIniciarBatalha = () => socket.emit("iniciar_batalha");

  const handleClicarHabilidade = (habilidade: any) => {
    if (habilidade.type === 'dano' || habilidade.type === 'defesa') {
      socket.emit("usar_habilidade", { habilidade: habilidade, alvoId: 'boss' });
      setHabilidadeHover(null);
    } else {
      if (habilidadePreparada?.id === habilidade.id) {
        setHabilidadePreparada(null);
      } else {
        setHabilidadePreparada(habilidade);
      }
    }
  };

  const handleClicarAlvo = (alvoId: string) => {
    if (!habilidadePreparada) return; 
    socket.emit("usar_habilidade", { habilidade: habilidadePreparada, alvoId: alvoId });
    setHabilidadePreparada(null); 
    setHabilidadeHover(null);
  };

  const handleVoltarLobby = () => socket.emit("voltar_lobby");

  const confirmarTrocaEvolucao = () => {
    if (!skillAvancadaParaTrocar || !skillEquipadaParaRemover) return;
    const novasHabilidades = habilidadesEquipadas.map(skill => 
      skill.id === skillEquipadaParaRemover.id ? skillAvancadaParaTrocar : skill
    );
    setHabilidadesEquipadas(novasHabilidades);
    setSkillAvancadaParaTrocar(null);
    setSkillEquipadaParaRemover(null);
  };

  const handleProntoEvolucao = () => {
    setEstouProntoEvolucao(true);
    socket.emit("pronto_evolucao");
  };

  const classeDetalhes = GAME_CLASSES.find(c => c.id === classeSelecionada);

  const getRoleColor = (role: string) => {
    if (role.includes("Tanque")) return "text-blue-400";
    if (role.includes("Dano")) return "text-red-400";
    if (role.includes("Healer") || role.includes("Cura")) return "text-green-400";
    return "text-purple-400"; 
  };

  const getSkillColor = (type: string) => {
    switch (type) {
      case 'dano': return "bg-red-900/40 text-red-400 border-red-800/50";
      case 'cura': return "bg-green-900/40 text-green-400 border-green-800/50";
      case 'defesa': return "bg-blue-900/40 text-blue-400 border-blue-800/50";
      case 'suporte': return "bg-purple-900/40 text-purple-400 border-purple-800/50";
      default: return "bg-slate-800 text-slate-400 border-slate-700";
    }
  };

  const bossHpPercent = boss ? Math.max((boss.hpAtual / boss.hpMax) * 100, 0) : 100;

  return (
    <main 
      // A CORREÇÃO MESTRE: h-[100dvh] (100% do ecrã) na batalha, sem margens extra que empurrem o conteúdo!
      className={`w-full text-slate-200 flex flex-col items-center font-sans bg-cover bg-center bg-no-repeat bg-fixed ${faseJogo === 'batalha' ? 'h-[100dvh] overflow-hidden justify-between' : 'min-h-screen justify-center p-4 sm:p-6'}`}
      style={{ backgroundImage: "linear-gradient(to bottom, rgba(15,23,42,0.90), rgba(0,0,0,0.98)), url('https://images.unsplash.com/photo-1519074069444-1ba4fff66d16?q=80&w=1920&auto=format&fit=crop')" }}
    >
      
      {habilidadeHover && !habilidadePreparada && faseJogo === 'batalha' && (
        <div className="fixed top-1/3 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-slate-950/95 border-2 border-amber-500/50 p-4 rounded-xl shadow-[0_0_50px_rgba(0,0,0,0.9)] z-[100] w-80 backdrop-blur-md pointer-events-none">
          <h4 className="text-amber-400 font-bold text-lg mb-1">{habilidadeHover.name}</h4>
          <span className={`text-[10px] uppercase border px-2 py-0.5 rounded font-bold tracking-wider mb-2 inline-block ${getSkillColor(habilidadeHover.type)}`}>
            {habilidadeHover.type}
          </span>
          <p className="text-sm text-slate-300 leading-relaxed">{habilidadeHover.description}</p>
        </div>
      )}

      {faseJogo === 'selecao' || faseJogo === 'lobby' ? (
        <div className="mb-6 text-center animate-pulse">
          <h1 className="text-5xl md:text-6xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-amber-500 to-yellow-300 drop-shadow-[0_0_15px_rgba(251,191,36,0.6)] uppercase tracking-widest font-serif">
            Boss Rush
          </h1>
        </div>
      ) : null}

      {/* --- SELEÇÃO DE CLASSE --- */}
      {faseJogo === 'selecao' && (
        <div className="bg-slate-900/80 backdrop-blur-lg p-6 sm:p-8 rounded-2xl shadow-[0_0_50px_rgba(0,0,0,0.8)] border border-slate-700/50 max-w-6xl w-full flex flex-col md:flex-row gap-8">
          <div className="flex-1 space-y-6">
            <div>
              <label className="block text-sm font-semibold mb-2 text-amber-500/80 uppercase tracking-wider">O Teu Nome</label>
              <input type="text" value={nome} onChange={(e) => setNome(e.target.value)} className="w-full bg-slate-950/80 border border-slate-700 rounded-lg p-3 text-white focus:outline-none focus:border-amber-500" placeholder="Ex: Arthur" />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-2 text-amber-500/80 uppercase tracking-wider">Escolhe a tua Classe</label>
              <div className="grid grid-cols-2 gap-3 max-h-[450px] overflow-y-auto pr-2 custom-scrollbar">
                {GAME_CLASSES.map((classe) => (
                  <button key={classe.id} onClick={() => setClasseSelecionada(classe.id)} className={`p-2 rounded-lg text-left transition-all duration-200 border flex items-center gap-3 ${classeSelecionada === classe.id ? "bg-amber-900/40 border-amber-500 shadow-[0_0_15px_rgba(245,158,11,0.3)]" : "bg-slate-800/80 border-slate-700 hover:bg-slate-700"}`}>
                    <img 
                      src={`/avatars/${classe.id}.jpg`} 
                      onError={(e) => { e.currentTarget.src = `https://ui-avatars.com/api/?name=${classe.name}&background=0f172a&color=fbbf24&bold=true`; }}
                      className="w-12 h-12 rounded-md object-cover bg-slate-950 border border-slate-600" 
                      alt={classe.name} 
                    />
                    <div>
                      <div className="font-bold text-slate-100 text-sm">{classe.name}</div>
                      <div className={`text-[10px] ${getRoleColor(classe.role)} mt-0.5`}>{classe.role.split('/')[0]}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="flex-1 flex flex-col bg-slate-950/80 border border-slate-800 rounded-xl p-6 relative overflow-hidden shadow-inner">
            {classeDetalhes && (
              <div className="relative z-10 flex-1 flex flex-col h-full">
                <div className="flex flex-col items-center mb-6 border-b border-slate-800 pb-6">
                  <div className="w-32 h-32 rounded-2xl bg-gradient-to-tr from-slate-800 to-slate-700 p-1 shadow-lg border border-slate-600 mb-3">
                    <img 
                      src={`/avatars/${classeDetalhes.id}.jpg`} 
                      onError={(e) => { e.currentTarget.src = `https://ui-avatars.com/api/?name=${classeDetalhes.name}&background=0f172a&color=fbbf24&bold=true&size=256`; }}
                      className="w-full h-full rounded-xl object-cover bg-slate-900" 
                      alt={classeDetalhes.name} 
                    />
                  </div>
                  <h2 className="text-3xl font-bold text-amber-400 font-serif mb-1">{classeDetalhes.name}</h2>
                  <p className={`text-sm font-bold ${getRoleColor(classeDetalhes.role)} uppercase tracking-wide`}>{classeDetalhes.role}</p>
                  <p className="text-xs text-slate-400 text-center mt-2 italic">"{classeDetalhes.characteristics}"</p>
                </div>

                <div className="flex-1 flex flex-col min-h-0 mb-6">
                  <h3 className="text-amber-500/80 font-bold text-xs uppercase tracking-wider mb-3 pb-1">Habilidades Iniciais</h3>
                  <div className="space-y-2 overflow-y-auto pr-2 custom-scrollbar flex-1">
                    {classeDetalhes.skills.filter(skill => !skill.isAdvanced).map(skill => (
                        <div key={skill.id} className="bg-slate-900/60 p-2 rounded-lg border border-slate-800 flex items-center gap-3">
                          <div className={`w-1 h-full rounded-full ${getSkillColor(skill.type).replace('text-', 'bg-').split(' ')[0]}`}></div>
                          <div>
                            <div className="flex items-center gap-2 mb-0.5">
                              <span className="font-bold text-slate-200 text-xs">{skill.name}</span>
                            </div>
                            <p className="text-[10px] text-slate-400 leading-tight">{skill.description}</p>
                          </div>
                        </div>
                    ))}
                  </div>
                </div>
                <button onClick={handleEntrar} className="mt-auto w-full bg-gradient-to-r from-amber-600 to-yellow-500 hover:from-amber-500 hover:to-yellow-400 text-slate-950 font-extrabold py-4 rounded-lg uppercase tracking-widest text-sm shadow-[0_0_20px_rgba(245,158,11,0.4)] transition-all transform hover:scale-[1.02]">
                  Unir-se à Batalha
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* --- LOBBY DE ESPERA --- */}
      {faseJogo === 'lobby' && (
        <div className="bg-slate-900/80 backdrop-blur-lg p-8 rounded-2xl shadow-[0_0_50px_rgba(0,0,0,0.8)] border border-slate-700/50 max-w-3xl w-full">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold text-amber-500 font-serif mb-2 uppercase tracking-widest">O Acampamento</h2>
            <p className="text-slate-400">À espera da equipa formar...</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
            {jogadoresNoLobby.map((jogador, index) => {
              const classeDoJogador = GAME_CLASSES.find(c => c.id === jogador.classeId);
              return (
                <div key={index} className="bg-slate-800/80 p-3 rounded-xl flex items-center gap-4 border border-slate-600 shadow-md">
                  <img 
                    src={`/avatars/${jogador.classeId}.jpg`} 
                    onError={(e) => { e.currentTarget.src = `https://ui-avatars.com/api/?name=${classeDoJogador?.name || 'H'}&background=0f172a&color=fbbf24&bold=true`; }}
                    className="w-14 h-14 rounded-md object-cover bg-slate-950 border border-slate-500" 
                    alt="avatar" 
                  />
                  <div className="flex-1">
                    <p className="font-bold text-lg text-slate-100">{jogador.nome}</p>
                    <p className="text-xs text-slate-400 uppercase tracking-wider">{classeDoJogador?.name}</p>
                  </div>
                  {jogador.id === socket.id && <span className="bg-amber-500/20 text-amber-400 text-xs font-bold px-3 py-1 rounded-full border border-amber-500/30">TU</span>}
                </div>
              );
            })}
          </div>
          <button onClick={handleIniciarBatalha} className="w-full bg-red-800 hover:bg-red-700 text-white font-extrabold py-4 rounded-lg uppercase tracking-widest text-lg border border-red-500/50 shadow-[0_0_20px_rgba(220,38,38,0.5)] transition-all">
            Iniciar Batalha Agora
          </button>
        </div>
      )}

      {/* --- TELA: EVOLUÇÃO --- */}
      {faseJogo === 'evolucao' && classeDetalhes && (
        <div className="bg-slate-900/90 backdrop-blur-lg p-8 rounded-2xl shadow-[0_0_50px_rgba(0,0,0,0.8)] border border-amber-500/50 max-w-6xl w-full mt-4">
           <div className="text-center mb-6">
            <h2 className="text-4xl font-bold text-amber-400 font-serif mb-2 tracking-widest uppercase">Evolução do Herói</h2>
            <p className="text-slate-400">O Boss caiu! Escolhe uma nova habilidade para equipar.</p>
          </div>
          {!estouProntoEvolucao ? (
             <div className="flex flex-col lg:flex-row gap-6">
               <div className="flex-1 bg-slate-950/80 p-6 rounded-xl border border-slate-700">
                 <h3 className="text-amber-500 font-bold mb-4 uppercase tracking-widest border-b border-slate-800 pb-2">Aprender Nova</h3>
                 <div className="space-y-3 h-80 overflow-y-auto pr-2 custom-scrollbar">
                   {classeDetalhes.skills.filter(s => s.isAdvanced).map(skill => (
                     <div key={skill.id} onClick={() => setSkillAvancadaParaTrocar(skill)} className={`p-3 rounded-lg border cursor-pointer transition-all ${skillAvancadaParaTrocar?.id === skill.id ? 'bg-amber-900/40 border-amber-400 scale-[1.02]' : 'bg-slate-900 border-slate-700 hover:border-slate-500'}`}>
                       <div className="flex justify-between items-center mb-1"><span className="font-bold text-slate-200">{skill.name}</span><span className={`text-[9px] px-2 py-0.5 rounded border uppercase font-bold tracking-wider ${getSkillColor(skill.type)}`}>{skill.type}</span></div>
                       <p className="text-xs text-slate-400 leading-relaxed">{skill.description}</p>
                     </div>
                   ))}
                 </div>
               </div>
               <div className="flex items-center justify-center">
                 <button onClick={confirmarTrocaEvolucao} disabled={!skillAvancadaParaTrocar || !skillEquipadaParaRemover} className={`w-16 h-16 rounded-full flex items-center justify-center font-bold text-xl transition-all shadow-xl ${skillAvancadaParaTrocar && skillEquipadaParaRemover ? 'bg-amber-500 text-slate-900 hover:scale-110' : 'bg-slate-800 text-slate-600 border border-slate-700 cursor-not-allowed'}`}>⇄</button>
               </div>
               <div className="flex-1 bg-slate-950/80 p-6 rounded-xl border border-slate-700">
                 <h3 className="text-blue-400 font-bold mb-4 uppercase tracking-widest border-b border-slate-800 pb-2">Mochila Atual</h3>
                 <div className="space-y-3">
                   {habilidadesEquipadas.map(skill => (
                     <div key={skill.id} onClick={() => setSkillEquipadaParaRemover(skill)} className={`p-3 rounded-lg border cursor-pointer transition-all ${skillEquipadaParaRemover?.id === skill.id ? 'bg-blue-900/40 border-blue-400 scale-[1.02]' : 'bg-slate-900 border-slate-700 hover:border-slate-500'}`}>
                       <div className="flex justify-between items-center mb-1"><span className="font-bold text-slate-200">{skill.name}</span></div>
                       <p className="text-xs text-slate-400 line-clamp-2">{skill.description}</p>
                     </div>
                   ))}
                 </div>
               </div>
             </div>
          ) : (
            <div className="h-80 flex flex-col items-center justify-center bg-slate-950/80 rounded-xl border border-slate-700">
               <div className="animate-spin text-5xl mb-6">⚙️</div>
               <h3 className="text-2xl text-amber-400 font-bold tracking-widest uppercase">Aguardando a Equipa...</h3>
            </div>
          )}
          <div className="mt-6 flex items-center justify-between border-t border-slate-700 pt-4">
            <div className="flex gap-4">
              {jogadoresNoLobby.map(p => (
                <div key={p.id} className={`text-xs px-3 py-1 rounded-full border ${p.prontoEvolucao ? 'bg-green-900/50 border-green-500 text-green-400' : 'bg-slate-800 border-slate-600 text-slate-400'}`}>{p.nome} {p.prontoEvolucao ? '✓' : '...'}</div>
              ))}
            </div>
            {!estouProntoEvolucao && <button onClick={handleProntoEvolucao} className="bg-green-600 hover:bg-green-500 text-white font-bold py-3 px-8 rounded-lg transition-all uppercase tracking-widest shadow-[0_0_15px_rgba(22,163,74,0.4)]">Confirmar Evolução</button>}
          </div>
        </div>
      )}

      {/* --- CAMPO DE BATALHA --- */}
      {faseJogo === 'batalha' && boss && (
        <div className="w-full flex-1 flex flex-col max-w-6xl mx-auto overflow-hidden relative">
          
          <div className="bg-slate-900/90 backdrop-blur-sm border border-slate-700 p-2 text-center shadow-lg z-10 relative rounded-b-xl w-3/4 mx-auto mt-2 sm:mt-4">
            {habilidadePreparada ? (
              <p className="font-mono text-sm uppercase tracking-widest text-green-400 font-bold animate-pulse">
                🎯 Clica num aliado para usar {habilidadePreparada.name}!
              </p>
            ) : (
              <p className={`font-mono text-sm uppercase tracking-widest animate-pulse ${mensagemCombate.includes('⚠️') || mensagemCombate.includes('💀') ? 'text-red-400 font-bold drop-shadow-[0_0_8px_rgba(239,68,68,0.8)]' : 'text-amber-400'}`}>
                {mensagemCombate}
              </p>
            )}
          </div>

          <div className="flex-1 flex flex-col items-center justify-center relative z-0">
             <div className="absolute w-96 h-96 bg-red-900/10 rounded-full blur-3xl animate-pulse -z-10"></div>
             
             {/* IMAGEM DO BOSS (Ajustada para nunca rebentar o ecrã: max-h-[30vh]) */}
             <img 
                 src={`/bosses/${boss.id}.jpg`} 
                 onError={(e) => { e.currentTarget.src = `https://ui-avatars.com/api/?name=${boss.nome.replace(' ', '+')}&background=450a0a&color=fca5a5&bold=true&size=512`; }}
                 alt={boss.nome} 
                 className={`relative z-0 w-full max-w-md h-[25vh] min-h-[120px] object-contain rounded-xl drop-shadow-[0_0_30px_rgba(220,38,38,0.3)] transition-all duration-500 ${boss.hpAtual <= 0 ? 'grayscale opacity-30 blur-sm' : ''}`}
             />

             <h2 className={`text-4xl sm:text-5xl font-bold font-serif mt-2 mb-2 tracking-widest relative z-10 drop-shadow-[0_0_20px_rgba(239,68,68,0.9)] ${boss.hpAtual <= 0 ? 'text-gray-500 line-through' : 'text-red-500'}`}>
               {boss.nome}
             </h2>
             
             <div className="w-3/4 max-w-lg bg-slate-950 h-5 rounded-full border-2 border-slate-700 overflow-hidden relative shadow-[0_0_20px_rgba(0,0,0,0.8)] z-10">
                <div className="bg-gradient-to-r from-red-800 to-red-500 h-full transition-all duration-500 ease-out flex items-center justify-end pr-2" style={{ width: `${bossHpPercent}%` }}></div>
             </div>
             <p className={`font-bold text-base mt-1 z-10 ${boss.hpAtual <= 0 ? 'text-gray-600' : 'text-red-300'}`}>
               {boss.hpAtual} / {boss.hpMax} HP
             </p>
          </div>

          <div className="bg-slate-900/95 backdrop-blur-md p-3 pb-4 sm:p-5 flex flex-wrap gap-3 sm:gap-4 justify-center items-end border-t border-slate-600 shadow-[0_-20px_50px_rgba(0,0,0,0.8)] z-20 rounded-t-2xl">
            {jogadoresNoLobby.map((jogador: any, index: number) => {
              const classeDoJogador = GAME_CLASSES.find(c => c.id === jogador.classeId);
              const eMinhaFicha = jogador.id === socket.id;
              const eMeuTurno = jogador.id === jogadorDaVezId;
              const isMorto = jogador.hpAtual <= 0; 
              const playerHpPercent = jogador.hpMax > 0 ? Math.max((jogador.hpAtual / jogador.hpMax) * 100, 0) : 0;
              const fichaClicavel = habilidadePreparada !== null && !isMorto;

              return (
                <div 
                  key={index} 
                  onClick={() => fichaClicavel ? handleClicarAlvo(jogador.id) : null}
                  className={`w-[13.5rem] bg-slate-800/90 border-2 rounded-xl p-3 flex flex-col shadow-xl transition-all duration-300 relative overflow-hidden
                    ${isMorto ? 'opacity-40 grayscale border-slate-800' : ''}
                    ${eMeuTurno && !fichaClicavel && !isMorto ? 'border-amber-400 transform -translate-y-2 shadow-[0_15px_30px_rgba(251,191,36,0.2)] bg-slate-800' : 'border-slate-600'}
                    ${fichaClicavel ? 'cursor-pointer hover:bg-green-900/40 border-green-500 ring-2 ring-green-500/50 animate-pulse' : ''}
                  `}
                >
                   {eMeuTurno && !fichaClicavel && !isMorto && <div className="text-center text-[10px] font-bold text-amber-400 mb-1 animate-bounce relative z-10">A TUA VEZ</div>}
                   {fichaClicavel && <div className="text-center text-[10px] font-bold text-green-400 mb-1 relative z-10">ALVO</div>}

                   <div className="flex justify-center mb-1.5 relative z-10">
                     <img 
                       src={`/avatars/${jogador.classeId}.jpg`} 
                       onError={(e) => { e.currentTarget.src = `https://ui-avatars.com/api/?name=${classeDoJogador?.name || 'H'}&background=0f172a&color=fbbf24&bold=true`; }}
                       className={`w-12 h-12 rounded-md border-2 object-cover bg-slate-900 shadow-md ${isMorto ? 'border-red-900' : eMeuTurno ? 'border-amber-400' : 'border-slate-500'}`} 
                       alt="Hero" 
                     />
                   </div>

                   <p className={`font-bold truncate text-center mb-0.5 text-base relative z-10 ${isMorto ? 'text-slate-500 line-through' : 'text-slate-100'}`}>{jogador.nome}</p>
                   <p className="text-[9px] text-slate-400 text-center mb-1.5 uppercase tracking-widest relative z-10">{classeDoJogador?.name}</p>
                   
                   <div className="w-full bg-slate-950 h-2 rounded-full mb-1 overflow-hidden relative border border-slate-700 shadow-inner z-10">
                     <div className={`h-full transition-all duration-500 ${isMorto ? 'bg-red-900' : 'bg-gradient-to-r from-green-600 to-green-400'}`} style={{ width: `${playerHpPercent}%` }}></div>
                   </div>
                   <p className={`text-[9px] text-right font-extrabold mb-2 relative z-10 ${isMorto ? 'text-red-600' : 'text-slate-300'}`}>
                     {jogador.hpAtual} / {jogador.hpMax} HP
                   </p>

                   {eMinhaFicha && !isMorto ? (
                     eMeuTurno ? (
                       <div className="mt-auto flex flex-col gap-1 relative z-10">
                         <div className="grid grid-cols-2 gap-1">
                           {habilidadesEquipadas.map(skill => {
                             const isSelecionada = habilidadePreparada?.id === skill.id;
                             return (
                               <button
                                 key={skill.id}
                                 onClick={(e: any) => { e.stopPropagation(); handleClicarHabilidade(skill); }}
                                 onMouseEnter={() => setHabilidadeHover(skill)}
                                 onMouseLeave={() => setHabilidadeHover(null)}
                                 className={`text-[8.5px] font-bold py-1.5 px-1 rounded transition-all uppercase tracking-wider border shadow-sm overflow-hidden truncate
                                   ${isSelecionada ? 'bg-green-600 text-white border-green-400 shadow-[0_0_10px_rgba(34,197,94,0.6)] transform scale-105' : 'bg-slate-700 hover:bg-slate-600 text-slate-200 border-slate-500 hover:border-amber-400'}
                                 `}
                               >
                                 {isSelecionada ? 'CANCELAR' : skill.name}
                               </button>
                             )
                           })}
                         </div>
                       </div>
                     ) : (
                       <div className="mt-auto flex items-center justify-center h-8 bg-slate-900/60 rounded border border-slate-700/50 relative z-10">
                         <span className="text-[9px] text-slate-500 font-bold uppercase tracking-widest flex items-center gap-1.5">
                           <span className="w-1 h-1 rounded-full bg-amber-500/50 animate-pulse"></span> Espera
                         </span>
                       </div>
                     )
                   ) : (
                     <div className="mt-auto flex items-center justify-center h-8 relative z-10">
                       <span className={`text-[9px] font-bold tracking-widest ${isMorto ? 'text-red-600/50 uppercase' : 'text-slate-600/50 uppercase'}`}>
                         {isMorto ? 'Morto' : 'Aliado'}
                       </span>
                     </div>
                   )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* --- ECRÃ: FIM DE JOGO --- */}
      {faseJogo === 'fim' && (
        <div className="bg-slate-900/95 backdrop-blur-xl p-10 md:p-16 rounded-3xl shadow-[0_0_100px_rgba(0,0,0,0.9)] border border-slate-700 max-w-2xl w-full text-center relative z-50">
           {mensagemCombate.includes('VITÓRIA') ? (
              <>
                <h2 className="text-5xl md:text-6xl font-extrabold text-yellow-400 font-serif mb-4 drop-shadow-[0_0_30px_rgba(250,204,21,0.6)] tracking-widest uppercase">Vitória Épica!</h2>
                <p className="text-xl text-slate-300 mb-10 leading-relaxed">A masmorra foi purificada. Vocês são verdadeiras lendas!</p>
              </>
           ) : (
              <>
                <h2 className="text-5xl md:text-6xl font-extrabold text-red-600 font-serif mb-4 drop-shadow-[0_0_30px_rgba(220,38,38,0.6)] tracking-widest uppercase">Game Over</h2>
                <p className="text-xl text-slate-400 mb-10 leading-relaxed">A escuridão engoliu os heróis. Tentar novamente?</p>
              </>
           )}
           <button onClick={handleVoltarLobby} className="px-10 py-5 bg-gradient-to-r from-slate-800 to-slate-900 hover:from-slate-700 hover:to-slate-800 text-slate-200 font-extrabold rounded-xl uppercase tracking-widest border border-slate-600 hover:border-amber-500 transition-all shadow-xl hover:shadow-[0_0_25px_rgba(245,158,11,0.3)] transform hover:-translate-y-1">
             Escolher Novos Heróis
           </button>
        </div>
      )}

    </main>
  );
}