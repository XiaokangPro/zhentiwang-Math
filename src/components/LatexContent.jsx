import katex from 'katex'

function renderLatex(text) {
  if (!text) return ''
  return text.replace(/\$\$(.*?)\$\$/g, (_, math) => {
    try {
      return katex.renderToString(math, { displayMode: true, throwOnError: false })
    } catch { return math }
  }).replace(/\$(.*?)\$/g, (_, math) => {
    try {
      return katex.renderToString(math, { displayMode: false, throwOnError: false })
    } catch { return math }
  })
}

export default function LatexContent({ text, className = 'text-gray-800' }) {
  return (
    <div
      className={`leading-relaxed ${className}`}
      dangerouslySetInnerHTML={{ __html: renderLatex(text) }}
    />
  )
}
