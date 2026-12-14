import { existsSync } from 'node:fs'
import { posix, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const home = '施密特迟滞回差电路.md'
const source = fileURLToPath(new URL('../note/', import.meta.url))

// 所有路径都相对于笔记源目录；首页不需要另建一份 Markdown。
export function pageUrl(file) {
  if (file === home) return '/'
  return '/' + file.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '.html')
}

export function localLink(href, file) {
  if (!href || /^(?:[a-z]+:|#|\/\/)/i.test(href)) return
  const path = href.split(/[?#]/, 1)[0]
  if (!/\.md$/i.test(path)) return
  const decoded = decodeURI(path)
  const legacy = file === '基于TC4427的.md' && decoded.startsWith('../电路模块/')
  const target = legacy ? posix.basename(decoded) : posix.resolve('/', posix.dirname(file), decoded).slice(1)
  return { url: pageUrl(target), suffix: href.slice(path.length) }
}

export function noteMarkdown(md) {
  md.core.ruler.after('inline', 'note-paths', state => {
    const file = state.env.relativePath || ''
    for (const token of state.tokens) {
      for (const item of token.children || []) {
        if (item.type === 'link_open') {
          const link = localLink(item.attrGet('href'), file)
          if (link) item.attrSet('href', encodeURI(link.url) + link.suffix)
        }
        if (item.type !== 'image') continue
        const src = item.attrGet('src') || ''
        if (!/^\.\/assets\/[^/]+$/.test(src)) continue
        const name = decodeURI(src.slice('./assets/'.length))
        const folder = resolve(source, posix.dirname(file))
        if (existsSync(resolve(folder, 'assets', name))) continue
        if (existsSync(resolve(folder, 'pic', name))) {
          item.attrSet('src', './pic/' + encodeURIComponent(name))
        } else {
          item.type = 'html_inline'
          item.content = `<span class="missing-image">原图待补：${md.utils.escapeHtml(name)}</span>`
          item.children = null
        }
      }
    }
  })
  md.renderer.rules.table_open = () => '<div class="table-wrap"><table>\n'
  md.renderer.rules.table_close = () => '</table></div>\n'
}
