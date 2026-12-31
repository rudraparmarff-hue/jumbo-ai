import { Code2, Lightbulb, PenLine, GraduationCap, ArrowUpRight, Sparkles } from 'lucide-react';

const suggestions = [
  { icon: Lightbulb, title: 'Explain something', detail: 'Make a tricky concept simple', prompt: 'Explain photosynthesis in simple terms, with a helpful analogy.' },
  { icon: Code2, title: 'Build with code', detail: 'Turn an idea into a project', prompt: 'Help me build a modern personal portfolio website. Start with a simple plan and then the code.' },
  { icon: PenLine, title: 'Write anything', detail: 'Find the right words', prompt: 'Help me write a clear, engaging introduction for a new project.' },
  { icon: GraduationCap, title: 'Study smarter', detail: 'Learn one step at a time', prompt: 'Teach me how to solve linear equations, with an example and a short practice question.' },
];

export default function EmptyState({ onSuggestion }) {
  return (
    <div className="welcome-state">
      <div className="welcome-orb"><Sparkles size={22} /></div>
      <div className="welcome-eyebrow">A LITTLE MORE CLARITY STARTS HERE</div>
      <h1>What’s on your <span>mind?</span></h1>
      <p className="welcome-subtitle">Ask, explore, create, or figure something out. Let’s make it happen.</p>
      <div className="suggestion-grid">
        {suggestions.map(({ icon: Icon, title, detail, prompt }) => (
          <button className="suggestion-card" key={title} onClick={() => onSuggestion(prompt)}>
            <span className="suggestion-icon"><Icon size={18} /></span>
            <span className="suggestion-text"><strong>{title}</strong><small>{detail}</small></span>
            <ArrowUpRight className="suggestion-arrow" size={15} />
          </button>
        ))}
      </div>
      <div className="welcome-footnote"><span className="tiny-sparkle">✦</span> Curious minds welcome. Big ideas too.</div>
    </div>
  );
}
