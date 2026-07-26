import type { PortType } from '@/types/node-definition'
import {
  Type,
  Image,
  Video,
  AudioLines,
  Braces,
  Hash,
  ToggleLeft,
  Shapes,
  Cpu,
  MessageSquare,
  Network,
  FolderOpen,
  File,
  HelpCircle,
  type LucideIcon,
} from 'lucide-react'

export interface PortTypeMeta {
  label: string
  color: string
  icon: LucideIcon
}

export const PORT_TYPE_META: Record<PortType, PortTypeMeta> = {
  text: { label: 'Text', color: '#8ab4f8', icon: Type },
  image: { label: 'Image', color: '#c084fc', icon: Image },
  video: { label: 'Video', color: '#f472b6', icon: Video },
  audio: { label: 'Audio', color: '#34d399', icon: AudioLines },
  json: { label: 'JSON', color: '#fbbf24', icon: Braces },
  number: { label: 'Number', color: '#60a5fa', icon: Hash },
  boolean: { label: 'Boolean', color: '#fb923c', icon: ToggleLeft },
  mask: { label: 'Mask', color: '#a3a3a3', icon: Shapes },
  model: { label: 'Model', color: '#f87171', icon: Cpu },
  prompt: { label: 'Prompt', color: '#38bdf8', icon: MessageSquare },
  embedding: { label: 'Embedding', color: '#2dd4bf', icon: Network },
  directory: { label: 'Directory', color: '#eab308', icon: FolderOpen },
  file: { label: 'File', color: '#94a3b8', icon: File },
  unknown: { label: 'Unknown', color: '#71717a', icon: HelpCircle },
}

export function getPortTypeMeta(type: PortType): PortTypeMeta {
  return PORT_TYPE_META[type] ?? PORT_TYPE_META.unknown
}
