import { useEffect, useState } from 'react'
import { useStore } from '@store'
import { resolveFileImageUrl } from '@controleonline/ui-common/src/react/utils/fileUrl'

import { normalizeId } from './assistantRules'

/**
 * Photo of the company AI (app-community#2141): the AI is a person (ticket-attendance › ai_people) and
 * its photo is that person's avatar (people_media of type "avatar", the same one as the profile photo,
 * uploaded in ui-crm#154). Empty string while loading or without a photo: the button shows the initial.
 */
const useAiAvatarUrl = (peopleId, company) => {
  const peopleActions = useStore('people')?.actions
  const [url, setUrl] = useState('')
  const id = normalizeId(peopleId)

  useEffect(() => {
    setUrl('')
    if (!id || typeof peopleActions?.getPeopleMedia !== 'function') return undefined
    let cancelled = false
    Promise.resolve(peopleActions.getPeopleMedia({ people: `/people/${id}`, 'mediaType.type': 'avatar', itemsPerPage: 1 }))
      .then(result => {
        if (cancelled) return
        const items = Array.isArray(result) ? result : result?.member || result?.['hydra:member'] || []
        const file = items[0]?.file
        setUrl(file ? resolveFileImageUrl(file, { company }) || '' : '')
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [company, id, peopleActions])

  return url
}

export default useAiAvatarUrl
