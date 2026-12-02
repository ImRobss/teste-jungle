import { CircleAlert, ImageIcon } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { toast } from 'sonner'

import { AvatarRequestSchema } from '@/shared/contracts'
import type { Session } from '@/shared/session'
import { Button } from '@/shared/ui/button'

import { useSetAvatar } from '../hooks'

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () =>
      typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Arquivo'))
    reader.onerror = () => reject(new Error('Não foi possível ler o arquivo.'))
    reader.readAsDataURL(file)
  })
}

/** Saved as soon as it is picked (its own endpoint), independent of the form's "Salvar". */
export function AvatarField({
  session,
  avatarUrl,
}: {
  session: Session
  avatarUrl: string | null
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const changeRef = useRef<HTMLButtonElement>(null)
  const [error, setError] = useState<string | null>(null)
  const errorId = useId()
  const avatar = useSetAvatar(session)
  // A ref, not state: picking a file and removing in the same frame must not both be sent.
  const locked = useRef(false)

  function send(dataUrl: string | null) {
    const parsed = AvatarRequestSchema.safeParse({ dataUrl })
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Imagem inválida')
      return
    }
    if (locked.current) return
    locked.current = true
    setError(null)
    avatar.mutate(parsed.data, {
      onSuccess: () => {
        toast.success(dataUrl ? 'Avatar atualizado.' : 'Avatar removido.')
        // "Remover" becomes disabled and would drop the focus.
        if (!dataUrl) changeRef.current?.focus()
      },
      onError: (e) => setError(`Não foi possível salvar o avatar. ${e.message}`),
      onSettled: () => {
        locked.current = false
      },
    })
  }

  return (
    <div role="group" aria-label="Avatar" className="flex min-w-0 flex-col">
      <span className="mb-2 text-sm leading-6">Avatar</span>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt="Seu avatar"
            width={50}
            height={50}
            className="size-[50px] rounded-full object-cover"
          />
        ) : (
          <span className="grid size-[50px] place-items-center rounded-full border border-border bg-surface-raised text-primary">
            <ImageIcon className="size-5" aria-hidden="true" />
          </span>
        )}
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          aria-label="Arquivo do avatar"
          onChange={(e) => {
            const file = e.target.files?.[0]
            // Picking the same file again must fire `change` too.
            e.target.value = ''
            if (file) {
              readAsDataUrl(file).then(send, () => setError('Não foi possível ler o arquivo.'))
            }
          }}
        />
        <Button
          ref={changeRef}
          type="button"
          aria-disabled={avatar.isPending}
          aria-label="Alterar avatar"
          aria-describedby={error ? errorId : undefined}
          className="px-6 font-bold"
          onClick={() => !avatar.isPending && inputRef.current?.click()}
        >
          {avatar.isPending ? 'Salvando…' : 'Alterar'}
        </Button>
        <Button
          type="button"
          variant="ghost"
          className="px-2"
          aria-label="Remover avatar"
          disabled={!avatarUrl}
          aria-disabled={avatar.isPending}
          onClick={() => !avatar.isPending && send(null)}
        >
          Remover
        </Button>
      </div>
      {error ? (
        <p
          id={errorId}
          role="alert"
          className="mt-1 flex items-start gap-1 text-xs text-destructive-foreground"
        >
          <CircleAlert className="mt-px size-3.5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      ) : null}
    </div>
  )
}
