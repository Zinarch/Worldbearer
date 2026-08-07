import { Node, mergeAttributes } from '@tiptap/core';

export const WikiLink = Node.create({
    name: 'wikiLink',
    group: 'inline',
    inline: true,
    atom: true,

    addAttributes() {
        return {
            title: { default: null },
            articleId: { default: null }
        };
    },

    parseHTML() {
        return [{ tag: 'span[data-wiki-link]' }];
    },

    renderHTML({ HTMLAttributes }) {
        return ['span', mergeAttributes({ 'data-wiki-link': '', class: 'wiki-link' }, HTMLAttributes), HTMLAttributes.title];
    },

    addKeyboardShortcuts() {
        return {
            'Mod-[': () => {
                //Trigger wiki-link insertion
                if (this.editor.wikiLinkHandler) this.editor.wikiLinkHandler();
                return true;
            }
        };
    }
});