import {
  Circle,
  AlertTriangle,
  AlertCircle,
  Ban,
  Clock,
  Loader2,
  CheckCircle2,
  XCircle,
  type LucideIcon,
} from 'lucide-react'
import type { NodeStatus } from '@/types/workflow'

export interface NodeStatusMeta {
  label: string
  color: string
  icon: LucideIcon
  spin?: boolean
}

export const NODE_STATUS_META: Record<NodeStatus, NodeStatusMeta> = {
  ready: { label: 'Ready', color: '#9ca3af', icon: Circle },
  warning: { label: 'Warning', color: '#f59e0b', icon: AlertTriangle },
  error: { label: 'Error', color: '#ef4444', icon: AlertCircle },
  disabled: { label: 'Disabled', color: '#6b7280', icon: Ban },
  queued: { label: 'Queued', color: '#60a5fa', icon: Clock },
  running: { label: 'Running', color: '#38bdf8', icon: Loader2, spin: true },
  success: { label: 'Success', color: '#22c55e', icon: CheckCircle2 },
  failed: { label: 'Failed', color: '#ef4444', icon: XCircle },
}

export const NODE_STATUS_OPTIONS: NodeStatus[] = [
  'ready',
  'warning',
  'error',
  'disabled',
  'queued',
  'running',
  'success',
  'failed',
]
