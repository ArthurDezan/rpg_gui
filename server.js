// server.js
const { createServer } = require('http');
const { parse } = require('url');
const next = require('next');
const { Server } = require('socket.io');

const dev = process.env.NODE_ENV !== 'production';
const hostname = '0.0.0.0'; 
const port = 3000;

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

let playersInLobby = [];
let turnoAtualIndex = 0;

const LISTA_DE_BOSSES = [
  { id: 'boss_1', nome: "Guardião de Pedra", hpMax: 1000, habilidades: [{ nome: 'Soco Sísmico', dano: 40, texto: 'deu um soco devastador em' }, { nome: 'Chuva de Pedregulhos', dano: 25, texto: 'fez chover pedras em' }] },
  { id: 'boss_2', nome: "Lich das Sombras", hpMax: 1200, habilidades: [{ nome: 'Raio de Gelo', dano: 45, texto: 'congelou a alma de' }, { nome: 'Dreno de Vida', dano: 60, texto: 'sugou a energia vital de' }] },
  { id: 'boss_3', nome: "Dragão de Magma", hpMax: 1500, habilidades: [{ nome: 'Sopro Infernal', dano: 70, texto: 'incinerou' }, { nome: 'Cauda Esmagadora', dano: 40, texto: 'esmagou os ossos de' }] },
  { id: 'boss_4', nome: "Leviatã do Abismo", hpMax: 1800, habilidades: [{ nome: 'Tsunami Devastador', dano: 80, texto: 'afogou' }, { nome: 'Mordida das Profundezas', dano: 55, texto: 'dilacerou' }] },
  { id: 'boss_5', nome: "O Rei Demónio", hpMax: 2500, habilidades: [{ nome: 'Apocalipse', dano: 100, texto: 'lançou o caos absoluto sobre' }, { nome: 'Lâmina do Vazio', dano: 65, texto: 'cortou a existência de' }] }
];

let bossAtual = null;
let indiceBossAtual = 0;

