import type { ModelSource } from '../../lib/models';
import { cn } from '../../lib/utils';

export default function ModelAlternate({ model, compact }: { model: ModelSource; compact?: boolean }) {
  return (
    <div className="mt-2 border-l border-paper/20 pl-2.5">
      <a href={model.href} target="_blank" rel="noopener noreferrer" className="label underline underline-offset-2 hover:text-patch">
        {model.source}
      </a>
      <p className={cn('mt-0.5 text-sm text-ash', compact && 'hidden sm:block')}>{model.does}</p>
    </div>
  );
}
