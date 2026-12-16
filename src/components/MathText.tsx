import React from 'react';
import katex from 'katex';
import { parseMathSegments, splitMathSegmentsIntoBlocks } from '../utils/mathParser';
import { KATEX_MACROS, normalizeLatexInlineText } from '../utils/latexCompiler';

interface MathTextProps {
  text: string;
  className?: string;
  as?: 'div' | 'span' | 'p';
}

function renderLatex(latex: string, displayMode: boolean): string {
  return katex.renderToString(latex, {
    displayMode,
    throwOnError: false,
    strict: 'ignore',
    trust: false,
    macros: KATEX_MACROS,
  });
}

export const MathText: React.FC<MathTextProps> = ({ text, className = '', as = 'div' }) => {
  const normalized = normalizeLatexInlineText(text);
  const segments = parseMathSegments(normalized);

  if (as === 'span') {
    return (
      <span className={className}>
        {segments.map((seg, idx) => {
          if (seg.type === 'text') {
            return <React.Fragment key={idx}>{seg.content}</React.Fragment>;
          }
          const html = renderLatex(seg.content, seg.type === 'display-math');
          return (
            <span
              key={idx}
              className={seg.type === 'display-math' ? 'block my-2.5 overflow-x-auto' : 'inline'}
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        })}
      </span>
    );
  }

  const blocks = splitMathSegmentsIntoBlocks(segments);
  const Wrapper = as;

  return (
    <Wrapper className={className}>
      {blocks.map((block, blockIdx) => {
        const isLast = blockIdx === blocks.length - 1;
        if (block.kind === 'display') {
          const html = renderLatex(block.content, true);
          return (
            <span
              key={blockIdx}
              className={`block overflow-x-auto py-1 ${isLast ? 'mt-2' : 'my-2.5'}`}
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        }

        const firstSeg = block.segments[0];
        let bulletMarker: string | null = null;
        let renderSegments = block.segments;

        if (firstSeg && firstSeg.type === 'text') {
          const bulletMatch = firstSeg.content.match(/^(\s*•\s+|\s*\d+[.)]\s+)/);
          if (bulletMatch) {
            bulletMarker = bulletMatch[1].trim();
            const restText = firstSeg.content.slice(bulletMatch[0].length);
            renderSegments = [
              ...(restText ? [{ type: 'text' as const, content: restText }] : []),
              ...block.segments.slice(1),
            ];
          }
        }

        if (bulletMarker) {
          return (
            <span
              key={blockIdx}
              className={`flex items-baseline gap-2.5 pl-1 ${isLast ? '' : 'mb-2'}`}
            >
              <span
                className="shrink-0 font-mono text-[13px] font-semibold text-zinc-500 dark:text-slate-400 select-none min-w-[1.25rem]"
                aria-hidden="true"
              >
                {bulletMarker}
              </span>
              <span className="min-w-0 flex-1">
                {renderSegments.map((seg, idx) => {
                  if (seg.type === 'text') {
                    return <React.Fragment key={idx}>{seg.content}</React.Fragment>;
                  }
                  const html = renderLatex(seg.content, false);
                  return (
                    <span
                      key={idx}
                      className="inline"
                      dangerouslySetInnerHTML={{ __html: html }}
                    />
                  );
                })}
              </span>
            </span>
          );
        }

        return (
          <span key={blockIdx} className={isLast ? 'block' : 'block mb-2'}>
            {block.segments.map((seg, idx) => {
              if (seg.type === 'text') {
                return <React.Fragment key={idx}>{seg.content}</React.Fragment>;
              }
              const html = renderLatex(seg.content, false);
              return (
                <span
                  key={idx}
                  className="inline"
                  dangerouslySetInnerHTML={{ __html: html }}
                />
              );
            })}
          </span>
        );
      })}
    </Wrapper>
  );
};
