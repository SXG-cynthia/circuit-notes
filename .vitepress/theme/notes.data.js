import { createContentLoader } from 'vitepress'
import MarkdownIt from 'markdown-it'
import { statSync } from 'node:fs'
import { posix } from 'node:path'
import { localLink, pageUrl } from '../notes.mjs'

const parser = new MarkdownIt()
// 旧笔记没有 frontmatter，在站点侧补齐展示信息。新笔记可直接写 category、tags、date。
const legacy = {
  '施密特迟滞回差电路.md': ['2026-12-11', '施密特触发器', '正反馈'],
  '恒流源负载共源极反相放大器.md': ['2026-12-09', 'MOS 管', '电平转换'],
  '互补推挽输出级.md': ['2026-12-09', 'MOS 管', '推挽输出'],
  '基于TC4427的.md': ['2026-12-11', 'MOS 管', '栅极驱动']
}

function readNote({ src, url, frontmatter }) {
  const file = url.slice(1).replace(/\.html$/, '.md').replace(/\/$/, '/index.md') || 'index.md'
  const [date, ...tags] = legacy[file] || []
  const tokens = parser.parse(src.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, ''), {})
  const heading = tokens.findIndex(t => t.type === 'heading_open' && t.tag === 'h1')
  const rawTitle = heading >= 0 ? tokens[heading + 1].content : ''
  const title = frontmatter.title || rawTitle.replace(/^【模块】\s*/, '') || posix.basename(file, '.md')
  const links = new Set()
  const lines = []
  for (const token of tokens) {
    if (token.type === 'fence') lines.push(token.content)
    if (token.type !== 'inline') continue
    const words = []
    for (const child of token.children) {
      if (child.type === 'text' || child.type === 'code_inline') words.push(child.content)
      if (child.type === 'link_open') {
        const target = localLink(child.attrGet('href'), file)
        if (target && target.url !== pageUrl(file)) links.add(target.url)
      }
    }
    lines.push(words.join(''))
  }
  const group = file.includes('/') ? posix.dirname(file)
    : rawTitle.startsWith('【模块】') ? '电路模块'
    : file === '基于TC4427的.md' ? '芯片应用' : '其他笔记'
  const stamp = frontmatter.date || date || statSync('note/' + file).mtime
  return {
    file, title, url: pageUrl(file),
    group: String(frontmatter.category || group),
    tags: [].concat(frontmatter.tags || tags).map(String),
    date: stamp instanceof Date ? stamp.toISOString().slice(0, 10) : String(stamp).slice(0, 10),
    links: [...links], text: lines.join(' ').replace(/\s+/g, ' ')
  }
}

export default createContentLoader('**/*.md', {
  includeSrc: true,
  transform(pages) {
    const notes = pages.map(readNote)
    const order = new Map(Object.keys(legacy).map((file, i) => [file, i]))
    const rank = note => order.get(note.file) ?? order.size
    return notes.sort((a, b) => rank(a) - rank(b) || a.file.localeCompare(b.file, 'zh-CN'))
  }
})
