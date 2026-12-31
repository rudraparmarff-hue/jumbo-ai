import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import rehypeHighlight from 'rehype-highlight';
import { Check, Copy } from 'lucide-react';

function CodeBlock({ children, className = '' }) {
  const [copied, setCopied] = useState(false);
  const code = String(children).replace(/\n$/, '');
  const language = className.match(/language-([\w-]+)/)?.[1] || 'code';

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="code-shell">
      <div className="code-topline">
        <span>{language}</span>
        <button className="code-copy" onClick={copy} type="button" aria-label="Copy code">
          {copied ? <Check size={13} /> : <Copy size={13} />}
          {copied ? 'Copied' : 'Copy code'}
        </button>
      </div>
      <pre><code className={className}>{children}</code></pre>
    </div>
  );
}

export default function MarkdownContent({ content }) {
  return (
    <div className="markdown-content">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex, rehypeHighlight]}
        components={{
          pre({ children }) {
            const codeElement = Array.isArray(children) ? children[0] : children;
            const className = codeElement?.props?.className || '';
            const code = codeElement?.props?.children ?? codeElement?.props?.value ?? '';
            return <CodeBlock className={className}>{code}</CodeBlock>;
          },
          table({ children }) { return <div className="table-scroll"><table>{children}</table></div>; },
          a({ href, children, ...props }) { return <a href={href} target="_blank" rel="noreferrer" {...props}>{children}</a>; },
        }}
      >
        {content || ''}
      </ReactMarkdown>
    </div>
  );
}
