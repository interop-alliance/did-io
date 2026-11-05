/*!
 * Copyright (c) 2021 Digital Bazaar. All rights reserved.
 */
/**
 * A verification relationship expresses the relationship between the DID
 * subject and a verification method (such as a cryptographic public key).
 * Different verification relationships enable the associated verification
 * methods to be used for different purposes.
 *
 * @see https://w3c.github.io/did-core/#verification-relationships
 * @type {Set<string>}
 */
export const VERIFICATION_RELATIONSHIPS = new Set([
  'assertionMethod',
  'authentication',
  'capabilityDelegation',
  'capabilityInvocation',
  'keyAgreement'
])

/**
 * Maps a verification method `type` to the JSON-LD `@context` URL that
 * defines it, for drivers attaching a standalone `@context` to a
 * verification method node.
 */
export const contextsBySuite: ReadonlyMap<string, string> = new Map([
  [
    'Ed25519VerificationKey2018',
    'https://w3id.org/security/suites/ed25519-2018/v1'
  ],
  [
    'Ed25519VerificationKey2020',
    'https://w3id.org/security/suites/ed25519-2020/v1'
  ],
  ['Multikey', 'https://w3id.org/security/multikey/v1'],
  [
    'X25519KeyAgreementKey2019',
    'https://w3id.org/security/suites/x25519-2019/v1'
  ],
  [
    'X25519KeyAgreementKey2020',
    'https://w3id.org/security/suites/x25519-2020/v1'
  ],
  ['JsonWebKey2020', 'https://w3id.org/security/suites/jws-2020/v1']
])
