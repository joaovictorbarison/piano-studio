/**
 * Tela do aluno: vincular ao professor, ver tarefas, feedback e materiais.
 */
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Check, Users, LogOut } from "lucide-react";

import { Badge, Button, Card, PageHeader } from "../components/ui.jsx";
import {
  desvincularProfessor,
  meuProfessor,
  vincularAoProfessor,
} from "../lib/cloudSync.js";

export function EntrarTurmaScreen({ cloud, userName, onBack }) {
  const [codigo, setCodigo] = useState("");
  const [entrando, setEntrando] = useState(false);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [professorId, setProfessorId] = useState(null);
  const [carregando, setCarregando] = useState(true);

  const carregarVinculo = useCallback(async () => {
    setCarregando(true);
    const r = await meuProfessor();
    if (r.ok) setProfessorId(r.professorId);
    setCarregando(false);
  }, []);

  useEffect(() => {
    carregarVinculo();
  }, [carregarVinculo]);

  const handleVincular = useCallback(async () => {
    setErro("");
    setSucesso("");
    setEntrando(true);
    const result = await vincularAoProfessor(codigo);
    if (!result.ok) {
      setErro(result.error);
      setEntrando(false);
      return;
    }
    setSucesso("Vinculado ao professor com sucesso.");
    setCodigo("");
    await carregarVinculo();
    setEntrando(false);
  }, [codigo, carregarVinculo]);

  const handleDesvincular = useCallback(async () => {
    setErro("");
    const result = await desvincularProfessor();
    if (!result.ok) {
      setErro(result.error);
      return;
    }
    setProfessorId(null);
  }, []);

  return (
    <div>
      <PageHeader
        eyebrow="Professor"
        title="Meu professor"
        subtitle="Vincule-se a um professor com o código recebido."
        action={
          <Button variant="ghost" onClick={onBack} className="shrink-0">
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </Button>
        }
      />

      {erro && (
        <p className="mb-4 rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-200" role="alert">
          {erro}
        </p>
      )}
      {sucesso && (
        <p className="mb-4 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-200">
          {sucesso}
        </p>
      )}

      {!carregando ? (
        <>
          {!professorId ? (
            <Card className="mb-4">
              <h2 className="text-sm font-bold text-slate-100">Vincular ao professor</h2>
              <p className="mt-0.5 text-xs text-slate-500">Digite o código recebido do seu professor.</p>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={codigo}
                  onChange={(e) => setCodigo(e.target.value.toUpperCase())}
                  placeholder="Ex.: ABC123"
                  aria-label="Código de convite"
                  maxLength={6}
                  className="min-h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none transition focus:border-amber-500"
                />
                <Button onClick={handleVincular} disabled={entrando || !codigo.trim()} className="shrink-0">
                  <Check className="h-4 w-4" />
                  {entrando ? "Vinculando…" : "Vincular"}
                </Button>
              </div>
            </Card>
          ) : (
            <Card className="mb-4">
              <p className="text-sm text-slate-200">Você está vinculado a um professor.</p>
              <Button variant="ghost" onClick={handleDesvincular} className="mt-3 shrink-0 text-red-300">
                <LogOut className="h-4 w-4" />
                Desvincular
              </Button>
            </Card>
          )}
        </>
      ) : (
        <p className="text-xs text-slate-500">Carregando…</p>
      )}
    </div>
  );
}