/**
 * Componentes visuais reutilizáveis.
 *
 * "Componente" é uma peça de interface que podemos repetir em telas
 * diferentes (botão, cartão, aviso). Assim o visual fica consistente e
 * evitamos copiar e colar o mesmo código várias vezes.
 */

import { useEffect, useId, useRef } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Music,
  X,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { classNames } from "../lib/classNames.js";

const BUTTON_VARIANTS = {
  primary: "bg-amber-500 text-slate-950 hover:bg-amber-400 shadow-sm",
  secondary:
    "border border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700",
  /**
   * Item selecionado/em uso, no mesmo tom dos chips de filtro ativos.
   *
   * Variant próprio porque, no Tailwind, as cores de `secondary` são geradas
   * depois das âmbar no CSS e venceriam um ajuste via `className`.
   */
  selected:
    "border border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20",
  ghost:
    "border border-slate-800 bg-transparent text-slate-300 hover:bg-slate-900",
  danger:
    "border border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20",
  subtle: "text-slate-400 hover:bg-slate-900 hover:text-slate-200",
};

/**
 * Botão padrão do app.
 *
 * `variant` escolhe a cor; `className` permite ajustes pontuais.
 */
export function Button({
  children,
  variant = "primary",
  className = "",
  type = "button",
  ...props
}) {
  return (
    <button
      type={type}
      className={classNames(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50",
        BUTTON_VARIANTS[variant],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

/**
 * Cartão com borda e fundo escuro.
 *
 * `padding` existe para não misturar classes de espaçamento conflitantes.
 */
export function Card({ children, className = "", padding = "p-5" }) {
  return (
    <div
      className={classNames(
        "rounded-2xl border border-slate-800 bg-slate-900/70",
        padding,
        className,
      )}
    >
      {children}
    </div>
  );
}

const BADGE_TONES = {
  amber: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  green: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  blue: "border-sky-500/30 bg-sky-500/10 text-sky-300",
  slate: "border-slate-700 bg-slate-800/70 text-slate-300",
  red: "border-red-500/30 bg-red-500/10 text-red-300",
};

export function Badge({ children, tone = "slate", className = "" }) {
  return (
    <span
      className={classNames(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide",
        BADGE_TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/**
 * Cabeçalho de tela: título, subtítulo e ação opcional.
 */
export function PageHeader({ eyebrow, title, subtitle, action }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        {eyebrow && (
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-400/80">
            {eyebrow}
          </p>
        )}
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-50 md:text-3xl">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-400">
            {subtitle}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}

const METRIC_TONES = {
  amber: "border-amber-500/20 bg-amber-500/10 text-amber-300",
  blue: "border-sky-500/20 bg-sky-500/10 text-sky-300",
  green: "border-emerald-500/20 bg-emerald-500/10 text-emerald-300",
};

/**
 * Cartão pequeno com um número em destaque.
 */
export function MetricCard({ icon: Icon, value, label, tone = "amber" }) {
  return (
    <Card padding="p-4" className="flex items-center gap-3">
      <div
        className={classNames(
          "grid h-11 w-11 shrink-0 place-items-center rounded-xl border",
          METRIC_TONES[tone],
        )}
      >
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0">
        <p className="truncate text-xl font-bold tracking-tight text-slate-50">
          {value}
        </p>
        <p className="truncate text-[11px] text-slate-400">{label}</p>
      </div>
    </Card>
  );
}

/**
 * Estado vazio: ícone, explicação e ação opcional.
 *
 * Toda tela precisa saber o que mostrar quando ainda não há dados.
 */
export function EmptyState({
  icon: Icon = Music,
  title,
  description,
  action,
}) {
  return (
    <Card className="flex flex-col items-center px-6 py-10 text-center">
      <div className="grid h-14 w-14 place-items-center rounded-2xl border border-amber-500/20 bg-amber-500/10 text-amber-300">
        <Icon className="h-6 w-6" />
      </div>
      <h2 className="mt-4 text-base font-bold text-slate-100">{title}</h2>
      <p className="mt-1 max-w-sm text-sm leading-relaxed text-slate-400">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </Card>
  );
}

/**
 * Gráfico de minutos por dia da semana.
 *
 * Usamos a biblioteca Recharts. Quando a semana está zerada, mostramos um
 * aviso em vez de um gráfico vazio e sem significado.
 */
export function WeeklyChart({ data }) {
  const total = data.reduce((sum, day) => sum + day.minutes, 0);

  if (total === 0) {
    return (
      <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-slate-800 px-6 text-center text-sm text-slate-500">
        Nenhum minuto registrado nesta semana ainda.
      </div>
    );
  }

  return (
    <div className="h-44 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: -22 }}>
          <CartesianGrid
            stroke="#1e293b"
            strokeDasharray="3 3"
            vertical={false}
          />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tick={{ fill: "#64748b", fontSize: 11 }}
          />
          <YAxis
            allowDecimals={false}
            axisLine={false}
            tickLine={false}
            tick={{ fill: "#64748b", fontSize: 11 }}
          />
          <Tooltip
            cursor={{ fill: "rgba(245, 158, 11, 0.06)" }}
            contentStyle={{
              backgroundColor: "#0f172a",
              borderColor: "#334155",
              borderRadius: "12px",
              fontSize: 12,
            }}
            labelStyle={{ color: "#e2e8f0" }}
            formatter={(value) => [`${value} min`, "Praticado"]}
          />
          <Bar
            dataKey="minutes"
            fill="#f59e0b"
            radius={[6, 6, 0, 0]}
            maxBarSize={34}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/**
 * Bolinhas que mostram em qual exercício o aluno está.
 */
export function ProgressDots({ total, current }) {
  if (total <= 0) return null;

  return (
    <div className="flex justify-center gap-2" aria-label={`Exercício ${current + 1} de ${total}`}>
      {Array.from({ length: total }, (_, index) => (
        <span
          key={index}
          className={classNames(
            "h-2 w-2 rounded-full",
            index < current && "bg-amber-500",
            index === current && "bg-amber-300 ring-4 ring-amber-500/15",
            index > current && "bg-slate-700",
          )}
        />
      ))}
    </div>
  );
}

/**
 * Aviso rápido de sucesso, informação ou erro.
 *
 * Todo aviso segue o mesmo formato: ícone, um título curto e uma frase que
 * explica o que aconteceu. Erros usam `role="alert"` para o leitor de tela
 * anunciar na hora; os demais usam `role="status"`.
 *
 * O botão de fechar existe porque um aviso não deve prender a atenção de
 * quem já entendeu a mensagem.
 */
export function Toast({ toast, onDismiss }) {
  if (!toast) return null;

  const type = toast.type ?? "success";
  const isError = type === "error";
  const isInfo = type === "info";
  const Icon = isError ? AlertTriangle : isInfo ? Info : CheckCircle2;

  return (
    <div
      role={isError ? "alert" : "status"}
      aria-live={isError ? "assertive" : "polite"}
      className="pointer-events-none fixed bottom-24 left-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 md:bottom-8"
    >
      <div
        className={classNames(
          "pointer-events-auto flex items-start gap-3 rounded-2xl border px-4 py-3 shadow-2xl backdrop-blur motion-safe:animate-[toast-in_180ms_ease-out]",
          isError
            ? "border-red-500/30 bg-red-950/90 text-red-100"
            : isInfo
              ? "border-sky-500/30 bg-sky-950/90 text-sky-100"
              : "border-emerald-500/30 bg-emerald-950/90 text-emerald-100",
        )}
      >
        <Icon className="mt-0.5 h-4 w-4 shrink-0" />

        <div className="min-w-0 flex-1">
          {toast.title && (
            <p className="text-sm font-semibold leading-snug">{toast.title}</p>
          )}
          <p
            className={classNames(
              "text-sm leading-relaxed",
              toast.title && "mt-0.5 text-xs opacity-90",
            )}
          >
            {toast.message}
          </p>
        </div>

        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Fechar aviso"
            className="-my-2 -mr-2 grid h-11 w-11 shrink-0 place-items-center rounded-lg transition hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * Confirmação em janela própria, no lugar do `window.confirm` do navegador.
 *
 * Por que não usar o `window.confirm`? Porque ele não combina com o visual do
 * app, não explica consequências com calma e, em alguns navegadores, pode ser
 * bloqueado. Aqui a pessoa lê o que vai acontecer e escolhe com segurança.
 *
 * Acessibilidade: o foco começa em "Cancelar" (a opção segura), Esc fecha,
 * Tab fica preso dentro da janela e o fundo não rola enquanto ela está aberta.
 */
export function ConfirmDialog({
  open,
  title = "",
  description = "",
  details = null,
  confirmLabel = "Confirmar",
  cancelLabel = "Cancelar",
  tone = "default",
  onConfirm,
  onCancel,
}) {
  const titleId = useId();
  const descriptionId = useId();
  const panelRef = useRef(null);

  // Guardamos o callback em uma ref para o efeito abaixo não depender de uma
  // função que muda a cada renderização (o que roubaria o foco sem parar).
  const cancelRef = useRef(onCancel);

  useEffect(() => {
    cancelRef.current = onCancel;
  }, [onCancel]);

  useEffect(() => {
    if (!open) return undefined;

    const previousActive = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    panelRef.current?.querySelector("[data-autofocus]")?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        cancelRef.current?.();
        return;
      }

      if (event.key !== "Tab" || !panelRef.current) return;

      const focusable = [
        ...panelRef.current.querySelectorAll(
          "button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])",
        ),
      ].filter((element) => !element.disabled);

      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previousActive?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  const Icon = tone === "danger" ? AlertTriangle : Info;
  const isDanger = tone === "danger";

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/80 p-4 backdrop-blur-sm sm:items-center"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel?.();
      }}
    >
      <div
        ref={panelRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl shadow-black/50"
      >
        <div className="flex items-start gap-3">
          <div
            className={classNames(
              "grid h-10 w-10 shrink-0 place-items-center rounded-xl border",
              isDanger
                ? "border-red-500/20 bg-red-500/10 text-red-300"
                : "border-amber-500/20 bg-amber-500/10 text-amber-300",
            )}
          >
            <Icon className="h-5 w-5" />
          </div>

          <div className="min-w-0">
            <h2
              id={titleId}
              className="text-base font-bold leading-snug text-slate-50"
            >
              {title}
            </h2>
            <p
              id={descriptionId}
              className="mt-1 text-sm leading-relaxed text-slate-400"
            >
              {description}
            </p>
          </div>
        </div>

        {details && (
          <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2.5 text-xs leading-relaxed text-slate-400">
            {details}
          </div>
        )}

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            variant="secondary"
            onClick={onCancel}
            data-autofocus
            className="w-full sm:w-auto"
          >
            {cancelLabel}
          </Button>
          <Button
            variant={isDanger ? "danger" : "primary"}
            onClick={onConfirm}
            className="w-full sm:w-auto"
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

/**
 * Faixa de erro quando o navegador não consegue salvar.
 */
export function SaveErrorBanner({ message }) {
  return (
    <div className="mb-5 flex items-start gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
      <div>
        <p className="font-semibold">Não foi possível salvar seus dados.</p>
        <p className="mt-0.5 text-red-200/80">{message}</p>
      </div>
    </div>
  );
}
