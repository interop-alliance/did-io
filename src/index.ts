/*!
 * Copyright (c) 2021 Digital Bazaar, Inc. All rights reserved.
 */
export * from './did-io.js'

export { CachedResolver } from './CachedResolver.js'
export type {
  DidGenerationResult,
  DidMethodDriver,
  DidResolverDriver,
  CachedResolverOptions
} from './CachedResolver.js'

export { VERIFICATION_RELATIONSHIPS, contextsBySuite } from './constants.js'
export { deepClone } from './util.js'
