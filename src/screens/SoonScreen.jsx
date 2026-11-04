/**
 * Tela de áreas que ainda não existem.
 *
 * Em vez de mostrar conteúdo falso, explicamos o que virá e em qual fase.
 * Isso mantém a promessa do mapa de telas: nada de fingir funcionalidade.
 */

import { ArrowLeft } from "lucide-react";

import {
  Badge,
  Button,
  Card,
  PageHeader,
} from "../components/ui.jsx";
import { SOON_SCREENS } from "./soonData.js";

export function SoonScreen({ screen, onBack }) {
  const config = SOON_SCREENS[screen];

  if (!config) return null;

  const Icon = config.icon;

  return (
    <div>
      <PageHeader
        eyebrow="Em breve"
        title={config.title}
        subtitle={`Planejado para a ${config.phase}.`}
        action={
          <Button variant="ghost" onClick={onBack} className="shrink-0">
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </Button>
        }
      />

      <Card className="flex flex-col items-center px-6 py-10 text-center">
        <div className="grid h-16 w-16 place-items-center rounded-2xl border border-amber-500/25 bg-amber-500/10 text-amber-300">
          <Icon className="h-7 w-7" />
        </div>

        <Badge tone="amber" className="mt-4">
          {config.phase}
        </Badge>

        <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-400">
          {config.description}
        </p>

        <ul className="mt-6 w-full max-w-sm space-y-2 text-left">
          {config.bullets.map((bullet) => (
            <li
              key={bullet}
              className="flex items-start gap-2 rounded-xl border border-slate-800 bg-slate-950/50 px-3 py-2.5 text-xs leading-relaxed text-slate-300"
            >
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
              {bullet}
            </li>
          ))}
        </ul>

        {config.note && (
          <p className="mt-5 max-w-sm text-[11px] leading-relaxed text-slate-600">
            {config.note}
          </p>
        )}
      </Card>
    </div>
  );
}
