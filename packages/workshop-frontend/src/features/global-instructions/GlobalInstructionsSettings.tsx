import { Button, Textarea } from '@cloudflare/kumo'
import { useNavigate } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import { MAX_GLOBAL_INSTRUCTIONS_LENGTH } from '@gadgets/workshop-shared/api'
import { useAuthenticatedApi } from '../../AuthContext'
import { QuickProfileBuilder } from './QuickProfileBuilder'
import {
  RECOMMENDED_PROFILE_TOKENS,
  SOFT_WARN_PROFILE_TOKENS,
  buildProfileResearchPrompt,
  estimateProfileTokens,
} from './profileGenerator'

const GlobalInstructionsEditor = () => {
  const { authenticatedApi } = useAuthenticatedApi()
  const navigate = useNavigate()
  const [saved, setSaved] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState('')
  const [saving, setSaving] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [showBuilder, setShowBuilder] = useState(false)
  const [confirmClear, setConfirmClear] = useState(false)
  const [loadAttempt, setLoadAttempt] = useState(0)
  const mounted = useRef(false)

  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  useEffect(() => {
    let cancelled = false
    setSaved(null)
    setDraft('')
    setError(null)
    authenticatedApi.getOwnGlobalInstructions().then(value => {
      if (cancelled) return
      setSaved(value)
      setDraft(value)
    }).catch(() => {
      if (!cancelled) setError('Could not load your global profile. Try again.')
    })
    return () => { cancelled = true }
  }, [authenticatedApi, loadAttempt])

  const save = async (value: string) => {
    if (saving || value.length > MAX_GLOBAL_INSTRUCTIONS_LENGTH) return
    setSaving(true)
    setError(null)
    setStatus('')
    try {
      await authenticatedApi.setOwnGlobalInstructions(value)
      if (!mounted.current) return
      setSaved(value)
      setDraft(value)
      setConfirmClear(false)
      setStatus(value ? 'Saved. Applies to your next agent turn.' : 'Global profile cleared.')
    } catch {
      if (mounted.current) setError('Could not save your global profile. Your edits are still here.')
    } finally {
      if (mounted.current) setSaving(false)
    }
  }

  const startProfileWorkspace = async () => {
    if (generating || saving || saved === null) return
    setGenerating(true)
    setError(null)
    setStatus('')
    const overseer = authenticatedApi.newWorkspace()
    try {
      const prompt = buildProfileResearchPrompt(saved)
      const [chat, { id }] = await Promise.all([
        overseer.newChat(prompt, null, 'review'),
        overseer.getMetadata(),
      ])
      if (!mounted.current) return
      navigate({ to: '/workspace/$id', params: { id }, search: { chat } })
    } catch {
      if (mounted.current) {
        setError('Could not start a profile-generation workspace. Try again or use Quick builder.')
      }
    } finally {
      overseer[Symbol.dispose]()
      if (mounted.current) setGenerating(false)
    }
  }

  const tooLong = draft.length > MAX_GLOBAL_INSTRUCTIONS_LENGTH
  const estimatedTokens = estimateProfileTokens(draft)
  const overSoftTarget = estimatedTokens > SOFT_WARN_PROFILE_TOKENS
  const limit = MAX_GLOBAL_INSTRUCTIONS_LENGTH.toLocaleString()
  return (
    <section className="flex flex-col gap-3" aria-labelledby="global-instructions-heading">
      <h2 id="global-instructions-heading" className="px-1 text-xs font-medium uppercase tracking-wide text-kumo-subtle">
        Personal global profile
      </h2>
      <div className="flex flex-col gap-4 rounded-xl border border-kumo-line bg-kumo-base p-5">
        <p id="global-instructions-description" className="text-sm text-kumo-subtle">
          Compact personal defaults applied to your agent turns across workspaces. Task instructions and deployment policy take precedence.
        </p>
        <p className="text-sm text-kumo-subtle">
          Private to your account, but the model receives it and may disclose it in shared outputs. Do not store secrets here.
        </p>
        {saved === null ? (
          error ? <Button onClick={() => setLoadAttempt(n => n + 1)}>Retry loading profile</Button>
            : <p role="status" className="text-sm text-kumo-subtle">Loading profile…</p>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                loading={generating}
                disabled={saving || generating}
                onClick={startProfileWorkspace}
              >
                {saved.trim() ? 'Refresh from my work' : 'Generate from my work'}
              </Button>
              <Button
                variant="ghost"
                disabled={saving || generating}
                onClick={() => setShowBuilder(open => !open)}
              >
                {showBuilder ? 'Hide quick builder' : 'Quick builder'}
              </Button>
            </div>
            {showBuilder && (
              <QuickProfileBuilder
                disabled={saving || generating}
                onApply={compiled => {
                  setDraft(compiled)
                  setShowBuilder(false)
                  setConfirmClear(false)
                  setError(null)
                  setStatus('Draft ready below. Review it, then click Save profile.')
                }}
                onClose={() => setShowBuilder(false)}
              />
            )}
            <Textarea
              aria-label="Personal global profile"
              aria-describedby="global-instructions-description global-instructions-limit"
              className="w-full"
              rows={8}
              value={draft}
              onValueChange={value => { setDraft(value); setStatus(''); setConfirmClear(false) }}
              disabled={saving || generating}
              placeholder="For example: Lead with the answer, link primary sources, and keep summaries concise."
              error={tooLong ? `Reduce to ${limit} characters or fewer.` : undefined}
            />
            <p id="global-instructions-limit" className="text-xs text-kumo-subtle">
              ~{estimatedTokens.toLocaleString()} / {RECOMMENDED_PROFILE_TOKENS} recommended tokens ·{' '}
              {draft.length.toLocaleString()} / {limit} characters.
              {overSoftTarget
                ? ' Consider tightening this profile to keep recurring context small.'
                : ' Aim for durable, high-signal preferences; long profiles are never truncated.'}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="primary" loading={saving} disabled={saving || generating || tooLong || draft === saved}
                onClick={() => save(draft)}>Save profile</Button>
              <Button variant="ghost" disabled={saving || generating || draft === saved}
                onClick={() => { setDraft(saved); setError(null); setStatus(''); setConfirmClear(false) }}>
                Discard edits
              </Button>
              <Button variant="ghost" disabled={saving || generating || saved === ''}
                onClick={() => setConfirmClear(true)}>Clear saved profile</Button>
            </div>
            {confirmClear && (
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm text-kumo-subtle">Remove your saved profile from future turns?</p>
                <Button variant="destructive" disabled={saving} onClick={() => save('')}>Confirm clear</Button>
                <Button variant="ghost" disabled={saving} onClick={() => setConfirmClear(false)}>Cancel</Button>
              </div>
            )}
          </>
        )}
        {error && <p role="alert" className="text-sm text-kumo-danger">{error}</p>}
        {status && <p role="status" className="text-sm text-kumo-subtle">{status}</p>}
      </div>
    </section>
  )
}

/** A reconnect must confirm the account before mounting its private editor state. */
export const GlobalInstructionsSettings = () => {
  const { currentUser, isCurrentUserConfirmed } = useAuthenticatedApi()
  if (!isCurrentUserConfirmed || !currentUser) return null
  return <GlobalInstructionsEditor key={currentUser.id} />
}
