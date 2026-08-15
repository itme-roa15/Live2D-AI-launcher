import { AppConfigSchema, type AppConfig } from './schema.js'

/** Returns a fully populated AppConfig with all defaults applied */
export function createDefaultConfig(overrides?: Partial<AppConfig>): AppConfig {
  return AppConfigSchema.parse(overrides ?? {})
}
