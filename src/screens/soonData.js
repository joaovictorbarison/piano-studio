/**
 * Conteúdo das telas "em breve".
 *
 * Separado do componente para o arquivo de tela exportar apenas componentes
 * (isso melhora o recarregamento automático durante o desenvolvimento).
 */

import {
  BookOpen,
  Disc3,
  FileText,
  GraduationCap,
  Keyboard,
  Users,
  Video,
} from "lucide-react";

export const SOON_SCREENS = {
  repertorio: {
    title: "Repertório",
    phase: "Fase 2",
    parent: "biblioteca",
    icon: FileText,
    description:
      "Suas músicas em estudo, com partitura, estágio e histórico de prática.",
    bullets: [
      "Partituras em PDF ou imagem",
      "Estágios: aprendendo, polindo e memorizada",
      "Última prática e anotações por música",
    ],
  },
  backing: {
    title: "Backing tracks",
    phase: "Fase 2",
    parent: "biblioteca",
    icon: Disc3,
    description:
      "Bases, loops de bateria e click tracks para praticar com tempo e harmonia.",
    bullets: [
      "Player com BPM, loop e volume",
      "Biblioteca inicial com licenças verificadas",
      "Upload das suas próprias faixas",
    ],
  },
  teoria: {
    title: "Teoria",
    phase: "Fase 3",
    parent: "biblioteca",
    icon: BookOpen,
    description:
      "Ciclo das quintas, campos harmônicos, escalas e acordes no teclado.",
    bullets: [
      "Ciclo das quintas interativo",
      "Campo harmônico maior e menor",
      "Quiz para fixar o conteúdo",
    ],
  },
  aulas: {
    title: "Aulas",
    phase: "Fase 3",
    parent: "biblioteca",
    icon: Video,
    description:
      "Vídeos do professor e links de estudo, organizados por tema.",
    bullets: [
      "Colar link do YouTube ou Drive",
      "Enviar arquivo para o seu Google Drive",
      "Busca e categorias",
    ],
  },
  midi: {
    title: "MIDI",
    phase: "Fase 4",
    parent: "mais",
    icon: Keyboard,
    description:
      "Um player visual de arquivos MIDI, no estilo Synthesia, para estudar por trechos.",
    bullets: [
      "Notas caindo sobre o teclado",
      "Conexão com teclado MIDI/USB",
      "Reconhecimento por microfone (experimental)",
    ],
    note:
      "O reconhecimento por microfone é pesquisa de ponta: não há promessa de prazo.",
  },
  comunidade: {
    title: "Comunidade",
    phase: "Fase 7",
    parent: "mais",
    icon: Users,
    description:
      "Um espaço fechado para a turma compartilhar progresso, vídeos e dúvidas.",
    bullets: [
      "Acesso por convite",
      "Moderação desde o primeiro dia",
      "Consentimento dos responsáveis para menores",
    ],
    note:
      "A comunidade só será aberta depois da fase de nuvem e das regras de privacidade (LGPD).",
  },
  professor: {
    title: "Área do professor",
    phase: "Fase 6",
    parent: "mais",
    icon: GraduationCap,
    description:
      "O Prof. Wilson poderá acompanhar a turma, atribuir rotinas e deixar feedback.",
    bullets: [
      "Visão dos alunos e da prática semanal",
      "Rotinas atribuídas pelo professor",
      "Feedback e aulas exclusivas",
    ],
    note: "O professor ainda não foi convidado. O app pessoal vem primeiro.",
  },
};
