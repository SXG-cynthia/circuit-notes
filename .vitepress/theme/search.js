import { h } from 'vue'

export function keywordsOf(query) {
  return [...new Set(query.trim().toLowerCase().split(/\s+/).filter(Boolean))]
}

// 按字面量匹配，电路符号 +、(、) 等不作为正则语法。
export function keywordPattern(words) {
  if (!words.length) return null
  const escaped = [...words].sort((a, b) => b.length - a.length)
    .map(word => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  return new RegExp(escaped.join('|'), 'gi')
}

export function MatchedText({ text, pattern }) {
  if (!pattern) return text
  const parts = []
  let offset = 0
  for (const match of text.matchAll(pattern)) {
    parts.push(text.slice(offset, match.index), h('mark', match[0]))
    offset = match.index + match[0].length
  }
  parts.push(text.slice(offset))
  return parts
}

// 同一段里的粗体、行内代码和链接可以组成一个词，不跨表格单元格或段落。
export function findRanges(root, pattern) {
  const ranges = []
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  let block, text = '', nodes = []
  function flush() {
    let i = 0
    for (const match of text.matchAll(pattern)) {
      const end = match.index + match[0].length
      const range = new Range()
      while (nodes[i].end <= match.index) i++
      range.setStart(nodes[i].node, match.index - nodes[i].start)
      while (nodes[i].end < end) i++
      range.setEnd(nodes[i].node, end - nodes[i].start)
      ranges.push(range)
    }
    text = ''
    nodes = []
  }
  while (walker.nextNode()) {
    const node = walker.currentNode
    const parent = node.parentElement
    if (!node.length || parent.closest('script,style,button,svg,mjx-container,.header-anchor,[aria-hidden="true"]') || !parent.getClientRects().length) continue
    const next = parent.closest('p,li,h1,h2,h3,h4,h5,h6,pre,th,td,blockquote,div')
    if (next !== block) flush()
    block = next
    nodes.push({ node, start: text.length, end: text.length + node.length })
    text += node.data
  }
  flush()
  return ranges
}
