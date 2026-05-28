import { LightningElement, track, api } from 'lwc';

let sectionCounter = 0;

function makeId() {
    return `sec_${++sectionCounter}_${Date.now()}`;
}

function buildSection(type, label) {
    const base = { id: makeId(), type, label, isDragging: false };
    switch (type) {
        case 'image':    return { ...base, src: '', isImage: true };
        case 'text':     return { ...base, text: '', tag: 'p', isText: true };
        case 'video':    return { ...base, src: '', isVideo: true };
        case 'button':   return { ...base, text: 'Click Me', href: 'https://google.com', isButton: true };
        case 'hero':     return { ...base, title: 'Hero Title', subtitle: 'Your subtitle here', bgImage: '', isHero: true };
        case 'code':     return { ...base, code: '<div>\n  <!-- Your HTML -->\n</div>', isCode: true };
        case 'divider':  return { ...base, isDivider: true };
        case 'grid':     return { ...base, columns: '3', isGrid: true };
        default:         return { ...base, isCode: true, code: '' };
    }
}

function generateHtmlForSection(s) {
    switch (s.type) {
        case 'image':
            return `<img src="${s.src || 'https://via.placeholder.com/800x400'}" alt="Image" style="width:100%;display:block;" />`;
        case 'text':
            return `<${s.tag || 'p'}>${s.text || 'Your text here...'}</${s.tag || 'p'}>`;
        case 'video':
            return `<video controls style="width:100%"><source src="${s.src || ''}" type="video/mp4" />Your browser does not support video.</video>`;
        case 'button':
            return `<a href="${s.href || '#'}" style="display:inline-block;padding:12px 24px;background:#0070d2;color:#fff;border-radius:4px;text-decoration:none;">${s.text || 'Click Me'}</a>`;
        case 'hero':
            return `<div style="background:${s.bgImage ? `url(${s.bgImage}) center/cover` : '#0070d2'};padding:80px 40px;text-align:center;color:#fff;">\n  <h1>${s.title || 'Hero Title'}</h1>\n  <p>${s.subtitle || ''}</p>\n</div>`;
        case 'code':
            return s.code || '';
        case 'divider':
            return `<hr style="border:none;border-top:1px solid #ddd;margin:24px 0;" />`;
        case 'grid':
            return `<div style="display:grid;grid-template-columns:repeat(${s.columns || 3},1fr);gap:16px;">\n${Array.from({ length: parseInt(s.columns || 3, 10) }, (_, i) => `  <div>Column ${i + 1}</div>`).join('\n')}\n</div>`;
        default:
            return '';
    }
}

export default class ModularHtmlCanvas extends LightningElement {
    @track sections = [];
    @track isDraggingOver = false;
    @track showExportModal = false;
    @track exportedHtml = '';
    @track dragOverSectionId = null;

    // id of the section being reordered inside the canvas
    _reorderSourceId = null;

    get isEmpty() {
        return this.sections.length === 0;
    }

    get sectionCountLabel() {
        const n = this.sections.length;
        return n === 0 ? 'No sections' : `${n} section${n === 1 ? '' : 's'}`;
    }

    get dropZoneClass() {
        return `canvas-drop-zone${this.isDraggingOver ? ' drag-over' : ''}`;
    }

    get decoratedSections() {
        return this.sections.map((s, i) => ({
            ...s,
            isFirst: i === 0,
            isLast: i === this.sections.length - 1,
            sectionClass: `canvas-section${s.id === this.dragOverSectionId ? ' section-drag-over' : ''}`
        }));
    }

    // Override the getter used in the template
    get sections() {
        return this._sections || [];
    }

    set sections(val) {
        this._sections = val;
    }

    connectedCallback() {
        this._sections = [];
    }

    // ──────────────────────────────────────────────
    // Dropping an asset from the library
    // ──────────────────────────────────────────────
    handleDragOver(event) {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'copy';
        this.isDraggingOver = true;
    }

    handleDragLeave(event) {
        // only clear if leaving the drop zone itself (not a child)
        if (!event.currentTarget.contains(event.relatedTarget)) {
            this.isDraggingOver = false;
        }
    }

    handleDrop(event) {
        event.preventDefault();
        event.stopPropagation();
        this.isDraggingOver = false;

        // Reorder drop (section being moved within canvas)
        if (this._reorderSourceId) {
            this._reorderSourceId = null;
            return;
        }

        const raw = event.dataTransfer.getData('application/x-asset');
        if (!raw) return;

        try {
            const asset = JSON.parse(raw);
            this._addSection(asset.type, asset.label);
        } catch (e) {
            // invalid payload
        }
    }

    _addSection(type, label) {
        const section = buildSection(type, label);
        this._sections = [...this._sections, section];
        this._notifyUpdate();
    }

