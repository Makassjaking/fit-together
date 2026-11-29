import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const nodeProcess = (globalThis as typeof globalThis & { process?: { env?: Record<string, string | undefined> } }).process
const repositoryName = nodeProcess?.env?.GITHUB_REPOSITORY?.split('/')[1]

export default defineConfig({
  base: nodeProcess?.env?.GITHUB_ACTIONS === 'true' && repositoryName
    ? `/${repositoryName}/`
    : '/',
  plugins: [react()],
})
