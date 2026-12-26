import type { Ref } from "react";
import { ListChecks } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { updateMyTaskStatus, type ProjectTaskItem } from "@/lib/api";
import { notifyError } from "@/lib/alerts";
import { QK } from "@/lib/query-keys";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState, LoadingState } from "@/components/ui/query-state";
import { COLUMNAS, TarjetaTarea } from "./tarjeta";
import type { EstadoTarea } from "./datos";

type Props = {
  tareas: ProjectTaskItem[];
  consulta: { cargando: boolean; error: unknown; recargando: boolean; reintentar: () => void };
  /** Texto cuando no hay tareas; `null` si no se debe mostrar la lista, como con una tarea elegida que ya no está. */
  vacio: string | null;
  admin: boolean;
  escribe: boolean;
  verEquipo: boolean;
  seleccion: { id: number | null; ref: Ref<HTMLDivElement> };
  onEditar: (tarea: ProjectTaskItem) => void;
};

/** Tareas internas asignadas, con su cambio de estado. */
export function ListaTareas({ tareas, consulta, vacio, admin, escribe, verEquipo, seleccion, onEditar }: Props) {
  const qc = useQueryClient();
  const mover = useMutation({
    mutationFn: ({ id, status }: { id: number; status: EstadoTarea }) => updateMyTaskStatus(id, status),
    onSuccess: async (task) => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: QK.myTasks() }),
        qc.invalidateQueries({ queryKey: QK.tracking(task.project_id) }),
        qc.invalidateQueries({ queryKey: QK.portalProjectTasks(task.project_id) }),
      ]);
    },
    onError: (e: unknown) =>
      notifyError("No se pudo cambiar el estado", e instanceof Error ? e.message : undefined),
  });

  return (
    <article className="panel">
      <div className="panel-head">
        <div>
          <p className="eyebrow">Asignaciones</p>
          <h3>Tareas de tus proyectos</h3>
        </div>
      </div>

      {Boolean(consulta.error) && (
        <ErrorState onRetry={consulta.reintentar} retrying={consulta.recargando}>No se pudieron cargar las tareas.</ErrorState>
      )}

      {consulta.cargando ? (
        <LoadingState>Cargando tareas…</LoadingState>
      ) : consulta.error || vacio === null ? null : tareas.length === 0 ? (
        <EmptyState icon={ListChecks} title={vacio} />
      ) : (
        <div className="table-like">
          <div className={`table-row table-head ${COLUMNAS} max-[900px]:!hidden`}>
            <span>Tarea</span>
            <span>Proyecto</span>
            <span>Responsable</span>
            <span>Estado</span>
            <span>Descripción</span>
          </div>
          {tareas.map((tarea) => (
            <TarjetaTarea
              key={tarea.id}
              tarea={tarea}
              editable={admin && escribe}
              escribe={escribe}
              verEquipo={verEquipo}
              filaRef={seleccion.id === tarea.id ? seleccion.ref : undefined}
              bloqueada={mover.isPending}
              onEditar={onEditar}
              onMover={(t, status) => mover.mutate({ id: t.id, status })}
            />
          ))}
        </div>
      )}
    </article>
  );
}