app.prepare().then(() => {
  const httpServer = createServer((req, res) => {
    const parsedUrl = parse(req.url, true);
    handle(req, res, parsedUrl); 
  });

  const io = new Server(httpServer, { cors: { origin: "*" } });

  io.on('connection', (socket) => {
    console.log(`🟢 Jogador conectou-se! ID: ${socket.id}`);

    socket.on('entrar_lobby', (dadosDoJogador) => {
      const novoJogador = {
        id: socket.id,
        nome: dadosDoJogador.nome,
        classeId: dadosDoJogador.classeId,
        hpMax: dadosDoJogador.hpMax,
        hpAtual: dadosDoJogador.hpMax,
        prontoEvolucao: false,
        // STATUS DOS JOGADORES (Buffs/Debuffs)
        status: { 
          invisivel: 0, provocou: 0, escudo: 0, imunidade: 0,
          esquiva: 0, regeneracao: 0, imortal: 0,
          silenciado: 0, dormindo: 0, stun: 0, ataqueBuff: 0, defesaBuff: 0
        }
      };
      playersInLobby.push(novoJogador);
      io.emit('atualizar_lobby', playersInLobby);
    });

    socket.on('iniciar_batalha', () => {
      indiceBossAtual = 0;
      const bossBase = LISTA_DE_BOSSES[indiceBossAtual];
      const quantidadeJogadores = Math.max(1, playersInLobby.length);
      const hpAjustado = Math.floor((bossBase.hpMax / 4) * quantidadeJogadores);
      
      bossAtual = { 
        ...bossBase, hpMax: hpAjustado, hpAtual: hpAjustado,
        // STATUS DO BOSS
        status: { queimadura: 0, sangramento: 0, stun: 0, dormindo: 0, ataqueDebuff: 0, defesaDebuff: 0, cegueira: 0, marcado: 0 }
      };
      
      playersInLobby.forEach(p => {
        p.hpAtual = p.hpMax; p.prontoEvolucao = false;
        p.status = { invisivel: 0, provocou: 0, escudo: 0, imunidade: 0, esquiva: 0, regeneracao: 0, imortal: 0, silenciado: 0, dormindo: 0, stun: 0, ataqueBuff: 0, defesaBuff: 0 };
      });
      turnoAtualIndex = -1; 
      
      io.emit('batalha_iniciada', bossAtual); 
      io.emit('atualizar_lobby', playersInLobby);
      io.emit('mensagem_combate', 'A batalha começou. Preparem-se!');
      passarTurno(io);
    });

    socket.on('voltar_lobby', () => {
      playersInLobby = []; 
      io.emit('atualizar_lobby', playersInLobby);
      io.emit('jogo_reiniciado'); 
    });

    socket.on('usar_habilidade', (dadosDaAcao) => {
      if (playersInLobby.length === 0 || !bossAtual || bossAtual.hpAtual <= 0) return;
      const jogadorAtual = playersInLobby[turnoAtualIndex];
      if (socket.id !== jogadorAtual.id || jogadorAtual.hpAtual <= 0) return; 

      const habilidade = dadosDaAcao.habilidade;
      const alvoId = dadosDaAcao.alvoId; 
      let mensagem = "";
      let efeitoAplicado = true; 
      const amigoAlvo = playersInLobby.find(p => p.id === alvoId);

      // Verifica impedimentos
      if (jogadorAtual.status.silenciado > 0 && habilidade.type !== 'dano') {
        io.emit('mensagem_combate', `🤐 ${jogadorAtual.nome} está silenciado e não conseguiu usar a magia!`);
        passarTurno(io); return;
      }

      // Função Auxiliar de Dano (Verifica Escudos do Boss e Buffs)
      const causarDanoBoss = (danoBase) => {
        let danoFinal = danoBase;
        if (jogadorAtual.status.ataqueBuff > 0) danoFinal = Math.floor(danoFinal * 1.5);
        if (bossAtual.status.defesaDebuff > 0) danoFinal = Math.floor(danoFinal * 1.3);
        if (bossAtual.status.marcado > 0) danoFinal = Math.floor(danoFinal * 1.2);
        bossAtual.hpAtual -= danoFinal;
        return danoFinal;
      };

      // Função Auxiliar de Cura
      const curar = (alvo, valor) => {
        if (!alvo || alvo.hpAtual <= 0) return 0;
        let curaReal = valor;
        alvo.hpAtual += curaReal;
        if (alvo.hpAtual > alvo.hpMax) alvo.hpAtual = alvo.hpMax;
        return curaReal;
      };

      // ==========================================================
      // DICIONÁRIO DE MAGIAS: TODAS AS 90 HABILIDADES
      // ==========================================================
      switch (habilidade.name) {
        
        /* --- 1. PALADINO --- */
        case 'Golpe de Fé':
          const dmgF = causarDanoBoss(30);
          let ferido = playersInLobby[0];
          playersInLobby.forEach(p => { if (p.hpAtual > 0 && p.hpAtual < ferido.hpAtual) ferido = p; });
          curar(ferido, Math.max(5, Math.floor(dmgF * 0.1)));
          mensagem = `🛡️ Golpe de Fé causou ${dmgF} dano e curou ${ferido.nome}!`; break;
        case 'Provocar': jogadorAtual.status.provocou = 2; mensagem = `🛡️ ${jogadorAtual.nome} Provocou o Boss!`; break;
        case 'Escudo Arcano': jogadorAtual.status.escudo = 50; mensagem = `🛡️ ${jogadorAtual.nome} ergueu um Escudo de 50 HP!`; break;
        case 'Aura de Retribuição': jogadorAtual.status.escudo = 20; mensagem = `🛡️ Aura ativada! (Pequeno escudo aplicado)`; break; // Simplificado
        case 'Intervenção Divina': if(amigoAlvo){ amigoAlvo.status.imortal = 1; mensagem = `✨ Intervenção! ${amigoAlvo.nome} não pode morrer neste turno!`; } break;
        case 'Julgamento': causarDanoBoss(45); bossAtual.status.defesaDebuff = 2; mensagem = `⚔️ Julgamento! 45 de dano e a Defesa do Boss caiu!`; break;
        case 'Bastião Imóvel': jogadorAtual.status.imunidade = 3; mensagem = `🛡️ Bastião! ${jogadorAtual.nome} está imune a debuffs!`; break;
        case 'Consagração': playersInLobby.forEach(p => curar(p, 20)); mensagem = `✨ Consagração! Toda a equipa curou 20 HP!`; break;
        case 'Mártir': jogadorAtual.status.provocou = 3; jogadorAtual.status.escudo = 100; mensagem = `🛡️ Mártir! ${jogadorAtual.nome} puxou a fúria e ganhou 100 de Escudo!`; break;

        /* --- 2. DUELISTA --- */
        case 'Estocada Rápida': causarDanoBoss(45); mensagem = `⚔️ Estocada causou 45 de dano limpo!`; break;
        case 'Postura Fluida': jogadorAtual.status.esquiva = 2; mensagem = `💨 ${jogadorAtual.nome} entrou em Postura Fluida (Esquiva alta)!`; break;
        case 'Riposte': jogadorAtual.status.esquiva = 1; causarDanoBoss(30); mensagem = `⚔️ Riposte rápido causou 30 de dano!`; break;
        case 'Desafio': bossAtual.status.marcado = 3; causarDanoBoss(25); mensagem = `⚔️ O Boss foi Marcado pelo Duelista! Receberá mais dano!`; break;
        case 'Dança das Lâminas': causarDanoBoss(60); bossAtual.status.sangramento = 2; mensagem = `⚔️ Dança das Lâminas! 60 de dano e Boss a sangrar!`; break;
        case 'Ponto Vital': if(Math.random() > 0.4) { causarDanoBoss(90); mensagem = `💥 Ponto Vital! 90 de Dano Crítico!`; } else { mensagem = `💨 Ponto Vital falhou!`; } break;
        case 'Finta': bossAtual.status.ataqueDebuff = 1; mensagem = `💨 Finta! O próximo ataque do Boss será fraco!`; break;
        case 'Passo de Vento': jogadorAtual.status.esquiva = 10; mensagem = `💨 Passo de Vento! Esquiva garantida!`; break;
        case 'Combo Infinito': causarDanoBoss(50); jogadorAtual.status.ataqueBuff = 1; mensagem = `⚔️ Combo Infinito! 50 de dano e ganhou bónus de ataque!`; break;

        /* --- 3. PIROMANTE --- */
        case 'Bola de Fogo': causarDanoBoss(45); if(Math.random() > 0.5) bossAtual.status.queimadura = 2; mensagem = `🔥 Bola de Fogo! (45 Dano)`; break;
        case 'Combustão': let dmgC = 50; if(bossAtual.status.queimadura > 0) { dmgC = 100; bossAtual.status.queimadura = 0; } causarDanoBoss(dmgC); mensagem = `💥 Combustão explodiu por ${dmgC} de dano!`; break;
        case 'Manto de Chamas': jogadorAtual.status.escudo = 30; mensagem = `🔥 Manto de Chamas protege o Piromante!`; break;
        case 'Incendiar': bossAtual.status.queimadura = 4; causarDanoBoss(20); mensagem = `🔥 O Boss está a arder intensamente (Queimadura)!`; break;
        case 'Chuva de Meteoros': causarDanoBoss(120); jogadorAtual.status.stun = 1; mensagem = `☄️ Meteoros causaram 120 de dano! Mas o Piromante precisa de descansar.`; break;
        case 'Inferno': bossAtual.status.defesaDebuff = 3; bossAtual.status.queimadura = 2; mensagem = `🔥 Inferno derreteu a defesa do Boss!`; break;
        case 'Fênix': curar(jogadorAtual, 50); jogadorAtual.status.imortal = 1; mensagem = `🔥 Fênix! Vida recuperada e imortal este turno!`; break;
        case 'Lança de Magma': causarDanoBoss(80); mensagem = `🔥 Lança de Magma perfurou o Boss por 80 de dano!`; break;
        case 'Poder Instável': jogadorAtual.status.ataqueBuff = 3; bossAtual.status.queimadura = 3; jogadorAtual.hpAtual -= 20; mensagem = `🔥 Poder Instável! Mais dano, mas perdeu 20 HP!`; break;

        /* --- 4. TECNOMANTE --- */
        case 'Drone de Choque': causarDanoBoss(30); if(Math.random() > 0.6) bossAtual.status.stun = 1; mensagem = `🤖 Drone deu 30 dano (Chance de Paralisar)!`; break;
        case 'Injeção de Adrenalina': if(amigoAlvo) { amigoAlvo.status.ataqueBuff = 2; mensagem = `💉 ${amigoAlvo.nome} recebeu Adrenalina (Mais Dano)!`; } break;
        case 'Escudo de Energia': playersInLobby.forEach(p => p.status.escudo += 25); mensagem = `🛡️ Escudo de Energia (+25) em todos!`; break;
        case 'Pulso Eletromagnético': causarDanoBoss(40); bossAtual.status.ataqueDebuff = 2; mensagem = `⚡ PEM causou 40 dano e enfraqueceu o Boss!`; break;
        case 'Torreta Sentinela': bossAtual.status.sangramento = 3; mensagem = `🤖 Torreta ativa! O Boss vai levar tiro todos os turnos!`; break; // Usa sangramento como DoT
        case 'Hackear Sistema': bossAtual.status.stun = 1; causarDanoBoss(40); mensagem = `💻 Hack ativou as defesas do Boss contra ele mesmo!`; break;
        case 'Nano-Reparo': if(amigoAlvo) { amigoAlvo.status.regeneracao = 4; mensagem = `⚙️ Nano-robôs a curar ${amigoAlvo.nome} ao longo do tempo!`; } break;
        case 'Campo Gravitacional': bossAtual.status.cegueira = 2; mensagem = `🌌 Gravidade puxou o Boss, ele vai falhar os ataques (Cego)!`; break;
        case 'Bomba de Fótons': bossAtual.status.cegueira = 3; causarDanoBoss(20); mensagem = `💥 Fótons cegaram o Boss por 3 turnos!`; break;

        /* --- 5. DRUIDA --- */
        case 'Forma de Urso': jogadorAtual.status.escudo = 80; jogadorAtual.status.provocou = 1; mensagem = `🐻 Forma de Urso! Ganhou 80 de Escudo e provocou!`; break;
        case 'Forma de Felino': jogadorAtual.status.ataqueBuff = 2; jogadorAtual.status.esquiva = 1; mensagem = `🐆 Forma de Felino! Mais ataque e esquiva!`; break;
        case 'Raízes Entrelaçadas': bossAtual.status.stun = 1; mensagem = `🌿 Raízes prenderam o Boss! Ele perde um turno!`; break;
        case 'Semente da Vida': if(amigoAlvo){ curar(amigoAlvo, 20); amigoAlvo.status.regeneracao = 2; mensagem = `🌱 Semente curou e vai regenerar ${amigoAlvo.nome}!`; } break;
        case 'Forma de Águia': jogadorAtual.status.esquiva = 3; causarDanoBoss(30); mensagem = `🦅 Águia ataca dos céus (30 dano + Esquiva)!`; break;
        case 'Ira da Natureza': causarDanoBoss(Math.floor(jogadorAtual.hpMax * 0.4)); mensagem = `⚡ Ira da Natureza chamou um raio devastador!`; break;
        case 'Comunhão Selvagem': bossAtual.status.sangramento = 3; causarDanoBoss(20); mensagem = `🐺 Lobos atacam! Boss a sangrar!`; break;
        case 'Pólen Sonífero': bossAtual.status.dormindo = 2; mensagem = `🌸 O Boss adormeceu com o Pólen!`; break;
        case 'Simbiose': curar(jogadorAtual, 40); if(amigoAlvo) curar(amigoAlvo, 40); mensagem = `🌿 Simbiose curou o Druida e o Aliado em 40 HP!`; break;

        /* --- 6. ASSASSINO DE SOMBRAS --- */
        case 'Apunhalada': const dmgA = (bossAtual.hpAtual > (bossAtual.hpMax*0.8) || jogadorAtual.status.invisivel>0) ? 80 : 30; causarDanoBoss(dmgA); jogadorAtual.status.invisivel=0; mensagem=`🗡️ Apunhalada (${dmgA} dano)!`; break;
        case 'Ocultar-se': jogadorAtual.status.invisivel = 2; mensagem = `🌫️ Assassino sumiu nas sombras!`; break;
        case 'Adaga Envenenada': causarDanoBoss(20); bossAtual.status.queimadura = 3; bossAtual.status.ataqueDebuff = 2; mensagem = `🗡️ Boss envenenado (DoT e Ataque Reduzido)!`; break; // Usa queimadura como veneno
        case 'Passo Fantasma': jogadorAtual.status.ataqueBuff = 2; jogadorAtual.status.invisivel = 1; mensagem = `👻 Passo Fantasma! Invisível e Dano letal no próximo turno!`; break;
        case 'Lâmina do Destino': if(bossAtual.hpAtual < (bossAtual.hpMax*0.15)) causarDanoBoss(9999); else causarDanoBoss(20); mensagem = `💀 Lâmina do Destino tentou uma execução!`; break;
        case 'Bombas de Fumaça': playersInLobby.forEach(p => p.status.esquiva = 1); mensagem = `🌫️ Fumaça! A equipa ganhou Esquiva!`; break;
        case 'Sombra Dupla': causarDanoBoss(40); causarDanoBoss(40); mensagem = `👥 Sombra Dupla atingiu duas vezes (80 total)!`; break;
        case 'Execução': causarDanoBoss(100); jogadorAtual.status.invisivel = 1; mensagem = `💀 Execução causou 100 de dano! Assassino furtivo!`; break;
        case 'Corte de Garganta': causarDanoBoss(30); bossAtual.status.silenciado = 2; mensagem = `🗡️ Corte de Garganta! Boss não pode usar magias (Silêncio)!`; break;

        /* --- 7. ORÁCULO --- */
        case 'Visão do Futuro': bossAtual.status.cegueira = 1; playersInLobby.forEach(p => p.status.esquiva = 1); mensagem = `👁️ Visão do Futuro! Toda a equipa está preparada para esquivar!`; break;
        case 'Prece de Luz': if(amigoAlvo) { curar(amigoAlvo, 50); mensagem = `✨ Prece de Luz curou 50 HP de ${amigoAlvo.nome}!`; } break;
        case 'Acelerar': if(amigoAlvo) { amigoAlvo.status.ataqueBuff = 1; amigoAlvo.status.escudo = 20; mensagem = `⏳ O Tempo de ${amigoAlvo.nome} acelerou!`; } break;
        case 'Bênção de Proteção': if(amigoAlvo) { amigoAlvo.status.escudo = 60; mensagem = `🛡️ Bênção de Proteção em ${amigoAlvo.nome}! (+60 Escudo)`; } break;
        case 'Rebobinar': if(amigoAlvo) { curar(amigoAlvo, 80); mensagem = `⏪ O tempo de ${amigoAlvo.nome} foi rebobinado (+80 HP)!`; } break;
        case 'Paralisia Temporal': bossAtual.status.stun = 2; mensagem = `⏳ O TEMPO PAROU! O Boss perde 2 turnos!`; break;
        case 'Ressurreição': if(amigoAlvo && amigoAlvo.hpAtual <= 0) { amigoAlvo.hpAtual = amigoAlvo.hpMax/2; mensagem = `👼 MILAGRE! ${amigoAlvo.nome} ressuscitou!`; } else { mensagem = `👼 O alvo já está vivo!`; } break;
        case 'Clarividência': playersInLobby.forEach(p => p.status.ataqueBuff = 2); mensagem = `👁️ Clarividência aumentou a precisão e dano de todos!`; break;
        case 'Destino Selado': bossAtual.status.marcado = 3; causarDanoBoss(30); mensagem = `⏳ O Destino do Boss está selado (Marcado para mais dano)!`; break;

        /* --- 8. BÁRBARO DE SANGUE --- */
        case 'Golpe Temerário': causarDanoBoss(70); jogadorAtual.hpAtual -= 10; mensagem = `🪓 Golpe Temerário! Muito dano, mas perdeu 10 HP!`; break;
        case 'Rugido de Guerra': bossAtual.status.ataqueDebuff = 3; mensagem = `🦁 RUGIDO! O Ataque do Boss foi reduzido!`; break;
        case 'Sede de Sangue': causarDanoBoss(40); curar(jogadorAtual, 20); mensagem = `🩸 O Bárbaro atacou e sugou 20 HP!`; break;
        case 'Frenesi': jogadorAtual.status.ataqueBuff = 3; jogadorAtual.hpAtual -= 15; mensagem = `😡 FRENESI! Dano massivo ativado, perdeu vida!`; break;
        case 'Redemoinho de Aço': causarDanoBoss(60); mensagem = `🌪️ Redemoinho de Aço rasgou o Boss!`; break;
        case 'Pancada Esmagadora': causarDanoBoss(50); bossAtual.status.stun = 1; bossAtual.status.defesaDebuff = 2; mensagem = `🪓 Pancada atordoou o Boss e partiu-lhe a armadura!`; break;
        case 'Imortalidade Indomável': jogadorAtual.status.imortal = 2; mensagem = `🔥 Bárbaro recusa-se a morrer! Imortal por 2 turnos!`; break;
        case 'Arremesso de Machado': causarDanoBoss(40); bossAtual.status.sangramento = 3; mensagem = `🪓 Machado cravou-se! Boss a sangrar!`; break;
        case 'Sacrifício Final': const sac = Math.floor(jogadorAtual.hpAtual/2); jogadorAtual.hpAtual -= sac; causarDanoBoss(sac * 3); mensagem = `🩸 SACRIFÍCIO! Dano brutal de ${sac*3}!`; break;

        /* --- 9. INQUISIDOR --- */
        case 'Silêncio': bossAtual.status.silenciado = 2; causarDanoBoss(20); mensagem = `🤐 Inquisidor Silenciou o Boss (Sem habilidades mágicas)!`; break;
        case 'Queima de Mana': causarDanoBoss(65); mensagem = `🔥 Queima de Mana explodiu a energia do Boss (65 Dano)!`; break;
        case 'Correntes da Ordem': bossAtual.status.stun = 1; causarDanoBoss(30); mensagem = `⛓️ Correntes prenderam o Boss!`; break;
        case 'Purificar': if(amigoAlvo) { curar(amigoAlvo, 30); amigoAlvo.status.stun=0; amigoAlvo.status.silenciado=0; mensagem = `✨ ${amigoAlvo.nome} foi purificado de debuffs!`; } break;
        case 'Excomunhão': causarDanoBoss(80); bossAtual.status.ataqueDebuff = 1; mensagem = `⚖️ Excomunhão rasgou a alma do Boss!`; break;
        case 'Martelo da Justiça': causarDanoBoss(50); curar(jogadorAtual, 20); mensagem = `🔨 Martelo da Justiça causou dano e curou o Inquisidor!`; break;
        case 'Aura de Pureza': playersInLobby.forEach(p => p.status.imunidade = 2); mensagem = `✨ Aura de Pureza! Equipa imune a debuffs por 2 turnos!`; break;
        case 'Veredito': causarDanoBoss(90); mensagem = `⚖️ VEREDITO CULPADO! 90 de Dano!`; break;
        case 'Interrogatório': bossAtual.status.defesaDebuff = 4; mensagem = `👁️ Fraquezas expostas! A defesa do Boss foi destruída!`; break;

        /* --- 10. ALQUIMISTA --- */
        case 'Frasco Ácido': bossAtual.status.defesaDebuff = 3; bossAtual.status.queimadura = 2; causarDanoBoss(20); mensagem = `🧪 Ácido derreteu a armadura do Boss!`; break;
        case 'Mistura Curativa': if(amigoAlvo){ curar(amigoAlvo, 40); amigoAlvo.status.regeneracao = 3; mensagem = `🧪 ${amigoAlvo.nome} curado e a regenerar!`; } break;
        case 'Bomba de Fumaça': bossAtual.status.cegueira = 3; mensagem = `🌫️ Fumo negro! O Boss vai falhar ataques!`; break;
        case 'Transmutação': causarDanoBoss(30); curar(jogadorAtual, 30); mensagem = `🧪 Alquimista transmutou o ataque em vida!`; break;
        case 'Elixir de Gigante': if(amigoAlvo){ amigoAlvo.status.ataqueBuff=3; amigoAlvo.status.escudo=50; mensagem = `💪 ${amigoAlvo.nome} bebeu o Elixir e ficou GIGANTE!`; } break;
        case 'Gás Sonífero': bossAtual.status.dormindo = 2; mensagem = `💤 O Boss aspirou Gás Sonífero e adormeceu!`; break;
        case 'Catalisador': bossAtual.status.marcado = 4; causarDanoBoss(30); mensagem = `🧪 Catalisador amplifica todos os danos futuros no Boss!`; break;
        case 'Poção de Instabilidade': const dmgP = [30, 70, 110][Math.floor(Math.random()*3)]; causarDanoBoss(dmgP); mensagem = `🧪 BOOM! Poção instável causou ${dmgP} de dano!`; break;
        case 'Pedra Filosofal': playersInLobby.forEach(p => p.status.regeneracao = 3); curar(jogadorAtual, 50); mensagem = `💎 O poder da Pedra curou toda a equipa!`; break;

        default:
          efeitoAplicado = false;
      }

      // MODO DE SEGURANÇA (Se falhar a magia de cima)
      if (!efeitoAplicado) {
        if (habilidade.type === 'dano') { causarDanoBoss(35); mensagem = `⚔️ ${jogadorAtual.nome} usou ${habilidade.name} (35 Dano)!`; }
        else if (habilidade.type === 'cura') { if(amigoAlvo){ curar(amigoAlvo, 30); mensagem = `💚 Curou 30 HP de ${amigoAlvo.nome}!`; } }
        else { mensagem = `✨ ${jogadorAtual.nome} usou ${habilidade.name}!`; }
      }

      if (bossAtual.hpAtual <= 0) bossAtual.hpAtual = 0;
      jogadorAtual.status.invisivel = 0; // Atacar quebra invisibilidade

      io.emit('atualizar_boss', bossAtual);
      io.emit('atualizar_lobby', playersInLobby); 
      io.emit('mensagem_combate', mensagem);

      if (bossAtual.hpAtual <= 0) {
        io.emit('mensagem_combate', `🏆 O ${bossAtual.nome} foi derrotado!`);
        indiceBossAtual++;
        if (indiceBossAtual < LISTA_DE_BOSSES.length) {
          playersInLobby.forEach(p => p.prontoEvolucao = false);
          setTimeout(() => io.emit('iniciar_evolucao'), 2000);
        } else {
          io.emit('mensagem_combate', `🎉 VITÓRIA ÉPICA! O Rei Demónio caiu!`);
          io.emit('atualizar_turno', 'fim');
        }
        return; 
      }
      passarTurno(io);
    });

    socket.on('pronto_evolucao', () => {
      const jogador = playersInLobby.find(p => p.id === socket.id);
      if (jogador) jogador.prontoEvolucao = true;
      io.emit('atualizar_lobby', playersInLobby);

      if (playersInLobby.every(p => p.prontoEvolucao)) {
        const proxBoss = LISTA_DE_BOSSES[indiceBossAtual];
        if (!proxBoss) return;

        const qtJogadores = Math.max(1, playersInLobby.length);
        const hpAjust = Math.floor((proxBoss.hpMax / 4) * qtJogadores);
        bossAtual = { ...proxBoss, hpMax: hpAjust, hpAtual: hpAjust, status: { queimadura:0, sangramento:0, stun:0, dormindo:0, ataqueDebuff:0, defesaDebuff:0, cegueira:0, marcado:0 } };
        
        playersInLobby.forEach(p => {
          p.hpAtual = p.hpMax;
          p.status = { invisivel: 0, provocou: 0, escudo: 0, imunidade: 0, esquiva: 0, regeneracao: 0, imortal: 0, silenciado: 0, dormindo: 0, stun: 0, ataqueBuff: 0, defesaBuff: 0 };
        });
        turnoAtualIndex = -1; 
        
        io.emit('mensagem_combate', `⚠️ Um novo desafio surge: ${bossAtual.nome}!`);
        io.emit('atualizar_boss', bossAtual);
        io.emit('atualizar_lobby', playersInLobby);
        io.emit('batalha_iniciada', bossAtual); 
        passarTurno(io);
      }
    });

    socket.on('disconnect', () => {
      playersInLobby = playersInLobby.filter(player => player.id !== socket.id);
      io.emit('atualizar_lobby', playersInLobby);
    });
  });

  httpServer.listen(port, hostname, () => {
    console.log(`🚀 Servidor a rodar! (http://localhost:${port})`);
  });
});

