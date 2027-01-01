import raw from '../voeux.config.json'

export type TrackId = 'gymnopedie' | 'clair-de-lune' | 'traumerei' | 'canon'

export type AudioConfig = {
  sfx: boolean
  music: boolean
  track: TrackId
  musicVolume: number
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
