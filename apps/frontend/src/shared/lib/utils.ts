import { type ClassValue, clsx } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';
const merge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [
        { text: ['body', 'caption', 'title', 'section', 'card', 'button', 'page', 'indicator'] },
      ],
    },
  },
});
export function cn(...inputs: ClassValue[]) {
  return merge(clsx(inputs));
}
