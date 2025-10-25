import { getTemporaryAccessTokens } from '@/actions/getTemparoryAccessTokens'
import SchematicEmbed from './SchematicEmbed';
import React from 'react'

async function SchematicComponent({componentId}: {componentId?: string}) {
    if(!componentId){
        return null
    }

    const accessToken = await getTemporaryAccessTokens();

    if(!accessToken){
        throw Error("No Access Token FOund for user")
    }
  return (
    <SchematicEmbed accessToken={ accessToken } componentId={ componentId }></SchematicEmbed>
  )
}

export default SchematicComponent