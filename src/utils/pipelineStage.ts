import type { PipelineStage } from '../types/customer';

export const PIPELINE_STAGE_OPTIONS: Array<{ value: PipelineStage; label: string }> = [
  { value: 'NEW', label: 'Nuevo' },
  { value: 'CONTACTED', label: 'Contactado' },
  { value: 'PROPOSAL', label: 'Propuesta' },
  { value: 'WON', label: 'Ganado' },
  { value: 'LOST', label: 'Perdido' },
];

export const PIPELINE_STAGE_LABELS: Record<PipelineStage, string> = PIPELINE_STAGE_OPTIONS.reduce(
  (labels, option) => ({ ...labels, [option.value]: option.label }),
  {} as Record<PipelineStage, string>
);

export function getPipelineStageLabel(stage: PipelineStage): string {
  return PIPELINE_STAGE_LABELS[stage] ?? 'Nuevo';
}
