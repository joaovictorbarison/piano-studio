/**
 * Tela Aulas: materiais reais publicados pelo professor.
 *
 * Lista apenas linhas reais da tabela `materials` (título, descrição,
 * data de publicação e link externo quando houver). Sem upload, sem player e sem posts —
 * vídeos por link continuam na Comunidade (decisão da spec). Material com
 * `storage_path` ganha "Baixar arquivo" e "Ver" (visualizador via ScoreViewer).
 */
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Link2 } from "lucide-react";

import { Badge, Button, Card, PageHeader } from "../components/ui.jsx";
import { ScoreViewer } from "../components/ScoreViewer.jsx";
import { detectarTipoMaterial } from "../lib/attachments.js";
import { downloadCurationFile } from "../lib/curation.js";
import {
  listarMateriaisAlunoDireto,
  listarMateriaisProfessorDireto,
} from "../lib/cloudSync.js";

const DATA_INDISPONIVEL = "Data não informada";

function formatarDataMaterial(createdAt) {
  if (!createdAt) return DATA_INDISPONIVEL;
  try {
    const data = new Date(createdAt);
    if (Number.isNaN(data.getTime())) return DATA_INDISPONIVEL;
    return new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium" }).format(data);
  } catch {
    return DATA_INDISPONIVEL;
  }
}

async function baixarMaterialArquivo(storagePath, title) {
  if (!storagePath) return;
  const r = await downloadCurationFile({ path: storagePath });
  if (r.ok && r.blob) {
    const url = URL.createObjectURL(r.blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = title ? `${title}` : "material";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }
}

export function MaterialCard({ material }) {
  const [abrirVer, setAbrirVer] = useState(false);
  const [attachment, setAttachment] = useState(null);
  const [erroVisualizacao, setErroVisualizacao] = useState(null);

  // Loader do ScoreViewer: recebe o storage_path e devolve o blob via download.
  const loadMaterial = useCallback(
    async (attachmentId) => downloadCurationFile({ path: attachmentId }),
    [],
  );

  const abrirNoVisualizador = useCallback(async () => {
    setErroVisualizacao(null);
    const result = await downloadCurationFile({ path: material.storage_path });
    if (!result.ok || !result.blob) {
      setErroVisualizacao("Não foi possível abrir o arquivo.");
      return;
    }

    const tipo = detectarTipoMaterial({
      blob: result.blob,
      type: result.blob.type,
      name: material.title,
    });

    // Só abre o visualizador para PDF e imagem.
    if (tipo !== "pdf" && tipo !== "image") {
      setErroVisualizacao(
        "Este tipo de arquivo não pode ser visualizado diretamente. Use o botão de download.",
      );
      return;
    }

    setAttachment({
      id: material.storage_path,
      name: material.title,
      type: String(result.blob.type ?? ""),
      size: Number(result.blob.size ?? 0),
    });
    setAbrirVer(true);
  }, [material.storage_path, material.title]);

  return (
    <Card>
      <p className="text-sm font-semibold text-slate-100">{material.title}</p>
      <p className="mt-1 text-[11px] text-slate-500">
        {formatarDataMaterial(material.created_at)}
      </p>
      {material.description ? (
        <p className="mt-1 text-xs leading-relaxed text-slate-400">
          {material.description}
        </p>
      ) : null}
      {material.url ? (
        <a
          href={material.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 inline-flex min-h-11 items-center gap-1 text-xs text-amber-300 underline hover:text-amber-200"
        >
          <Link2 className="h-3.5 w-3.5 shrink-0" />
          {material.url}
        </a>
      ) : null}
      {material.storage_path ? (
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <Button
            variant="secondary"
            onClick={() => baixarMaterialArquivo(material.storage_path, material.title)}
            className="min-h-11"
          >
            Baixar arquivo
          </Button>
          <Button variant="secondary" onClick={abrirNoVisualizador} className="min-h-11">
            Ver
          </Button>
        </div>
      ) : null}
      {erroVisualizacao && (
        <p className="mt-1 text-xs text-red-300">{erroVisualizacao}</p>
      )}
      {abrirVer && attachment ? (
        <div className="mt-3">
          <ScoreViewer
            attachments={[attachment]}
            load={loadMaterial}
            heightClassName="h-[60vh]"
          />
        </div>
      ) : null}
    </Card>
  );
}

export function AulasScreen({ cloud, onBack }) {
  const [materiais, setMateriais] = useState([]);
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro("");
    const buscar =
      cloud?.type === "professor"
        ? listarMateriaisProfessorDireto
        : listarMateriaisAlunoDireto;
    try {
      const result = await buscar();
      if (result.ok) setMateriais(result.materials ?? []);
      else setErro(result.error);
    } catch {
      setErro("Não foi possível carregar os materiais.");
    } finally {
      setCarregando(false);
    }
  }, [cloud?.type]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  return (
    <div>
      <PageHeader
        eyebrow="Escola"
        title="Aulas"
        subtitle="Materiais e links publicados na turma."
        action={
          <Button variant="ghost" onClick={onBack} className="shrink-0">
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </Button>
        }
      />

      {carregando ? (
        <p className="text-xs text-slate-500">Carregando…</p>
      ) : erro ? (
        <Card className="text-center">
          <p role="alert" className="text-sm text-red-300">
            {erro}
          </p>
          <Button
            variant="secondary"
            onClick={carregar}
            className="mt-3 w-full sm:w-auto"
          >
            Tentar de novo
          </Button>
        </Card>
      ) : materiais.length === 0 ? (
        <Card className="text-center">
          <p className="text-sm text-slate-400">
            Seu professor ainda não publicou materiais
          </p>
        </Card>
      ) : (
        <ul className="space-y-3">
          {materiais.map((material) => (
            <li key={material.id}>
              <MaterialCard material={material} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
