import { KeyRound } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
  PopoverHeader,
  PopoverTitle,
  PopoverDescription,
} from '@/components/ui/popover'
import { useSettingsStore } from '@/store/useSettingsStore'

function ApiKeyField({
  id,
  label,
  placeholder,
  hint,
  value,
  onChange,
}: {
  id: string
  label: string
  placeholder: string
  hint: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-xs">
        {label}
      </Label>
      <Input
        id={id}
        type="password"
        autoComplete="off"
        spellCheck={false}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-8 text-xs"
      />
      <p className="text-[11px] text-muted-foreground">{hint}</p>
    </div>
  )
}

export function ApiKeysPopover() {
  const geminiApiKey = useSettingsStore((s) => s.geminiApiKey)
  const setGeminiApiKey = useSettingsStore((s) => s.setGeminiApiKey)
  const anthropicApiKey = useSettingsStore((s) => s.anthropicApiKey)
  const setAnthropicApiKey = useSettingsStore((s) => s.setAnthropicApiKey)
  const openaiApiKey = useSettingsStore((s) => s.openaiApiKey)
  const setOpenaiApiKey = useSettingsStore((s) => s.setOpenaiApiKey)

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="size-8 text-muted-foreground hover:text-foreground"
          title="API Keys"
        >
          <KeyRound className="size-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-96 space-y-4">
        <PopoverHeader>
          <PopoverTitle>API Keys</PopoverTitle>
          <PopoverDescription>
            Stored only in this browser's local storage — there's no backend
            and nothing is shared between machines. Anyone with devtools
            access to this machine can read these, so use a key you're
            comfortable exposing, not a production one. Each person running
            this app locally plugs in whichever key they personally have —
            leave blank whatever you don't have access to.
          </PopoverDescription>
        </PopoverHeader>
        <ApiKeyField
          id="gemini-api-key"
          label="Gemini API key"
          placeholder="AIza..."
          hint="Free key from Google AI Studio (aistudio.google.com) — used by the Gemini and Vision nodes."
          value={geminiApiKey}
          onChange={setGeminiApiKey}
        />
        <ApiKeyField
          id="anthropic-api-key"
          label="Anthropic API key"
          placeholder="sk-ant-..."
          hint="Paid key from console.anthropic.com — used by the Claude node. Calls go directly from this browser to Anthropic's API."
          value={anthropicApiKey}
          onChange={setAnthropicApiKey}
        />
        <ApiKeyField
          id="openai-api-key"
          label="OpenAI API key"
          placeholder="sk-..."
          hint="Paid key from platform.openai.com — used by the GPT node."
          value={openaiApiKey}
          onChange={setOpenaiApiKey}
        />
      </PopoverContent>
    </Popover>
  )
}
