import { copyFileSync, realpathSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig } from 'vitepress'
import { home, noteMarkdown } from './notes.mjs'

const base = process.env.NOTES_BASE || '/'

export default defineConfig({
  lang: 'zh-CN',
  title: '电路笔记 blog',
  description: '从电路模块到芯片应用的学习笔记',
  base,
  srcDir: 'note',
  rewrites: { [home]: 'index.md' },
  appearance: false,
  vite: {
    // 本机依赖通过目录联接安装，开发时只额外开放该字体包的分片目录。
    server: { fs: { allow: [realpathSync('node_modules/lxgw-wenkai-webfont/files')] } }
  },
  head: [
    ['meta', { name: 'color-scheme', content: 'dark light' }],
    ['script', {}, `(() => {
      let mode = 'night';
      try { mode = localStorage.getItem('circuit-notes:mode') || mode } catch {}
      document.documentElement.dataset.theme = ['day','leaf','night'].includes(mode) ? mode : 'night';
    })()`]
  ],
  markdown: {
    math: true,
    headers: { level: [2, 3, 4] },
    config: noteMarkdown
  },
  buildEnd({ outDir }) {
    for (const file of ['OFL.txt', 'LICENSE']) {
      copyFileSync(join('node_modules/lxgw-wenkai-webfont', file), join(outDir, `LXGW-WenKai-${file}`))
    }
  },
  themeConfig: {
    repository: process.env.GITHUB_REPOSITORY ? `https://github.com/${process.env.GITHUB_REPOSITORY}` : ''
  }
})
