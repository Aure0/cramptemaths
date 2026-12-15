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
