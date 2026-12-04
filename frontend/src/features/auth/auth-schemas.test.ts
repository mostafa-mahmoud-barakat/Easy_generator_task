import { describe, expect, it } from 'vitest'
import { signInSchema, signUpSchema } from '@/features/auth/auth-schemas'

const password = ' Password1! '

describe('auth schemas', () => {
  it('normalizes signup email and name and leaves the password unchanged', () => {
    expect(
      signUpSchema.parse({
        email: '  Ada@Example.com ',
        name: '  Ada Lovelace  ',
        password,
      }),
    ).toEqual({
      email: 'ada@example.com',
      name: 'Ada Lovelace',
      password,
    })
  })

  it('rejects a password whose only non-alphanumeric character is whitespace', () => {
    expect(
      signUpSchema.safeParse({
        email: 'ada@example.com',
        name: 'Ada Lovelace',
        password: 'Pass word1',
      }).success,
    ).toBe(false)
  })

  it('accepts a lowercase password that meets the character classes', () => {
    expect(
      signUpSchema.safeParse({
        email: 'ada@example.com',
        name: 'Ada Lovelace',
        password: 'password1!',
      }).success,
    ).toBe(true)
  })

  it('does not apply signup complexity rules to signin', () => {
    expect(signInSchema.parse({ email: '  Ada@Example.com ', password: 'short' })).toEqual({
      email: 'ada@example.com',
      password: 'short',
    })
  })

  it('rejects an empty signin password and a password above 128 characters', () => {
    expect(signInSchema.safeParse({ email: 'ada@example.com', password: '' }).success).toBe(false)
    expect(
      signInSchema.safeParse({ email: 'ada@example.com', password: `${'a'.repeat(129)}` }).success,
    ).toBe(false)
  })
})