function processarEfeitos(io) {
  // Efeitos nos jogadores
  playersInLobby.forEach(p => {
    if (p.hpAtual > 0) {
      if (p.status.regeneracao > 0) {
        p.hpAtual += 15; if(p.hpAtual > p.hpMax) p.hpAtual = p.hpMax;
        p.status.regeneracao--;
      }
    }
  });

  // Efeitos no Boss
  if (bossAtual && bossAtual.hpAtual > 0) {
    if (bossAtual.status.queimadura > 0) {
      bossAtual.hpAtual -= 20; bossAtual.status.queimadura--;
    }
    if (bossAtual.status.sangramento > 0) {
      bossAtual.hpAtual -= 25; bossAtual.status.sangramento--;
    }
    if (bossAtual.hpAtual < 0) bossAtual.hpAtual = 0;
  }
}

function passarTurno(io) {
  const vivos = playersInLobby.filter(p => p.hpAtual > 0);
  if (vivos.length === 0) {
    io.emit('mensagem_combate', '💀 GAME OVER! A equipa foi aniquilada.');
    io.emit('atualizar_turno', 'fim');
    return;
  }

  processarEfeitos(io); // Aplica venenos e curas antes de mudar o turno!
  io.emit('atualizar_boss', bossAtual);
  io.emit('atualizar_lobby', playersInLobby);

  // Se o boss morrer de veneno antes do seu turno!
  if (bossAtual.hpAtual <= 0) {
    io.emit('mensagem_combate', `🏆 O veneno abateu o ${bossAtual.nome}!`);
    indiceBossAtual++;
    if (indiceBossAtual < LISTA_DE_BOSSES.length) { setTimeout(() => io.emit('iniciar_evolucao'), 2000); }
    else { io.emit('atualizar_turno', 'fim'); }
    return;
  }

  turnoAtualIndex++;

  if (turnoAtualIndex === playersInLobby.length) {
    io.emit('atualizar_turno', 'boss');
    setTimeout(() => { turnoDoBoss(io); }, 2000);
    return;
  }

  if (turnoAtualIndex > playersInLobby.length) turnoAtualIndex = 0;

  const jogadorVez = playersInLobby[turnoAtualIndex];
  
  if (jogadorVez.hpAtual <= 0 || jogadorVez.status.stun > 0 || jogadorVez.status.dormindo > 0) {
    if (jogadorVez.status.stun > 0) jogadorVez.status.stun--;
    if (jogadorVez.status.dormindo > 0) jogadorVez.status.dormindo--;
    passarTurno(io); // Passa o turno se tiver paralisado ou morto
  } else {
    // Reduz os turnos dos buffs do jogador que vai jogar
    for (let key in jogadorVez.status) {
      if (jogadorVez.status[key] > 0 && key !== 'invisivel') jogadorVez.status[key]--;
    }
    io.emit('atualizar_turno', jogadorVez.id);
  }
}

