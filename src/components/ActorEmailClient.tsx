'use client'

import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import { useActorEmail } from '@/lib/useActorEmail'

export default function ActorEmailClient() {
  const actor = useActorEmail('')

  return (
    <div className="flex items-center gap-2">
      <div className="hidden text-xs text-slate-500 md:block">Пользователь:</div>
      <div className="w-[220px]">
        <Input
          value={actor.email}
          onChange={(e) => actor.setEmail(e.target.value)}
          placeholder="you@example.com"
          aria-label="Текущий пользователь"
        />
      </div>
      <Button variant="secondary" size="sm" type="button" onClick={actor.clear}>
        Очистить
      </Button>
    </div>
  )
}
