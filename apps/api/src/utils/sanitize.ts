import sanitizeHtml from 'sanitize-html';
import type { LocalizedHtml } from '@avataar/shared-types';

const SANITIZE_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'br', 'hr',
    'ul', 'ol', 'li', 'blockquote', 'pre', 'code',
    'strong', 'em', 'u', 's', 'a', 'img', 'table', 'thead', 'tbody', 'tr', 'th', 'td',
    'div', 'span', 'figure', 'figcaption',
  ],
  allowedAttributes: {
    a: ['href', 'title', 'target', 'rel'],
    img: ['src', 'alt', 'title', 'width', 'height'],
    '*': ['class', 'id'],
  },
  allowedSchemes: ['http', 'https', 'mailto'],
  transformTags: {
    a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer' }),
  },
};

export function sanitizeRichText(html: string): string {
  return sanitizeHtml(html, SANITIZE_OPTIONS);
}

export function sanitizeLocalizedHtml(content: LocalizedHtml): LocalizedHtml {
  return {
    en: sanitizeRichText(content.en),
    ...(content.hi ? { hi: sanitizeRichText(content.hi) } : {}),
  };
}

export function getLocalizedValue<T extends { en: string; hi?: string }>(
  value: T,
  language: string,
): string {
  if (language === 'hi' && value.hi) return value.hi;
  return value.en;
}
