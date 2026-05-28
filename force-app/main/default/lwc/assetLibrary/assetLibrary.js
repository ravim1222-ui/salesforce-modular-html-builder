import { LightningElement, track } from 'lwc';

const ASSET_CATEGORIES = [
    {
        id: 'media',
        label: 'Media',
        icon: '🖼️',
        assets: [
            { id: 'image', type: 'image', label: 'Image', icon: '🖼️', category: 'media', description: 'Add an image asset' },
            { id: 'video', type: 'video', label: 'Video', icon: '🎬', category: 'media', description: 'Embed a video' },
        ]
    },
    {
        id: 'content',
        label: 'Content',
        icon: '📝',
        assets: [
            { id: 'text', type: 'text', label: 'Text Block', icon: '📝', category: 'content', description: 'Paragraph or heading' },
            { id: 'code', type: 'code', label: 'HTML Block', icon: '💻', category: 'content', description: 'Raw HTML snippet' },
        ]
    },
    {
        id: 'layout',
        label: 'Layout',
        icon: '📐',
        assets: [
            { id: 'hero', type: 'hero', label: 'Hero Banner', icon: '🏔️', category: 'layout', description: 'Full-width hero section' },
            { id: 'grid', type: 'grid', label: 'Grid', icon: '⊞', category: 'layout', description: 'Multi-column grid' },
            { id: 'divider', type: 'divider', label: 'Divider', icon: '─', category: 'layout', description: 'Horizontal rule' },
        ]
    },
    {
        id: 'interactive',
        label: 'Interactive',
        icon: '🔘',
        assets: [
            { id: 'button', type: 'button', label: 'Button / CTA', icon: '🔘', category: 'interactive', description: 'Call-to-action button' },
        ]
    }
];

export default class AssetLibrary extends LightningElement {
    @track searchTerm = '';
    @track openCategories = { media: true, content: true, layout: true, interactive: true };
    @track draggingId = null;

    get categories() {
        return ASSET_CATEGORIES.map(cat => ({
            ...cat,
            isOpen: this.openCategories[cat.id] !== false,
            toggleIcon: this.openCategories[cat.id] !== false ? '▾' : '▸',
            filteredAssets: cat.assets.filter(a =>
                !this.searchTerm ||
                a.label.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
                a.description.toLowerCase().includes(this.searchTerm.toLowerCase())
            )
        })).filter(cat => cat.filteredAssets.length > 0);
    }

    handleSearch(event) {
        this.searchTerm = event.target.value;
        if (this.searchTerm) {
            // expand all categories when searching
            this.openCategories = { media: true, content: true, layout: true, interactive: true };
        }
    }

    toggleCategory(event) {
        const id = event.currentTarget.dataset.id;
        this.openCategories = { ...this.openCategories, [id]: !this.openCategories[id] };
    }

    handleDragStart(event) {
        const { assetId, assetType, assetLabel, assetCategory } = event.currentTarget.dataset;
        this.draggingId = assetId;

        const payload = JSON.stringify({ id: assetId, type: assetType, label: assetLabel, category: assetCategory });
        event.dataTransfer.setData('application/x-asset', payload);
        event.dataTransfer.effectAllowed = 'copy';

        event.currentTarget.classList.add('dragging');

        // Also fire a custom event so the parent can track drag state
        this.dispatchEvent(new CustomEvent('dragasset', {
            detail: { assetId, assetType, assetLabel, assetCategory },
            bubbles: true,
            composed: true
        }));
    }

    handleDragEnd(event) {
        this.draggingId = null;
        event.currentTarget.classList.remove('dragging');
    }
}
