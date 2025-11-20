
import * as React from 'react';
import { BusinessPlanState } from '../types';

declare global {
    interface Window {
        marked: any;
    }
}

type SelectionRange = { start: number; end: number };

const expandSelectionToFullLines = (value: string, selection: SelectionRange): SelectionRange => {
    if (value.length === 0) return { start: 0, end: 0 };
    let start = Math.max(0, selection.start);
    let end = Math.max(0, selection.end);
    if (start > end) {
        [start, end] = [end, start];
    }
    const lineStart = value.lastIndexOf('\n', start - 1);
    const lineEnd = value.indexOf('\n', end);
    return {
        start: lineStart === -1 ? 0 : lineStart + 1,
        end: lineEnd === -1 ? value.length : lineEnd,
    };
};

const wrapSelectionWith = (value: string, selection: SelectionRange, wrapper: string) => {
    const { start, end } = selection;
    if (start === end) {
        const insertion = `${wrapper}${wrapper}`;
        const nextValue = `${value.slice(0, start)}${insertion}${value.slice(end)}`;
        const cursor = start + wrapper.length;
        return {
            value: nextValue,
            selectionStart: cursor,
            selectionEnd: cursor,
        };
    }
    const selected = value.slice(start, end);
    const nextValue = `${value.slice(0, start)}${wrapper}${selected}${wrapper}${value.slice(end)}`;
    return {
        value: nextValue,
        selectionStart: start + wrapper.length,
        selectionEnd: end + wrapper.length,
    };
};

const addPrefixToSelection = (
    value: string,
    selection: SelectionRange,
    prefixFn: (index: number) => string
) => {
    if (value.length === 0) {
        const prefix = prefixFn(0);
        return { value: prefix, selectionStart: prefix.length, selectionEnd: prefix.length };
    }
    const range = expandSelectionToFullLines(value, selection);
    const block = value.slice(range.start, range.end);
    const lines = block.split('\n');
    const updated = lines
        .map((line, idx) => {
            const trimmed = line.trimStart();
            return `${prefixFn(idx)}${trimmed}`;
        })
        .join('\n');
    const nextValue = `${value.slice(0, range.start)}${updated}${value.slice(range.end)}`;
    const delta = updated.length - block.length;
    return {
        value: nextValue,
        selectionStart: range.start,
        selectionEnd: range.end + delta,
    };
};

