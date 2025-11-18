
import * as React from 'react';
import { BusinessPlanState } from '../types';

declare global {
    interface Window {
        marked: any;
    }
}

interface BusinessPlanCanvasProps {
    data: BusinessPlanState;
    onDataChange: (field: keyof Omit<BusinessPlanState, 'sections'>, value: string) => void;
    onSectionChange: (sectionId: string, content: string) => void;
    editingSectionId: string | null;
    setEditingSectionId: (id: string | null) => void;
}

const AutoGrowTextarea: React.FC<{
    value: string;
    onChange: (value: string) => void;
    onBlur: () => void;
    'aria-label': string;
}> = ({ value, onChange, onBlur, ...props }) => {
    const textAreaRef = React.useRef<HTMLTextAreaElement>(null);
    const [localValue, setLocalValue] = React.useState(value);

    // Update local value when prop changes (from Firebase sync)
    React.useEffect(() => {
        setLocalValue(value);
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

    return (
        <textarea
            ref={textAreaRef}
            value={localValue}
            onChange={(e) => setLocalValue(e.target.value)}
            onBlur={handleBlur}
            className="w-full p-3 bg-slate-100 dark:bg-slate-700/50 rounded-md resize-none overflow-y-hidden text-slate-700 dark:text-slate-300 leading-relaxed focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-height duration-100"
            rows={1}
            {...props}
        />
    );
};

const EditableField: React.FC<{label: string, value: string, onChange: (value: string) => void}> = ({label, value, onChange}) => {
    const [localValue, setLocalValue] = React.useState(value);

    // Update local value when prop changes (from Firebase sync)
    React.useEffect(() => {
        setLocalValue(value);
    }, [value]);

    const handleBlur = () => {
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
                onChange={(e) => setLocalValue(e.target.value)}
                onBlur={handleBlur}
                className="w-full bg-transparent focus:outline-none p-1 -ml-1 rounded-md text-slate-700 dark:text-slate-300 focus:bg-slate-200 dark:focus:bg-slate-700"
            />
        </div>
    );
};


const BusinessPlanCanvas: React.FC<BusinessPlanCanvasProps> = ({ data, onDataChange, onSectionChange, editingSectionId, setEditingSectionId }) => {
  // Configure marked once on mount
  React.useEffect(() => {
    if (window.marked && typeof window.marked.setOptions === 'function') {
      window.marked.setOptions({
        breaks: true,  // Convert single \n to <br> (line breaks)
        gfm: true,     // GitHub Flavored Markdown features
      });
    }
  }, []);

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
            <EditableField label="Status" value={data.status} onChange={(value) => onDataChange('status', value)} />
            <EditableField label="Focus" value={data.focus} onChange={(value) => onDataChange('focus', value)} />
            <EditableField label="Core Innovation" value={data.coreInnovation} onChange={(value) => onDataChange('coreInnovation', value)} />
        </div>

      {data.sections.map(section => (
        <section key={section.id} className="mb-8" aria-labelledby={`section-title-${section.id}`}>
            <h2 id={`section-title-${section.id}`} className="text-2xl font-bold text-slate-900 dark:text-white border-b-2 border-indigo-500 pb-2 mb-4">{section.title}</h2>
            
            {editingSectionId === section.id ? (
                 <AutoGrowTextarea
                    value={section.content}
                    onChange={(value) => onSectionChange(section.id, value)}
                    onBlur={() => setEditingSectionId(null)}
                    aria-label={`Content for ${section.title}`}
                />
            ) : (
                <div
                    onClick={() => setEditingSectionId(section.id)}
                    className="prose prose-slate dark:prose-invert max-w-none p-3 rounded-md cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700/50"
                    dangerouslySetInnerHTML={parseMarkdown(section.content)}
                />
            )}
        </section>
      ))}
    </div>
  );
};

export default BusinessPlanCanvas;