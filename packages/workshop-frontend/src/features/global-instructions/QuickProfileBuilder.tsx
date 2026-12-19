import { Button, Textarea } from '@cloudflare/kumo'
import { useState } from 'react'
import {
  COMMUNICATION_OPTIONS,
  DECISION_OPTIONS,
  DEFAULT_QUICK_PROFILE_ANSWERS,
  INFORMATION_OPTIONS,
  INITIATIVE_OPTIONS,
  type CommunicationPreference,
  type DecisionPreference,
  type InformationPreference,
  type InitiativePreference,
  type QuickProfileAnswers,
  compileQuickProfile,
  estimateProfileTokens,
} from './profileGenerator'

const SELECT_CLASS =
  'h-9 w-full rounded-lg border border-kumo-line bg-kumo-base px-2.5 text-sm text-kumo-default focus:border-kumo-ring focus:outline-none'

type QuickProfileBuilderProps = {
  disabled?: boolean
  onApply: (compiled: string) => void
  onClose: () => void
}

/** Inline 60-second profile builder for users who prefer not to connect external tools. */
export const QuickProfileBuilder = ({ disabled, onApply, onClose }: QuickProfileBuilderProps) => {
  const [answers, setAnswers] = useState<QuickProfileAnswers>(DEFAULT_QUICK_PROFILE_ANSWERS)
  const compiled = compileQuickProfile(answers)
  const tokens = estimateProfileTokens(compiled)

  const update = <K extends keyof QuickProfileAnswers>(key: K, value: QuickProfileAnswers[K]) => {
    setAnswers(prev => ({ ...prev, [key]: value }))
  }

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-kumo-line bg-kumo-elevated p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium text-kumo-default">Quick profile builder</p>
        <p className="text-xs text-kumo-subtle">
          Compiles into ~{tokens} estimated tokens. Applying fills the editor below without saving automatically.
        </p>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="quick-profile-about" className="text-xs font-medium text-kumo-subtle">
          Role and focus (optional)
        </label>
        <input
          id="quick-profile-about"
          type="text"
          value={answers.about}
          onChange={e => update('about', e.target.value)}
          disabled={disabled}
          placeholder="For example: Principal engineer focused on developer tooling and workflows."
          className={SELECT_CLASS}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label htmlFor="quick-profile-info" className="text-xs font-medium text-kumo-subtle">
            Information style
          </label>
          <select
            id="quick-profile-info"
            className={SELECT_CLASS}
            disabled={disabled}
            value={answers.information}
            onChange={e => update('information', e.target.value as InformationPreference)}
          >
            {INFORMATION_OPTIONS.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="quick-profile-decisions" className="text-xs font-medium text-kumo-subtle">
            Decision support
          </label>
          <select
            id="quick-profile-decisions"
            className={SELECT_CLASS}
            disabled={disabled}
            value={answers.decisions}
            onChange={e => update('decisions', e.target.value as DecisionPreference)}
          >
            {DECISION_OPTIONS.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="quick-profile-communication" className="text-xs font-medium text-kumo-subtle">
            Writing voice
          </label>
          <select
            id="quick-profile-communication"
            className={SELECT_CLASS}
            disabled={disabled}
            value={answers.communication}
            onChange={e => update('communication', e.target.value as CommunicationPreference)}
          >
            {COMMUNICATION_OPTIONS.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="quick-profile-initiative" className="text-xs font-medium text-kumo-subtle">
            Agent initiative
          </label>
          <select
            id="quick-profile-initiative"
            className={SELECT_CLASS}
            disabled={disabled}
            value={answers.initiative}
            onChange={e => update('initiative', e.target.value as InitiativePreference)}
          >
            {INITIATIVE_OPTIONS.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="quick-profile-notes" className="text-xs font-medium text-kumo-subtle">
          Additional durable preferences (optional)
        </label>
        <Textarea
          id="quick-profile-notes"
          className="w-full"
          rows={2}
          disabled={disabled}
          value={answers.notes}
          onValueChange={value => update('notes', value)}
          placeholder="For example: Link primary sources and separate verified facts from assumptions."
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="primary"
          disabled={disabled || !compiled}
          onClick={() => onApply(compiled)}
        >
          Apply draft to editor
        </Button>
        <Button variant="ghost" disabled={disabled} onClick={onClose}>
          Close builder
        </Button>
      </div>
    </div>
  )
}