const applyHeadingPrefix = (value: string, selection: SelectionRange, prefix: string) => {
    if (value.length === 0) {
        return {
            value: `${prefix}`,
            selectionStart: prefix.length,
            selectionEnd: prefix.length,
        };
    }
    const lineRange = expandSelectionToFullLines(value, { start: selection.start, end: selection.start });
    const lineText = value.slice(lineRange.start, lineRange.end);
    const normalized = lineText.replace(/^#{1,6}\s*/, '').trimStart();
    const updatedLine = `${prefix}${normalized}`;
    const nextValue = `${value.slice(0, lineRange.start)}${updatedLine}${value.slice(lineRange.end)}`;
    const delta = updatedLine.length - (lineRange.end - lineRange.start);
    return {
        value: nextValue,
        selectionStart: lineRange.start,
        selectionEnd: lineRange.start + updatedLine.length,
    };
};

interface FormattingAction {
    key: string;
    label: string;
    icon: React.ReactNode;
    apply: (value: string, selection: SelectionRange) => { value: string; selectionStart: number; selectionEnd: number };
}

const formattingActions: FormattingAction[] = [
    {
        key: 'bold',
        label: 'Bold',
        icon: <span className="font-semibold">B</span>,
        apply: (value, selection) => wrapSelectionWith(value, selection, '**'),
    },
    {
        key: 'italic',
        label: 'Italic',
        icon: <span className="italic">I</span>,
        apply: (value, selection) => wrapSelectionWith(value, selection, '_'),
    },
    {
        key: 'quote',
        label: 'Quote',
        icon: <span className="text-sm">“”</span>,
        apply: (value, selection) => addPrefixToSelection(value, selection, () => '> '),
    },
    {
        key: 'bullet',
        label: 'Bulleted list',
        icon: <span className="text-lg leading-none">•</span>,
        apply: (value, selection) => addPrefixToSelection(value, selection, () => '- '),
    },
    {
        key: 'numbered',
        label: 'Numbered list',
        icon: <span className="text-sm">1.</span>,
        apply: (value, selection) => addPrefixToSelection(value, selection, (idx) => `${idx + 1}. `),
    },
    {
        key: 'heading',
        label: 'Heading',
        icon: <span className="text-sm font-semibold">H2</span>,
        apply: (value, selection) => applyHeadingPrefix(value, selection, '## '),
    },
    {
        key: 'code',
        label: 'Inline code',
        icon: <span className="text-xs font-mono">{'<>'}</span>,
        apply: (value, selection) => wrapSelectionWith(value, selection, '`'),
    },
];

interface BusinessPlanCanvasProps {
    data: BusinessPlanState;
    onDataChange: (field: keyof Omit<BusinessPlanState, 'sections'>, value: string) => void;
    onSectionChange: (sectionId: string, content: string) => void;
    editingSectionId: string | null;
    setEditingSectionId: (id: string | null) => void;
    isEditMode: boolean;
    onEnterEditMode?: () => void;
}

const AutoGrowTextarea: React.FC<{
    value: string;
    onChange: (value: string) => void;
    onBlur: () => void;
    'aria-label': string;
}> = ({ value, onChange, onBlur, ...props }) => {
    const textAreaRef = React.useRef<HTMLTextAreaElement>(null);
    const [localValue, setLocalValue] = React.useState(value);
    const selectionRef = React.useRef<SelectionRange>({ start: value.length, end: value.length });

    // Update local value when prop changes (from Firebase sync)
    React.useEffect(() => {
        setLocalValue(value);
        selectionRef.current = { start: value.length, end: value.length };
    }, [value]);

    React.useLayoutEffect(() => {
        if (textAreaRef.current) {
            textAreaRef.current.style.transition = 'none';
            textAreaRef.current.style.height = 'auto';
            const scrollHeight = textAreaRef.current.scrollHeight;
            textAreaRef.current.style.height = `${scrollHeight}px`;
             setTimeout(() => {
                if(textAreaRef.current) {
                    textAreaRef.current.style.transition = '';
                }
            }, 100);
        }
    }, [localValue]);

    React.useEffect(() => {
        if (textAreaRef.current) {
            textAreaRef.current.focus();
        }
    }, []);

    const handleBlur = () => {
        if (localValue !== value) {
            onChange(localValue);
        }
        onBlur();
    };

    const syncSelectionFromDom = () => {
        if (!textAreaRef.current) return;
        selectionRef.current = {
            start: textAreaRef.current.selectionStart,
            end: textAreaRef.current.selectionEnd,
        };
    };

    const handleFormatting = (action: FormattingAction) => {
        const result = action.apply(localValue, selectionRef.current);
        setLocalValue(result.value);
        requestAnimationFrame(() => {
            if (!textAreaRef.current) return;
            textAreaRef.current.focus();
            textAreaRef.current.selectionStart = result.selectionStart;
            textAreaRef.current.selectionEnd = result.selectionEnd;
            selectionRef.current = {
                start: result.selectionStart,
                end: result.selectionEnd,
            };
        });
    };

    return (
        <div className="rounded-xl border border-slate-700 bg-slate-900/40 shadow-inner">
            <div className="flex flex-wrap gap-2 border-b border-slate-700/60 px-3 py-2">
                {formattingActions.map((action) => (
                    <button
                        key={action.key}
                        type="button"
                        className="rounded-md border border-slate-600/70 px-2 py-1 text-xs font-semibold uppercase tracking-wide text-slate-200 hover:bg-slate-800 transition"
                        title={action.label}
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => handleFormatting(action)}
                    >
                        {action.icon}
                    </button>
                ))}
            </div>
            <textarea
                ref={textAreaRef}
                value={localValue}
                onChange={(e) => setLocalValue(e.target.value)}
                onBlur={handleBlur}
                onSelect={syncSelectionFromDom}
                onClick={syncSelectionFromDom}
                onKeyUp={syncSelectionFromDom}
                onMouseUp={syncSelectionFromDom}
                className="w-full p-4 bg-slate-900/20 dark:bg-slate-900/50 rounded-b-xl resize-none overflow-y-hidden text-slate-100 leading-relaxed focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-height duration-100 placeholder-slate-500"
                rows={1}
                {...props}
            />
        </div>
    );
};

const EditableField: React.FC<{label: string, value: string, onChange: (value: string) => void, disabled: boolean, onEnterEditMode?: () => void}> = ({label, value, onChange, disabled, onEnterEditMode}) => {
    const [localValue, setLocalValue] = React.useState(value);

    // Update local value when prop changes (from Firebase sync)
    React.useEffect(() => {
        setLocalValue(value);
    }, [value]);

    const handleFocus = () => {
        if (!disabled && onEnterEditMode) {
            onEnterEditMode();
        }
    };

    const handleBlur = () => {
        if (disabled) return;
        if (localValue !== value) {
            onChange(localValue);
        }
    };

    return (
        <div className="flex items-baseline space-x-3">
            <label htmlFor={label} className="font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">{label}:</label>
            <input 
                id={label}
                type="text" 
                value={localValue} 
                onChange={(e) => {
                    if (disabled) return;
                    setLocalValue(e.target.value);
                }}
                onFocus={handleFocus}
                onBlur={handleBlur}
                readOnly={disabled}
                aria-disabled={disabled}
                className={`w-full bg-transparent focus:outline-none p-1 -ml-1 rounded-md text-slate-700 dark:text-slate-300 ${disabled ? 'cursor-default' : 'focus:bg-slate-200 dark:focus:bg-slate-700 cursor-text'}`}
            />
        </div>
    );
};


