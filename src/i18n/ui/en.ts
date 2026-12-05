/**
 * Strings inside the tool workspaces. English is the source of truth; every other
 * locale is typed against it, so a missing key is a compile error. Add a group per
 * tool as its component is translated.
 */
export const en = {
  common: {
    feedMe: 'Feed me! 🍪',
    feedMore: 'Feed me more!',
    orDrop: (multiple: boolean) => `or drop ${multiple ? 'files' : 'a file'} here`,
    working: 'Working…',
    workingPct: (pct: number) => `Working… ${pct}%`,
    workingLines: [
      'Chewing on your bytes…',
      'Om nom nom nom…',
      'Herding stray pixels…',
      'Bribing the PDF gremlins…',
      'Polishing every last byte…',
      'Applying maximum squeeze…',
      'Asking the bytes nicely…',
      'Tiny mite, mighty bite…',
      'Almost there, no peeking…',
    ],
    doneLines: [
      'Ta-da! Fresh out of the oven.',
      'Done. The mite is very proud.',
      'Nailed it. *chef’s kiss*',
      'All done, crumbs swept up.',
      'Ding! Your file is ready.',
    ],
    download: 'Download',
    startOver: 'Start over',
    downloadFile: (name: string) => `Download ${name}`,
    chooseImage: 'Choose image',
    choosePdf: 'Choose PDF',
    replace: 'Replace',
    removeImage: 'Remove image',
    removeFile: 'Remove file',
    password: {
      protected: (name: string) => `“${name}” is password-protected`,
      label: (name: string) => `Password for ${name}`,
      placeholder: 'Enter password',
      unlock: 'Unlock',
      note: 'The password stays on your device. The output won’t be password-protected.',
    },
    compare: {
      original: 'Original',
      optimized: 'Optimized',
      label: (left: string, right: string) => `Compare ${left} and ${right}`,
    },
    preview: {
      title: 'Preview of your PDF',
      edit: 'Back to editing',
      failed: 'Couldn’t render a preview.',
      pageOf: (page: number) => `Page ${page} of the result`,
      previous: 'Previous page',
      next: 'Next page',
      of: (count: number) => `of ${count}`,
      pageNumber: 'Page number',
    },
    sortGrid: {
      nouns: { image: 'Image', frame: 'Frame', photo: 'Photo', page: 'Page' },
      item: (noun: string, position: number, name: string) => `${noun} ${position}, ${name}. Press space to move.`,
      rotateLeft: (name: string) => `Rotate ${name} left`,
      rotateRight: (name: string) => `Rotate ${name} right`,
      remove: (name: string) => `Remove ${name}`,
    },
    customColour: 'Custom colour',
  },
};

export type Ui = typeof en;
