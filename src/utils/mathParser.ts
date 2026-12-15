export interface MathSegment {
  type: 'text' | 'inline-math' | 'display-math';
  content: string;
}

export type MathRenderBlock =
  | { kind: 'display'; content: string }
  | { kind: 'line'; segments: MathSegment[] };

/**
 * Splits a string containing LaTeX math delimited by `$$...$$` (display)
 * and `$...$` (inline) into typed segments while preserving escaped `\$`.
 */
export function parseMathSegments(input: string): MathSegment[] {
  if (!input) return [];

  const segments: MathSegment[] = [];
  let textBuffer = '';
  let i = 0;

  const flushText = () => {
    if (textBuffer.length > 0) {
      segments.push({ type: 'text', content: textBuffer });
      textBuffer = '';
    }
  };

  while (i < input.length) {
    // Handle escaped dollar sign
    if (input[i] === '\\' && input[i + 1] === '$') {
      textBuffer += '$';
      i += 2;
      continue;
    }

    // Handle display math $$...$$ (supports multi-line environments such as aligned/pmatrix/cases)
    if (input[i] === '$' && input[i + 1] === '$') {
      const endIndex = input.indexOf('$$', i + 2);
      if (endIndex !== -1) {
        flushText();
        const mathContent = input.slice(i + 2, endIndex).trim();
        if (mathContent.length > 0) {
          segments.push({ type: 'display-math', content: mathContent });
        }
        i = endIndex + 2;
        continue;
      }
    }

    // Handle inline math $...$
    if (input[i] === '$') {
      let j = i + 1;
      let found = -1;
      while (j < input.length) {
        if (input[j] === '\\' && input[j + 1] === '$') {
          j += 2;
          continue;
        }
        if (input[j] === '$') {
          found = j;
          break;
        }
        j += 1;
      }

      if (found !== -1 && found > i + 1) {
        flushText();
        segments.push({
          type: 'inline-math',
          content: input.slice(i + 1, found).trim(),
        });
        i = found + 1;
        continue;
      }
    }

    textBuffer += input[i];
    i += 1;
  }

  flushText();
  return segments;
}

/**
 * Converts parsed math segments into renderable visual blocks so that:
 * - Multi-line display equations (`$$...$$`) stay intact and are NEVER split by `\n`.
 * - Newlines inside plain text segments produce clean separate lines/paragraphs.
 */
export function splitMathSegmentsIntoBlocks(segments: MathSegment[]): MathRenderBlock[] {
  const blocks: MathRenderBlock[] = [];
  let currentLine: MathSegment[] = [];

  const flushLine = () => {
    const hasNonWhitespace = currentLine.some(
      (s) => s.type !== 'text' || s.content.trim().length > 0
    );
    if (hasNonWhitespace) {
      blocks.push({ kind: 'line', segments: currentLine });
    }
    currentLine = [];
  };

  for (const seg of segments) {
    if (seg.type === 'display-math') {
      flushLine();
      blocks.push({ kind: 'display', content: seg.content });
      continue;
    }

    if (seg.type === 'inline-math') {
      currentLine.push(seg);
      continue;
    }

    // Split text segments on newlines
    const parts = seg.content.split('\n');
    for (let idx = 0; idx < parts.length; idx++) {
      if (parts[idx].length > 0) {
        currentLine.push({ type: 'text', content: parts[idx] });
      }
      if (idx < parts.length - 1) {
        flushLine();
      }
    }
  }

  flushLine();
  return blocks;
}
