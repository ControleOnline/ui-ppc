import React from 'react'
import UserAvatar from '@controleonline/ui-common/src/react/components/UserAvatar'

import useAssistantTheme from './useAssistantTheme'
import useAiAvatarUrl from './useAiAvatarUrl'
import { assistantText } from './assistantTexts'

/**
 * Photo of the company AI (or its initial on badgeBackground), app-community#2141. UserAvatar fetches the
 * private /files/.../download with the session on the web, so the photo never leaks to an anonymous <img>.
 */
const AiAvatar = ({ ai, size = 40, borderWidth = 1, style }) => {
  const { theme, currentCompany } = useAssistantTheme()
  const imageUrl = useAiAvatarUrl(ai?.people_id, currentCompany)

  return (
    <UserAvatar
      imageUrl={imageUrl}
      name={ai?.name || assistantText('label', 'aiFallback')}
      size={size}
      backgroundColor={theme.badgeBg}
      borderColor={theme.primary || theme.accent}
      borderWidth={borderWidth}
      textColor={theme.badgeText}
      style={style}
      useGravatar={false}
    />
  )
}

export default AiAvatar
