// @vitest-environment jsdom
/* eslint-disable react/react-in-jsx-scope */
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { MAX_GLOBAL_INSTRUCTIONS_LENGTH } from '@gadgets/workshop-shared/api'
import { GlobalInstructionsSettings } from './GlobalInstructionsSettings'

const get = vi.fn<() => Promise<string>>()
const set = vi.fn<(value: string) => Promise<void>>()
const newChat = vi.fn<() => Promise<number>>()
const getMetadata = vi.fn<() => Promise<{ id: string }>>()
const dispose = vi.fn<() => void>()
const newWorkspace = vi.fn<() => {
  newChat: typeof newChat
  getMetadata: typeof getMetadata
  [Symbol.dispose]: typeof dispose
}>(() => ({
  newChat,
  getMetadata,
  [Symbol.dispose]: dispose,
}))
const navigate = vi.fn<(options: unknown) => void>()
let auth: {
  authenticatedApi: object
  currentUser: { id: string } | null
  isCurrentUserConfirmed: boolean
}
vi.mock('../../AuthContext', () => ({ useAuthenticatedApi: () => auth }))
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => navigate }))
let container: HTMLDivElement
let root: Root
const render = () => act(async () => { root.render(<GlobalInstructionsSettings />) })
const button = (text: string) => [...container.querySelectorAll('button')]
  .find(b => b.textContent === text)!
const edit = (value: string) => act(async () => {
  const textarea = container.querySelector('textarea')!
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(textarea, value)
  textarea.dispatchEvent(new Event('input', { bubbles: true }))
})

beforeEach(() => {
  get.mockReset().mockResolvedValue('Be concise.')
  set.mockReset().mockResolvedValue(undefined)
  newChat.mockReset().mockResolvedValue(42)
  getMetadata.mockReset().mockResolvedValue({ id: 'ws-profile' })
  dispose.mockReset()
  newWorkspace.mockClear()
  navigate.mockReset()
  auth = {
    authenticatedApi: {
      getOwnGlobalInstructions: get,
      setOwnGlobalInstructions: set,
      newWorkspace,
    },
    currentUser: { id: 'alice' }, isCurrentUserConfirmed: true,
  }
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
})
afterEach(async () => {
  await act(async () => root.unmount())
  container.remove()
})

it('loads, saves, discards edits, and requires confirmation before clearing saved defaults', async () => {
  await render()
  expect(container.querySelector('textarea')?.value).toBe('Be concise.')
  await edit('Use British English.')
  await act(async () => button('Save profile').click())
  expect(set).toHaveBeenLastCalledWith('Use British English.')
  await edit('Unsaved text')
  await act(async () => button('Discard edits').click())
  expect(container.querySelector('textarea')?.value).toBe('Use British English.')
  await act(async () => button('Clear saved profile').click())
  expect(set).toHaveBeenCalledTimes(1)
  await act(async () => button('Cancel').click())
  expect(container.querySelector('textarea')?.value).toBe('Use British English.')
  await act(async () => button('Clear saved profile').click())
  await act(async () => button('Confirm clear').click())
  expect(set).toHaveBeenLastCalledWith('')
  expect(container.querySelector('textarea')?.value).toBe('')
})

it('compiles a quick builder draft into the editor without auto-saving', async () => {
  get.mockResolvedValueOnce('')
  await render()
  await act(async () => button('Quick builder').click())
  const roleInput = container.querySelector('#quick-profile-about') as HTMLInputElement
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(roleInput, 'Systems engineer.')
    roleInput.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await act(async () => button('Apply draft to editor').click())
  expect(set).not.toHaveBeenCalled()
  expect(container.querySelector('textarea')?.value).toContain('# About me\nSystems engineer.')
  expect(container.querySelector('[role="status"]')?.textContent).toContain('Save profile')
})

it('launches a private workspace to generate a profile from authorized tools and disposes its stub', async () => {
  get.mockResolvedValueOnce('')
  await render()
  await act(async () => button('Generate from my work').click())
  expect(newWorkspace).toHaveBeenCalledTimes(1)
  expect(newChat).toHaveBeenCalledWith(expect.stringContaining('connected resources'), null, 'review')
  expect(dispose).toHaveBeenCalledTimes(1)
  expect(navigate).toHaveBeenCalledWith({
    to: '/workspace/$id',
    params: { id: 'ws-profile' },
    search: { chat: 42 },
  })
})

it('disposes the workspace stub and shows a safe error when profile workspace creation fails', async () => {
  newChat.mockRejectedValueOnce(new Error('internal failure detail'))
  await render()
  await act(async () => button('Refresh from my work').click())
  expect(dispose).toHaveBeenCalledTimes(1)
  expect(navigate).not.toHaveBeenCalled()
  expect(container.querySelector('[role="alert"]')?.textContent).toContain('Could not start a profile-generation workspace')
  expect(container.textContent).not.toContain('internal failure detail')
})

it('keeps failed edits and rejects an over-limit paste without silently truncating it', async () => {
  await render()
  const oversized = 'x'.repeat(MAX_GLOBAL_INSTRUCTIONS_LENGTH + 1)
  await edit(oversized)
  expect(container.querySelector('textarea')?.value).toBe(oversized)
  expect(button('Save profile').disabled).toBe(true)
  expect(set).not.toHaveBeenCalled()
  set.mockRejectedValueOnce(new Error('private error detail'))
  await edit('Keep this edit')
  await act(async () => button('Save profile').click())
  expect(container.querySelector('textarea')?.value).toBe('Keep this edit')
  expect(container.querySelector('[role="alert"]')?.textContent).toContain('Your edits are still here')
  expect(container.textContent).not.toContain('private error detail')
})

it('does not show a stale account document while a new session is being confirmed', async () => {
  let resolveOld!: (value: string) => void
  get.mockReturnValueOnce(new Promise(resolve => { resolveOld = resolve }))
  await render()
  auth = { ...auth, isCurrentUserConfirmed: false }
  await render()
  expect(container.querySelector('textarea')).toBeNull()
  await act(async () => resolveOld('Alice private defaults'))
  get.mockResolvedValue('Bob private defaults')
  auth = { ...auth, currentUser: { id: 'bob' }, isCurrentUserConfirmed: true }
  await render()
  expect(container.querySelector('textarea')?.value).toBe('Bob private defaults')
  expect(container.textContent).not.toContain('Alice private defaults')
})

it('does not render an editable blank document after a failed read, and can retry', async () => {
  get.mockRejectedValueOnce(new Error('read failed'))
  await render()
  expect(container.querySelector('textarea')).toBeNull()
  expect(set).not.toHaveBeenCalled()
  await act(async () => button('Retry loading profile').click())
  expect(container.querySelector('textarea')?.value).toBe('Be concise.')
})
