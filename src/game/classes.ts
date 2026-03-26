// src/game/classes.ts

export type Skill = {
  id: string;
  name: string;
  description: string;
  type: 'dano' | 'cura' | 'suporte' | 'defesa';
  isAdvanced: boolean;
};

export type PlayerClass = {
  id: string;
  name: string;
  role: string;
  characteristics: string;
  baseStats: {
    hp: number;
    defense: number;
    speed: number;
    dodge: number;
  };
  skills: Skill[];
};

export const GAME_CLASSES: PlayerClass[] = [
  // 1. PALADINO
  {
    id: 'paladino',
    name: 'Paladino',
    role: 'Tanque/Suporte',
    characteristics: 'Alta Defesa (DEF) e HP. Baixa Velocidade. Focado em proteger aliados e absorver dano.',
    baseStats: { hp: 150, defense: 25, speed: 5, dodge: 5 },
    skills: [
      { id: 'pal_golpe_fe', name: 'Golpe de Fé', description: 'Dano físico leve que cura o aliado com menos vida em 5% do dano.', type: 'dano', isAdvanced: false },
      { id: 'pal_provocar', name: 'Provocar', description: 'Força todos os inimigos a focarem o Paladino por 2 turnos.', type: 'defesa', isAdvanced: false },
      { id: 'pal_escudo', name: 'Escudo Arcano', description: 'Concede um escudo de absorção baseado na Defesa do Paladino.', type: 'defesa', isAdvanced: false },
      { id: 'pal_aura', name: 'Aura de Retribuição', description: 'Passiva: Inimigos que atacam o Paladino recebem 10% do dano de volta.', type: 'dano', isAdvanced: false },
      { id: 'pal_intervencao', name: 'Intervenção Divina', description: 'Salva um aliado de um golpe fatal (deixa com 1 HP).', type: 'suporte', isAdvanced: true },
      { id: 'pal_julgamento', name: 'Julgamento', description: 'Dano sagrado que reduz a Defesa e Esquiva do alvo.', type: 'dano', isAdvanced: true },
      { id: 'pal_bastiao', name: 'Bastião Imóvel', description: 'Imunidade a status negativos por 3 turnos.', type: 'defesa', isAdvanced: true },
      { id: 'pal_consagracao', name: 'Consagração', description: 'Área no chão que cura o grupo no início de cada turno.', type: 'cura', isAdvanced: true },
      { id: 'pal_martir', name: 'Mártir', description: 'Recebe 50% de todo o dano direcionado aos aliados por 3 turnos.', type: 'defesa', isAdvanced: true },
    ]
  },
  
  // 2. DUELISTA
  {
    id: 'duelista',
    name: 'Duelista',
    role: 'Dano Ágil/Evasão',
    characteristics: 'Alta Esquiva (EVA) e Crítico. Vida Baixa. Especialista em punir inimigos que erram ataques.',
    baseStats: { hp: 80, defense: 8, speed: 20, dodge: 25 },
    skills: [
      { id: 'due_estocada', name: 'Estocada Rápida', description: 'Ataca o inimigo ignorando parte da armadura.', type: 'dano', isAdvanced: false },
      { id: 'due_postura', name: 'Postura Fluida', description: 'Aumenta a chance de Esquiva em 20% no próximo turno.', type: 'defesa', isAdvanced: false },
      { id: 'due_riposte', name: 'Riposte', description: 'Se esquivar de um ataque, contra-ataca o agressor imediatamente.', type: 'dano', isAdvanced: false },
      { id: 'due_desafio', name: 'Desafio', description: 'Bônus de dano contra um alvo marcado, mas recebe mais dano dele.', type: 'dano', isAdvanced: false },
      { id: 'due_danca', name: 'Dança das Lâminas', description: 'Ataca 3 vezes alvos aleatórios, aplicando sangramento.', type: 'dano', isAdvanced: true },
      { id: 'due_ponto', name: 'Ponto Vital', description: 'Grande chance de crítico, mas com precisão reduzida.', type: 'dano', isAdvanced: true },
      { id: 'due_finta', name: 'Finta', description: 'Cancela o próximo turno do inimigo se ele usar habilidade física.', type: 'suporte', isAdvanced: true },
      { id: 'due_passo', name: 'Passo de Vento', description: 'Garante 100% de esquiva contra o próximo ataque.', type: 'defesa', isAdvanced: true },
      { id: 'due_combo', name: 'Combo Infinito', description: 'Se matar um inimigo, ganha um turno extra.', type: 'dano', isAdvanced: true },
    ]
  },

  // 3. PIROMANTE
  {
    id: 'piromante',
    name: 'Piromante',
    role: 'Dano Mágico em Área',
    characteristics: 'Altíssimo Dano Mágico. Defesa muito baixa. Focado em limpar hordas e dano por tempo.',
    baseStats: { hp: 70, defense: 5, speed: 14, dodge: 10 },
    skills: [
      { id: 'pir_bola', name: 'Bola de Fogo', description: 'Dano de fogo em alvo único com chance de Queimadura.', type: 'dano', isAdvanced: false },
      { id: 'pir_combustao', name: 'Combustão', description: 'Detona todas as Queimaduras nos inimigos para dano instantâneo.', type: 'dano', isAdvanced: false },
      { id: 'pir_manto', name: 'Manto de Chamas', description: 'Quem o ataca de perto recebe dano de fogo de volta.', type: 'defesa', isAdvanced: false },
      { id: 'pir_incendiar', name: 'Incendiar', description: 'Aplica Queimadura em todos os inimigos (dano constante).', type: 'dano', isAdvanced: false },
      { id: 'pir_meteoros', name: 'Chuva de Meteoros', description: 'Dano massivo em área (atordoa o Piromante por 1 turno).', type: 'dano', isAdvanced: true },
      { id: 'pir_inferno', name: 'Inferno', description: 'Reduz a cura recebida pelos inimigos no campo.', type: 'suporte', isAdvanced: true },
      { id: 'pir_fenix', name: 'Fênix', description: 'Revive com 20% de vida uma vez por batalha.', type: 'cura', isAdvanced: true },
      { id: 'pir_lanca', name: 'Lança de Magma', description: 'Dano perfurante que atinge o inimigo e quem estiver atrás.', type: 'dano', isAdvanced: true },
      { id: 'pir_poder', name: 'Poder Instável', description: 'Aumenta dano em 50%, mas perde vida a cada turno.', type: 'suporte', isAdvanced: true },
    ]
  },

  // 4. TECNOMANTE
  {
    id: 'tecnomante',
    name: 'Tecnomante',
    role: 'Suporte/Controle',
    characteristics: 'Equilibrado. Focado em utilidade, buffs tecnológicos e enfraquecer inimigos.',
    baseStats: { hp: 100, defense: 12, speed: 16, dodge: 12 },
    skills: [
      { id: 'tec_drone', name: 'Drone de Choque', description: 'Ataca um inimigo e tem chance de Paralisar.', type: 'dano', isAdvanced: false },
      { id: 'tec_injecao', name: 'Injeção de Adrenalina', description: 'Aumenta a Velocidade e o Ataque de um aliado.', type: 'suporte', isAdvanced: false },
      { id: 'tec_escudo', name: 'Escudo de Energia', description: 'Reduz o dano mágico recebido pelo grupo por 2 turnos.', type: 'defesa', isAdvanced: false },
      { id: 'tec_pulso', name: 'Pulso Eletromagnético', description: 'Remove melhorias (buffs) de um inimigo.', type: 'suporte', isAdvanced: false },
      { id: 'tec_torreta', name: 'Torreta Sentinela', description: 'Invoca um aliado extra que atira automaticamente.', type: 'dano', isAdvanced: true },
      { id: 'tec_hack', name: 'Hackear Sistema', description: 'Faz um inimigo robótico atacar seus próprios aliados.', type: 'suporte', isAdvanced: true },
      { id: 'tec_nano', name: 'Nano-Reparo', description: 'Cura gradualmente um aliado ao longo de 5 turnos.', type: 'cura', isAdvanced: true },
      { id: 'tec_campo', name: 'Campo Gravitacional', description: 'Reduz drasticamente a Esquiva de todos os inimigos.', type: 'suporte', isAdvanced: true },
      { id: 'tec_bomba', name: 'Bomba de Fótons', description: 'Cega inimigos, fazendo-os errar a maioria dos ataques.', type: 'suporte', isAdvanced: true },
    ]
  },

  // 5. DRUIDA
  {
    id: 'druida',
    name: 'Druida',
    role: 'Híbrido/Transformação',
    characteristics: 'Versátil. Muda seus atributos dependendo da forma. Pode atuar como tanque, batedor ou curandeiro.',
    baseStats: { hp: 110, defense: 15, speed: 12, dodge: 10 },
    skills: [
      { id: 'dru_urso', name: 'Forma de Urso', description: 'Ganha muita Vida e Defesa, mas perde Velocidade.', type: 'defesa', isAdvanced: false },
      { id: 'dru_felino', name: 'Forma de Felino', description: 'Ganha Velocidade e Crítico, mas perde Defesa.', type: 'suporte', isAdvanced: false },
      { id: 'dru_raizes', name: 'Raízes Entrelaçadas', description: 'Prende um inimigo, impedindo movimentos.', type: 'suporte', isAdvanced: false },
      { id: 'dru_semente', name: 'Semente da Vida', description: 'Cura leve que aumenta após 2 turnos.', type: 'cura', isAdvanced: false },
      { id: 'dru_aguia', name: 'Forma de Águia', description: 'Permite atacar de longe e ignorar obstáculos.', type: 'suporte', isAdvanced: true },
      { id: 'dru_ira', name: 'Ira da Natureza', description: 'Raio que causa dano baseado na vida máxima do Druida.', type: 'dano', isAdvanced: true },
      { id: 'dru_lobo', name: 'Comunhão Selvagem', description: 'Invoca um lobo para ajudar por 3 turnos.', type: 'dano', isAdvanced: true },
      { id: 'dru_polen', name: 'Pólen Sonífero', description: 'Chance de colocar o grupo inimigo para dormir.', type: 'suporte', isAdvanced: true },
      { id: 'dru_simbiose', name: 'Simbiose', description: 'Quando o Druida se cura, o aliado ligado também cura.', type: 'cura', isAdvanced: true },
    ]
  },

  // 6. ASSASSINO DE SOMBRAS
  {
    id: 'assassino',
    name: 'Assassino de Sombras',
    role: 'Dano Crítico/Furtividade',
    characteristics: 'Alta Velocidade e Precisão. Depende de se esconder para causar dano explosivo. Frágil.',
    baseStats: { hp: 75, defense: 6, speed: 25, dodge: 20 },
    skills: [
      { id: 'ass_apunhalada', name: 'Apunhalada', description: 'Dano alto se o inimigo estiver com a vida cheia.', type: 'dano', isAdvanced: false },
      { id: 'ass_ocultar', name: 'Ocultar-se', description: 'Fica invisível (não pode ser alvo de ataques diretos).', type: 'defesa', isAdvanced: false },
      { id: 'ass_adaga', name: 'Adaga Envenenada', description: 'Aplica veneno que reduz o Ataque do inimigo.', type: 'dano', isAdvanced: false },
      { id: 'ass_fantasma', name: 'Passo Fantasma', description: 'Aumenta a chance de acerto crítico no próximo golpe.', type: 'suporte', isAdvanced: false },
      { id: 'ass_lamina', name: 'Lâmina do Destino', description: 'Executa inimigos com menos de 15% de vida.', type: 'dano', isAdvanced: true },
      { id: 'ass_bombas', name: 'Bombas de Fumaça', description: 'Aumenta a esquiva de todo o grupo por 1 turno.', type: 'suporte', isAdvanced: true },
      { id: 'ass_sombra', name: 'Sombra Dupla', description: 'O próximo ataque atinge o alvo duas vezes.', type: 'dano', isAdvanced: true },
      { id: 'ass_execucao', name: 'Execução', description: 'Dano massivo; se matar, entra em Furtividade grátis.', type: 'dano', isAdvanced: true },
      { id: 'ass_garganta', name: 'Corte de Garganta', description: 'Silencia o inimigo (impede magias) por 2 turnos.', type: 'suporte', isAdvanced: true },
    ]
  },

  // 7. ORÁCULO
  {
    id: 'oraculo',
    name: 'Oráculo',
    role: 'Healer/Manipulador de Tempo',
    characteristics: 'Alta Mana e Inteligência. Baixa Defesa. Controla o fluxo da batalha e cura.',
    baseStats: { hp: 90, defense: 8, speed: 14, dodge: 10 },
    skills: [
      { id: 'ora_visao', name: 'Visão do Futuro', description: 'Revela qual será o próximo movimento do inimigo.', type: 'suporte', isAdvanced: false },
      { id: 'ora_prece', name: 'Prece de Luz', description: 'Cura moderada em um alvo.', type: 'cura', isAdvanced: false },
      { id: 'ora_acelerar', name: 'Acelerar', description: 'Faz um aliado agir mais rápido na fila de turnos.', type: 'suporte', isAdvanced: false },
      { id: 'ora_bencao', name: 'Bênção de Proteção', description: 'Reduz o dano do próximo ataque recebido.', type: 'defesa', isAdvanced: false },
      { id: 'ora_rebobinar', name: 'Rebobinar', description: 'Recupera a vida que o aliado tinha no turno anterior.', type: 'cura', isAdvanced: true },
      { id: 'ora_paralisia', name: 'Paralisia Temporal', description: 'Congela o tempo para um inimigo por 2 turnos.', type: 'suporte', isAdvanced: true },
      { id: 'ora_ressurreicao', name: 'Ressurreição', description: 'Traz um aliado de volta com 50% de vida.', type: 'cura', isAdvanced: true },
      { id: 'ora_clarividencia', name: 'Clarividência', description: 'Aumenta a Precisão do grupo para 100%.', type: 'suporte', isAdvanced: true },
      { id: 'ora_destino', name: 'Destino Selado', description: 'Todo dano recebido pelo alvo será repetido após 2 turnos.', type: 'dano', isAdvanced: true },
    ]
  },

  // 8. BÁRBARO DE SANGUE
  {
    id: 'barbaro',
    name: 'Bárbaro de Sangue',
    role: 'Dano de Risco',
    characteristics: 'Altíssimo HP e Ataque. Defesa baixa. Fica mais poderoso conforme apanha.',
    baseStats: { hp: 180, defense: 10, speed: 10, dodge: 5 },
    skills: [
      { id: 'bar_temerario', name: 'Golpe Temerário', description: 'Dano alto, mas recebe 10% do dano causado.', type: 'dano', isAdvanced: false },
      { id: 'bar_rugido', name: 'Rugido de Guerra', description: 'Reduz o Ataque de todos os inimigos.', type: 'suporte', isAdvanced: false },
      { id: 'bar_sede', name: 'Sede de Sangue', description: 'Passiva: Cura uma pequena quantia ao abater um alvo.', type: 'cura', isAdvanced: false },
      { id: 'bar_frenesi', name: 'Frenesi', description: 'Dano aumenta conforme a % de vida perdida.', type: 'suporte', isAdvanced: false },
      { id: 'bar_redemoinho', name: 'Redemoinho de Aço', description: 'Ataca todos os inimigos ao redor.', type: 'dano', isAdvanced: true },
      { id: 'bar_pancada', name: 'Pancada Esmagadora', description: 'Chance de atordoar e reduzir Defesa.', type: 'dano', isAdvanced: true },
      { id: 'bar_imortalidade', name: 'Imortalidade Indomável', description: 'Por 1 turno, sua vida não cai abaixo de 1.', type: 'defesa', isAdvanced: true },
      { id: 'bar_arremesso', name: 'Arremesso de Machado', description: 'Ataca um inimigo distante com sangramento.', type: 'dano', isAdvanced: true },
      { id: 'bar_sacrificio', name: 'Sacrifício Final', description: 'Consome metade da vida atual para dano triplo.', type: 'dano', isAdvanced: true },
    ]
  },

  // 9. INQUISIDOR
  {
    id: 'inquisidor',
    name: 'Inquisidor',
    role: 'Controle de Grupo/Anti-Mago',
    characteristics: 'Resistência Mágica alta. Bom contra conjuradores. Drena recursos.',
    baseStats: { hp: 120, defense: 15, speed: 12, dodge: 8 },
    skills: [
      { id: 'inq_silencio', name: 'Silêncio', description: 'Impede o uso de magias por 2 turnos.', type: 'suporte', isAdvanced: false },
      { id: 'inq_queima', name: 'Queima de Mana', description: 'Dano baseado na Mana que o inimigo possui.', type: 'dano', isAdvanced: false },
      { id: 'inq_correntes', name: 'Correntes da Ordem', description: 'Impede o inimigo de trocar de posição ou fugir.', type: 'suporte', isAdvanced: false },
      { id: 'inq_purificar', name: 'Purificar', description: 'Remove todos os efeitos negativos de um aliado.', type: 'cura', isAdvanced: false },
      { id: 'inq_excomunhao', name: 'Excomunhão', description: 'Remove buffs do alvo e causa dano por cada um removido.', type: 'dano', isAdvanced: true },
      { id: 'inq_martelo', name: 'Martelo da Justiça', description: 'Dano físico que drena Mana para si.', type: 'dano', isAdvanced: true },
      { id: 'inq_aura', name: 'Aura de Pureza', description: 'Reduz chance do grupo receber status negativos.', type: 'defesa', isAdvanced: true },
      { id: 'inq_veredito', name: 'Veredito', description: 'Dano dobrado se o alvo usou magia no turno anterior.', type: 'dano', isAdvanced: true },
      { id: 'inq_interrogatorio', name: 'Interrogatório', description: 'Revela as fraquezas elementares do inimigo.', type: 'suporte', isAdvanced: true },
    ]
  },

  // 10. ALQUIMISTA
  {
    id: 'alquimista',
    name: 'Alquimista',
    role: 'Suporte de Itens/Efeitos',
    characteristics: 'Especialista em Debuffs. Ótimo para lutas longas onde o enfraquecimento é vital.',
    baseStats: { hp: 95, defense: 10, speed: 14, dodge: 12 },
    skills: [
      { id: 'alq_frasco', name: 'Frasco Ácido', description: 'Dano contínuo que reduz Armadura a cada turno.', type: 'dano', isAdvanced: false },
      { id: 'alq_mistura', name: 'Mistura Curativa', description: 'Cura e dá regeneração por 3 turnos.', type: 'cura', isAdvanced: false },
      { id: 'alq_fumaça', name: 'Bomba de Fumaça', description: 'Diminui a precisão dos inimigos em área.', type: 'suporte', isAdvanced: false },
      { id: 'alq_transmutacao', name: 'Transmutação', description: 'Converte um item em uma poção aleatória.', type: 'suporte', isAdvanced: false },
      { id: 'alq_elixir', name: 'Elixir de Gigante', description: 'Aumenta o tamanho e dano de um aliado por 3 turnos.', type: 'suporte', isAdvanced: true },
      { id: 'alq_gas', name: 'Gás Sonífero', description: 'Chance de colocar inimigos em área para dormir.', type: 'suporte', isAdvanced: true },
      { id: 'alq_catalisador', name: 'Catalisador', description: 'Dobra os efeitos de qualquer status aplicado no alvo.', type: 'suporte', isAdvanced: true },
      { id: 'alq_instabilidade', name: 'Poção de Instabilidade', description: 'Dano elemental aleatório (Fogo, Gelo ou Raio).', type: 'dano', isAdvanced: true },
      { id: 'alq_pedra', name: 'Pedra Filosofal', description: 'Permite usar dois itens ou habilidades no mesmo turno.', type: 'suporte', isAdvanced: true },
    ]
  }
];