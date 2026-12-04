import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { api, setAccessToken, setUnauthorizedHandler } from '@/api/client'

const defaultAdapter = api.defaults.adapter

afterEach(() => {
  cleanup()
  setAccessToken(null)
  setUnauthorizedHandler(null)
  api.defaults.adapter = defaultAdapter
})