const BusinessPlanCanvas: React.FC<BusinessPlanCanvasProps> = ({ data, onDataChange, onSectionChange, editingSectionId, setEditingSectionId, isEditMode, onEnterEditMode }) => {
  // Configure marked once on mount
  React.useEffect(() => {
    if (window.marked && typeof window.marked.setOptions === 'function') {
      window.marked.setOptions({
        breaks: true,  // Convert single \n to <br> (line breaks)
        gfm: true,     // GitHub Flavored Markdown features
      });
    }
  }, []);

  React.useEffect(() => {
    if (!isEditMode && editingSectionId) {
        setEditingSectionId(null);
    }
  }, [isEditMode, editingSectionId, setEditingSectionId]);

  const parseMarkdown = (text: string) => {
    if (!text) return { __html: '' };
    
    // Split by double newlines (\n\n) to identify paragraphs
    // Double newline = paragraph break (visual spacing)
    const paragraphBlocks = text.split(/\n\n+/);
    
    if (window.marked) {
      // Save current breaks setting
      const originalBreaks = (window.marked as any).getDefaults?.()?.breaks ?? true;
      
      // Temporarily disable breaks so marked doesn't convert single \n to <br>
      // We'll handle line breaks within paragraphs manually
      try {
        if (typeof window.marked.setOptions === 'function') {
          window.marked.setOptions({ breaks: false });
        }
      } catch (e) {
        // Ignore errors
      }
      
      const processedParagraphs = paragraphBlocks
        .map(block => block.trim())
        .filter(block => block.length > 0)
        .map((block, index, array) => {
          // First, replace single newlines with <br> for line breaks within paragraphs
          const blockWithBreaks = block.replace(/\n/g, '<br />');
          
          // Parse markdown (handles **bold**, *italic*, etc.)
          let parsed = '';
          try {
            parsed = window.marked.parse(blockWithBreaks);
          } catch (e) {
            // Fallback if parsing fails
            parsed = blockWithBreaks;
          }
          
          // Remove wrapping <p> tags that marked might add
          parsed = parsed.replace(/^<p>|<\/p>$/g, '').trim();
          
          // Wrap in <p> tag for proper paragraph spacing
          // Add margin-bottom except for the last paragraph
          const marginStyle = index < array.length - 1 ? 'margin-bottom: 1.5rem;' : '';
          return `<p style="${marginStyle}">${parsed}</p>`;
        });
      
      // Restore original breaks setting
      try {
        if (typeof window.marked.setOptions === 'function') {
          window.marked.setOptions({ breaks: originalBreaks });
        }
      } catch (e) {
        // Ignore errors
      }
      
      return { __html: processedParagraphs.join('') };
    }
    
    // Fallback: handle manually without marked
    const filteredBlocks = paragraphBlocks
      .map(block => block.trim())
      .filter(block => block.length > 0);
    
    const html = filteredBlocks
      .map((block, index) => {
        // Split by single newlines for line breaks within paragraph
        const lines = block.split(/\n/);
        // Add margin-bottom except for the last paragraph
        const marginStyle = index < filteredBlocks.length - 1 ? 'margin-bottom: 1.5rem;' : '';
        return `<p style="${marginStyle}">${lines.join('<br />')}</p>`;
      })
      .join('');
    
    return { __html: html || '' };
  };

  return (
    <div className="max-w-screen-xl mx-auto bg-white dark:bg-slate-800 p-6 sm:p-8 rounded-xl shadow-lg">
        <div className="bg-slate-50 dark:bg-slate-800/50 p-6 rounded-lg mb-8 border-l-4 border-indigo-500 space-y-4">
            <EditableField label="Status" value={data.status} onChange={(value) => onDataChange('status', value)} disabled={false} onEnterEditMode={!isEditMode ? onEnterEditMode : undefined} />
            <EditableField label="Focus" value={data.focus} onChange={(value) => onDataChange('focus', value)} disabled={false} onEnterEditMode={!isEditMode ? onEnterEditMode : undefined} />
            <EditableField label="Core Innovation" value={data.coreInnovation} onChange={(value) => onDataChange('coreInnovation', value)} disabled={false} onEnterEditMode={!isEditMode ? onEnterEditMode : undefined} />
        </div>

      {data.sections.map(section => (
        <section key={section.id} className="mb-8" aria-labelledby={`section-title-${section.id}`}>
            <h2 id={`section-title-${section.id}`} className="text-2xl font-bold text-slate-900 dark:text-white border-b-2 border-indigo-500 pb-2 mb-4">{section.title}</h2>
            
            {isEditMode && editingSectionId === section.id ? (
                 <AutoGrowTextarea
                    value={section.content}
                    onChange={(value) => onSectionChange(section.id, value)}
                    onBlur={() => setEditingSectionId(null)}
                    aria-label={`Content for ${section.title}`}
                />
            ) : (
                <div
                    onClick={() => {
                        if (!isEditMode && onEnterEditMode) {
                            onEnterEditMode();
                        }
                        setEditingSectionId(section.id);
                    }}
                    className={`prose prose-slate dark:prose-invert max-w-none p-3 rounded-md cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700/50`}
                    dangerouslySetInnerHTML={parseMarkdown(section.content)}
                />
            )}
        </section>
      ))}
    </div>
  );
};

export default BusinessPlanCanvas;