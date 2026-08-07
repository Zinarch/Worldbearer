import { Node, mergeAttributes } from '@tiptap/core';

export const SecretBlock = Node.create({
    name: 'secretBlock',
    group: 'block',
    content: 'block+',

    parseHTML() {
        return [{ tag: 'div[data-secret]'}];
    },

    renderHTML({ HTMLAttributes }) {
        return ['div', mergeAttributes({ 'data-secret': '', class: 'gm-secret' }, HTMLAttributes), 0]
    },
    
    addCommands() {
        return {
            toggleSecretBlock: () => ({ commands }) => {
                return commands.wrapIn(this.name);
            }
        };
    }
});