    // ──────────────────────────────────────────────
    // Reordering sections within the canvas
    // ──────────────────────────────────────────────
    handleSectionDragStart(event) {
        this._reorderSourceId = event.currentTarget.dataset.sectionId;
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', this._reorderSourceId);
        event.stopPropagation(); // prevent canvas drop from also firing
    }

    handleSectionDragEnd() {
        this._reorderSourceId = null;
        this.dragOverSectionId = null;
    }

    handleSectionDragOver(event) {
        event.preventDefault();
        event.stopPropagation();
        event.dataTransfer.dropEffect = 'move';
        this.dragOverSectionId = event.currentTarget.dataset.sectionId;
    }

    handleSectionDrop(event) {
        event.preventDefault();
        event.stopPropagation();
        this.isDraggingOver = false;

        const targetId = event.currentTarget.dataset.sectionId;
        const sourceId = this._reorderSourceId || event.dataTransfer.getData('text/plain');

        if (!sourceId || sourceId === targetId) {
            this._reorderSourceId = null;
            this.dragOverSectionId = null;
            return;
        }

        // Check if it's an asset from the library (not a section reorder)
        const raw = event.dataTransfer.getData('application/x-asset');
        if (raw) {
            try {
                const asset = JSON.parse(raw);
                const targetIdx = this._sections.findIndex(s => s.id === targetId);
                const section = buildSection(asset.type, asset.label);
                const updated = [...this._sections];
                updated.splice(targetIdx, 0, section);
                this._sections = updated;
                this._notifyUpdate();
            } catch (e) { /* ignore */ }
            this._reorderSourceId = null;
            this.dragOverSectionId = null;
            return;
        }

        // Reorder
        const fromIdx = this._sections.findIndex(s => s.id === sourceId);
        const toIdx = this._sections.findIndex(s => s.id === targetId);
        if (fromIdx < 0 || toIdx < 0) return;

        const updated = [...this._sections];
        const [moved] = updated.splice(fromIdx, 1);
        updated.splice(toIdx, 0, moved);
        this._sections = updated;
        this._reorderSourceId = null;
        this.dragOverSectionId = null;
        this._notifyUpdate();
    }

    // ──────────────────────────────────────────────
    // Field editing
    // ──────────────────────────────────────────────
    handleFieldChange(event) {
        const { sectionId, field } = event.target.dataset;
        const value = event.target.value;
        this._sections = this._sections.map(s =>
            s.id === sectionId ? { ...s, [field]: value } : s
        );
        this._notifyUpdate();
    }

    // ──────────────────────────────────────────────
    // Section actions
    // ──────────────────────────────────────────────
    moveSectionUp(event) {
        const id = event.currentTarget.dataset.sectionId;
        const idx = this._sections.findIndex(s => s.id === id);
        if (idx <= 0) return;
        const updated = [...this._sections];
        [updated[idx - 1], updated[idx]] = [updated[idx], updated[idx - 1]];
        this._sections = updated;
        this._notifyUpdate();
    }

    moveSectionDown(event) {
        const id = event.currentTarget.dataset.sectionId;
        const idx = this._sections.findIndex(s => s.id === id);
        if (idx < 0 || idx >= this._sections.length - 1) return;
        const updated = [...this._sections];
        [updated[idx], updated[idx + 1]] = [updated[idx + 1], updated[idx]];
        this._sections = updated;
        this._notifyUpdate();
    }

    duplicateSection(event) {
        const id = event.currentTarget.dataset.sectionId;
        const idx = this._sections.findIndex(s => s.id === id);
        if (idx < 0) return;
        const clone = { ...this._sections[idx], id: makeId() };
        const updated = [...this._sections];
        updated.splice(idx + 1, 0, clone);
        this._sections = updated;
        this._notifyUpdate();
    }

    deleteSection(event) {
        const id = event.currentTarget.dataset.sectionId;
        this._sections = this._sections.filter(s => s.id !== id);
        this._notifyUpdate();
    }

    clearCanvas() {
        this._sections = [];
        this._notifyUpdate();
    }

    // ──────────────────────────────────────────────
    // Export
    // ──────────────────────────────────────────────
    exportHtml() {
        const body = this._sections.map(s => generateHtmlForSection(s)).join('\n\n');
        this.exportedHtml = `<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8" />\n  <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n  <title>Generated Page</title>\n</head>\n<body>\n\n${body}\n\n</body>\n</html>`;
        this.showExportModal = true;
    }

    closeExportModal() {
        this.showExportModal = false;
    }

    stopPropagation(event) {
        event.stopPropagation();
    }

    copyHtml() {
        navigator.clipboard.writeText(this.exportedHtml).then(() => {
            this.dispatchEvent(new CustomEvent('toast', {
                detail: { message: 'HTML copied to clipboard!', variant: 'success' },
                bubbles: true,
                composed: true
            }));
        });
    }

    _notifyUpdate() {
        this.dispatchEvent(new CustomEvent('sectionsupdated', {
            detail: { count: this._sections.length },
            bubbles: true,
            composed: true
        }));
    }
}
