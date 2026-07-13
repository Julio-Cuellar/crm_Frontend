# Changelog — JChat CRM (frontend)

Trabajo derivado de `../crm/plan_desarrollo_futuro.md`.

---

## Tarea F — Reordenamiento de tarjetas en el tablero Kanban

Se añadió arrastre para reordenar tarjetas **dentro de** una columna (además del movimiento
entre columnas que ya existía), disparando `PATCH /customers/{id}/pipeline` con la nueva
posición al soltar. Se usa `@dnd-kit/core` (biblioteca de drag-and-drop ya activa en el
proyecto, no `react-beautiful-dnd`).

Archivos modificados:

- `src/types/customer.ts`
  - `CustomerResponse` — nuevo campo `position: number`.
  - `CustomerPipelineUpdateRequest` — nuevo campo opcional `position?: number`.

- `src/features/customers/hooks/useCustomerMutations.ts`
  - `UpdatePipelineVars` acepta `position?`.
  - La `mutationFn` envía `position` al backend.
  - La actualización optimista (`applyPipelineUpdate`) propaga `position` para que la tarjeta
    se reordene de inmediato en la caché antes de la confirmación del servidor.

- `src/features/pipeline/pages/PipelinePage.tsx`
  - `customersByStage` ordena cada columna por `position` (empates → `createdAt`).
  - `PipelineCard` ahora es también *droppable* (`useDroppable` con id `card:<id>`), para
    detectar el índice destino al soltar sobre otra tarjeta.
  - `handleDragEnd` reescrito: calcula la etapa destino y el índice destino tanto para
    reordenar dentro de la misma columna como para insertar en una posición concreta al
    cambiar de columna, y envía `position` en la mutación. Se conserva la animación de vuelo
    de tarjetas entre columnas (solo se dispara cuando cambia la etapa).

> **Nota:** no se pudo ejecutar `tsc`/build localmente por falta de `node_modules`. Verificar
> en el contenedor:
> ```bash
> npm install
> npx tsc --noEmit -p tsconfig.app.json
> ```

---

## Contexto backend

Los cambios de servidor que acompañan a esta tarea (columna `customer.position`, endpoint de
reindexado) están documentados en `../crm/CHANGELOG.md`.
