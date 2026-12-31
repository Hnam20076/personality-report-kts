/**
 * Bộ hậu kiểm văn phong theo skill /humanizer và cổng đo độ tương đồng ngôn từ.
 * Mục tiêu: loại bỏ dấu hiệu văn phong AI và đo tỷ lệ trùng lặp 5-gram với báo cáo cũ.
 */

export interface HumanizerAudit {
  cleanedText: string;
  tellsFound: string[];
  headings: string[];
}

const AI_TELL_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  {
    label: 'Cấu trúc "không chỉ... mà còn..." (not X but Y)',
    regex: /không\s+chỉ[^.!?\n]{2,80}mà\s+còn/gi,
  },
  {
    label: 'Mở bài dàn dựng ("Hãy cùng khám phá / tìm hiểu")',
    regex: /(hãy\s+cùng\s+(khám\s+phá|tìm\s+hiểu|đi\s+sâu)|trong\s+bối\s+cảnh\s+hiện\s+nay|trong\s+thời\s+đại\s+công\s+nghệ)/gi,
  },
  {
    label: "Từ sáo rỗng AI (then chốt / bức tranh toàn cảnh / minh chứng sống động)",
    regex: /(bức\s+tranh\s+toàn\s+cảnh|minh\s+chứng\s+sống\s+động|đóng\s+vai\s+trò\s+vô\s+cùng\s+quan\s+trọng|chìa\s+khóa\s+then\s+chốt|hành\s+trình\s+chinh\s+phục)/gi,
  },
  {
    label: "Câu kết hô khẩu hiệu một dòng",
    regex: /^\s*(đó\s+mới\s+chính\s+là|hãy\s+nhớ\s+rằng|tương\s+lai\s+rộng\s+mở)[^.\n]*\.?\s*$/gim,
  },
  {
    label: "Tàn dư chatbot (Hy vọng bài viết này hữu ích / Dưới đây là)",
    regex: /(hy\s+vọng\s+(bài|báo\s+cáo)\s+này\s+hữu\s+ích|dưới\s+đây\s+là\s+bài\s+báo\s+cáo|nếu\s+bạn\s+cần\s+chỉnh\s+sửa\s+thêm)/gi,
  },
];

export function extractHeadings(markdown: string): string[] {
  const headings: string[] = [];
  for (const line of markdown.split(/\r?\n/)) {
    const match = line.match(/^#{2,3}\s+(.+)$/);
    if (match) {
      headings.push(match[1].trim());
    }
  }
  return headings;
}

export function auditAndCleanProse(markdown: string): HumanizerAudit {
  const tellsFound: string[] = [];

  // Giữ nguyên khối code VHDL để không làm hỏng cú pháp
  const codeBlocks: string[] = [];
  let working = markdown.replace(/```[\s\S]*?```/g, (block) => {
    const idx = codeBlocks.push(block) - 1;
    return `__CODE_BLOCK_${idx}__`;
  });

  // Dọn dấu gạch ngang dài (em-dash / en-dash) dùng làm dấu nối trong văn xuôi
  if (/\s[—–]\s/.test(working)) {
    tellsFound.push("Lạm dụng dấu gạch ngang dài (— / –) làm dấu nối");
    working = working.replace(/\s[—–]\s/g, ", ");
  }

  // Dọn tàn dư chatbot ở đầu hoặc cuối văn bản
  working = working
    .replace(/^(dưới\s+đây\s+là[^\n]*\n+)/i, "")
    .replace(/\n+(hy\s+vọng[^\n]*|nếu\s+bạn\s+muốn[^\n]*)$/i, "")
    .trim();

  for (const pattern of AI_TELL_PATTERNS) {
    if (pattern.regex.test(working)) {
      tellsFound.push(pattern.label);
    }
    pattern.regex.lastIndex = 0;
  }

  // Khôi phục lại các khối code
  working = working.replace(/__CODE_BLOCK_(\d+)__/g, (_, idx) => codeBlocks[Number(idx)] ?? "");

  return {
    cleanedText: working,
    tellsFound,
    headings: extractHeadings(working),
  };
}

function tokenizeForSimilarity(text: string): string[] {
  // Bỏ khối code VHDL/bảng markdown thuần ký tự để đo độ trùng ngôn từ diễn đạt
  const withoutCode = text.replace(/```[\s\S]*?```/g, " ");
  const normalized = withoutCode
    .toLowerCase()
    .replace(/[#*`|>_~[\]().,;:!?/\\-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return normalized ? normalized.split(" ") : [];
}

function buildShingles(tokens: string[], size = 5): Set<string> {
  const shingles = new Set<string>();
  if (tokens.length < size) {
    if (tokens.length > 0) shingles.add(tokens.join(" "));
    return shingles;
  }
  for (let i = 0; i <= tokens.length - size; i++) {
    shingles.add(tokens.slice(i, i + size).join(" "));
  }
  return shingles;
}

export function jaccardSimilarity(textA: string, textB: string, shingleSize = 5): number {
  const setA = buildShingles(tokenizeForSimilarity(textA), shingleSize);
  const setB = buildShingles(tokenizeForSimilarity(textB), shingleSize);
  if (setA.size === 0 || setB.size === 0) return 0;

  let intersection = 0;
  for (const item of setA) {
    if (setB.has(item)) intersection += 1;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : Number((intersection / union).toFixed(4));
}

export function computeMaxSimilarity(candidate: string, existingTexts: string[]): number {
  let maxScore = 0;
  for (const prev of existingTexts) {
    const score = jaccardSimilarity(candidate, prev, 5);
    if (score > maxScore) maxScore = score;
  }
  return maxScore;
}