function turnoDoBoss(io) {
  if (playersInLobby.length === 0 || !bossAtual || bossAtual.hpAtual === 0) return;

  // Reduz os debuffs do boss
  if (bossAtual.status.stun > 0) {
    bossAtual.status.stun--;
    io.emit('mensagem_combate', `⚠️ O Boss está atordoado e não pode atacar!`);
    passarTurno(io); return;
  }
  if (bossAtual.status.dormindo > 0) {
    bossAtual.status.dormindo--;
    io.emit('mensagem_combate', `💤 O Boss continua a dormir profundamente...`);
    passarTurno(io); return;
  }
  for (let key in bossAtual.status) { if (bossAtual.status[key] > 0) bossAtual.status[key]--; }

  let alvosValidos = playersInLobby.filter(p => p.hpAtual > 0);
  if (alvosValidos.length === 0) return;

  const provocadores = alvosValidos.filter(p => p.status.provocou > 0);
  if (provocadores.length > 0) { alvosValidos = provocadores; } 
  else {
    const visiveis = alvosValidos.filter(p => p.status.invisivel === 0);
    if (visiveis.length > 0) alvosValidos = visiveis;
  }

  const alvo = alvosValidos[Math.floor(Math.random() * alvosValidos.length)];
  const habilidade = bossAtual.habilidades[Math.floor(Math.random() * bossAtual.habilidades.length)];

  // O Boss ataca, e acorda se estava a dormir
  bossAtual.status.dormindo = 0; 

  const qtJogadores = Math.max(1, playersInLobby.length);
  let danoAjustado = Math.max(1, Math.floor((habilidade.dano / 4) * qtJogadores));

  if (bossAtual.status.ataqueDebuff > 0) danoAjustado = Math.floor(danoAjustado * 0.6);
  if (bossAtual.status.cegueira > 0 && Math.random() > 0.4) {
    io.emit('mensagem_combate', `💨 O Boss está cego e falhou o ataque contra ${alvo.nome}!`);
    passarTurno(io); return;
  }

  const jogadorOriginal = playersInLobby.find(p => p.id === alvo.id);
  if (jogadorOriginal) {
    // Verifica esquiva do jogador
    if (jogadorOriginal.status.esquiva > 0 && Math.random() > 0.3) {
      io.emit('mensagem_combate', `💨 ${jogadorOriginal.nome} ESQUIVOU-SE graciosamente do ataque do Boss!`);
      jogadorOriginal.status.esquiva = 0; // Perde a esquiva após usar
    } 
    // Verifica escudos
    else if (jogadorOriginal.status.escudo > 0) {
      if (jogadorOriginal.status.escudo >= danoAjustado) {
        jogadorOriginal.status.escudo -= danoAjustado;
        io.emit('mensagem_combate', `🛡️ O Escudo de ${jogadorOriginal.nome} absorveu todo o ataque!`);
      } else {
        const sobra = danoAjustado - jogadorOriginal.status.escudo;
        jogadorOriginal.status.escudo = 0;
        jogadorOriginal.hpAtual -= sobra;
        io.emit('mensagem_combate', `🛡️ O Escudo quebrou! ${jogadorOriginal.nome} levou ${sobra} de dano!`);
      }
    } 
    else {
      jogadorOriginal.hpAtual -= danoAjustado;
      if (jogadorOriginal.hpAtual <= 0 && jogadorOriginal.status.imortal > 0) {
        jogadorOriginal.hpAtual = 1; // Imortalidade salva-o com 1 HP
        io.emit('mensagem_combate', `🔥 ${jogadorOriginal.nome} resistiu à morte com 1 HP (Imortal)!`);
      } else if (jogadorOriginal.hpAtual < 0) {
        jogadorOriginal.hpAtual = 0;
      } else {
        io.emit('mensagem_combate', `⚠️ O ${bossAtual.nome} usou ${habilidade.nome} em ${alvo.nome} causando ${danoAjustado} de dano!`);
      }
    }
  }

  io.emit('atualizar_lobby', playersInLobby);
  passarTurno(io);
}