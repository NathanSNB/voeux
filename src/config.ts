import raw from '../voeux.config.json'

export type AudioConfig = {
  sfx: boolean
  sfxVolume: number
}

export type SiteConfig = {
  from: string
  siteTitle: string
  siteUrl: string
  requireSignature: boolean
  contractTitle: string
  contractText: string
  signatureLabel: string
  signedLabel: string
  audio: AudioConfig
}

export const config = raw as SiteConfig
