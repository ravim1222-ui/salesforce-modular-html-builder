import { LightningElement, track } from 'lwc';

export default class AssetDragDropApp extends LightningElement {
    @track sectionCount = 0;
    @track lastDraggedAsset = null;

    get statusLabel() {
        if (this.sectionCount === 0) return 'Empty canvas';
        return `${this.sectionCount} section${this.sectionCount === 1 ? '' : 's'} on canvas`;
    }

    get footerText() {
        return `Salesforce Modular HTML Builder · ${this.sectionCount} section${this.sectionCount === 1 ? '' : 's'}`;
    }

    // currentAssetData is no longer needed for HTML5 drag — kept as optional API bridge
    get currentAssetData() {
        return this.lastDraggedAsset;
    }

    handleAssetDrag(event) {
        this.lastDraggedAsset = event.detail;
    }

    handleSectionsUpdated(event) {
        this.sectionCount = event.detail.count;
    }
}
