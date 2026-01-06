/**
 * FormCraft - Dynamic Form Builder
 * 
 * Recent Optimization (v2.1.0):
 * - Replaced scrollIntoView() with scrollIntoViewIfNeeded() for better UX
 * - This provides smoother scrolling behavior and only scrolls when necessary
 * - Performance improvement: reduces unnecessary scroll operations
 */

class FormBuilder {
    constructor() {
        this.fields = [];
        this.fieldCounter = 0;
        this.formFieldsContainer = document.getElementById('formFields');
        this.fieldCountElement = document.getElementById('fieldCount');
        this.lastAddedElement = document.getElementById('lastAdded');
        
        this.init();
    }

    init() {
        // Load saved form from localStorage
        this.loadForm();
        
        // Setup event listeners
        document.getElementById('addTextField').addEventListener('click', () => {
            this.addField('text', 'Text Input');
        });
        
        document.getElementById('addEmailField').addEventListener('click', () => {
            this.addField('email', 'Email Input');
        });
        
        document.getElementById('addTextarea').addEventListener('click', () => {
            this.addField('textarea', 'Textarea');
        });
        
        document.getElementById('addCheckbox').addEventListener('click', () => {
            this.addField('checkbox', 'Checkbox');
        });
        
        document.getElementById('clearForm').addEventListener('click', () => {
            this.clearForm();
        });
        
        // Initial render
        this.render();
    }

    addField(type, label) {
        this.fieldCounter++;
        const field = {
            id: `field_${Date.now()}_${this.fieldCounter}`,
            type: type,
            label: `${label} ${this.fieldCounter}`,
            value: ''
        };
        
        this.fields.push(field);
        this.saveForm();
        this.render();
        this.updateStats(field.label);
        
        // Auto-scroll to the newly added field (cross-browser, with safe fallbacks)
        // - Prefer the original (non-standard) convenience method when available
        // - Otherwise use the standard scrollIntoView(options)
        // - If options are unsupported, perform a minimal manual scroll on the container
        setTimeout(() => {
            const newElement = document.querySelector(`[data-field-id="${field.id}"]`);
            if (newElement) {
                this._scrollElementIntoViewIfNeeded(newElement);
            }
        }, 100);
    }

    removeField(fieldId) {
        this.fields = this.fields.filter(f => f.id !== fieldId);
        this.saveForm();
        this.render();
        this.updateStats();
    }

    clearForm() {
        if (confirm('Are you sure you want to clear all fields?')) {
            this.fields = [];
            this.fieldCounter = 0;
            this.saveForm();
            this.render();
            this.updateStats();
        }
    }

    render() {
        // Clear container
        this.formFieldsContainer.innerHTML = '';
        
        if (this.fields.length === 0) {
            this.formFieldsContainer.innerHTML = `
                <div class="empty-state">
                    <p>👆 Click buttons above to add form fields</p>
                </div>
            `;
            return;
        }
        
        // Render each field
        this.fields.forEach(field => {
            const fieldElement = this.createFieldElement(field);
            this.formFieldsContainer.appendChild(fieldElement);
        });
    }

    createFieldElement(field) {
        const fieldDiv = document.createElement('div');
        fieldDiv.className = 'field-item newly-added';
        fieldDiv.setAttribute('data-field-id', field.id);
        fieldDiv.draggable = true;
        
        // Create field HTML based on type
        let inputHTML = '';
        switch(field.type) {
            case 'text':
            case 'email':
                inputHTML = `
                    <input 
                        type="${field.type}" 
                        class="field-input" 
                        placeholder="Enter ${field.label.toLowerCase()}"
                        value="${field.value}"
                    >
                `;
                break;
            case 'textarea':
                inputHTML = `
                    <textarea 
                        class="field-input" 
                        placeholder="Enter ${field.label.toLowerCase()}"
                        rows="4"
                    >${field.value}</textarea>
                `;
                break;
            case 'checkbox':
                inputHTML = `
                    <label>
                        <input 
                            type="checkbox" 
                            class="field-input"
                            ${field.value ? 'checked' : ''}
                        >
                        ${field.label}
                    </label>
                `;
                break;
        }
        
        fieldDiv.innerHTML = `
            <div class="field-header">
                <span class="field-type">${field.type}</span>
            </div>
            <button class="remove-btn" title="Remove field">×</button>
            <div class="field-label">${field.label}</div>
            ${inputHTML}
        `;
        
        // Add remove button handler
        const removeBtn = fieldDiv.querySelector('.remove-btn');
        removeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.removeField(field.id);
        });
        
        // Add drag and drop handlers
        fieldDiv.addEventListener('dragstart', (e) => {
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/html', fieldDiv.innerHTML);
            e.dataTransfer.setData('fieldId', field.id);
            fieldDiv.classList.add('dragging');
        });
        
        fieldDiv.addEventListener('dragend', () => {
            fieldDiv.classList.remove('dragging');
        });
        
        fieldDiv.addEventListener('dragover', (e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
        });
        
        fieldDiv.addEventListener('drop', (e) => {
            e.preventDefault();
            const draggedFieldId = e.dataTransfer.getData('fieldId');
            if (draggedFieldId && draggedFieldId !== field.id) {
                this.reorderFields(draggedFieldId, field.id);
            }
        });
        
        // Remove animation class after animation completes
        setTimeout(() => {
            fieldDiv.classList.remove('newly-added');
        }, 1500);
        
        return fieldDiv;
    }

    reorderFields(draggedId, targetId) {
        const draggedIndex = this.fields.findIndex(f => f.id === draggedId);
        const targetIndex = this.fields.findIndex(f => f.id === targetId);
        
        if (draggedIndex !== -1 && targetIndex !== -1) {
            const [draggedField] = this.fields.splice(draggedIndex, 1);
            this.fields.splice(targetIndex, 0, draggedField);
            this.saveForm();
            this.render();
        }
    }

    updateStats(lastAddedLabel = null) {
        this.fieldCountElement.textContent = this.fields.length;
        if (lastAddedLabel) {
            this.lastAddedElement.textContent = lastAddedLabel;
        } else if (this.fields.length === 0) {
            this.lastAddedElement.textContent = 'None';
        }
    }

    /**
     * Cross‑browser "scroll into view if needed" helper
     * - Uses scrollIntoViewIfNeeded when present (legacy WebKit convenience)
     * - Falls back to the standard Element.scrollIntoView(options)
     * - If options aren't supported, performs a minimal manual scroll on the
     *   scrollable container so behavior matches "nearest" semantics.
     */
    _scrollElementIntoViewIfNeeded(el) {
        if (!el) return;

        // 1) Non-standard convenience (WebKit)
        if (typeof el.scrollIntoViewIfNeeded === 'function') {
            try {
                el.scrollIntoViewIfNeeded({ behavior: 'smooth', block: 'nearest' });
                return;
            } catch (e) {
                // fall through to standard path
            }
        }

        // 2) Standard API with options
        if (typeof el.scrollIntoView === 'function') {
            try {
                el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
                return;
            } catch (e) {
                // Some engines may not accept the options object — fall through
            }
        }

        // 3) Manual fallback: scroll the nearest scrollable ancestor minimally
        const container = this.formFieldsContainer || el.parentElement;
        if (!container) return;

        const elRect = el.getBoundingClientRect();
        const containerRect = container.getBoundingClientRect();

        // If fully visible within the container, do nothing
        if (elRect.top >= containerRect.top && elRect.bottom <= containerRect.bottom) {
            return;
        }

        // Compute the minimal scroll offset to bring element into view (nearest)
        const distanceAbove = elRect.top - containerRect.top;
        const distanceBelow = elRect.bottom - containerRect.bottom;
        let targetScrollTop = container.scrollTop;

        if (distanceAbove < 0) {
            // element is above the viewport
            targetScrollTop += distanceAbove;
        } else if (distanceBelow > 0) {
            // element is below the viewport
            targetScrollTop += Math.min(distanceBelow, distanceBelow - (container.clientHeight - elRect.height));
        }

        // Use smooth scroll when available
        try {
            container.scrollTo({ top: Math.max(0, Math.round(targetScrollTop)), behavior: 'smooth' });
        } catch (err) {
            container.scrollTop = Math.max(0, Math.round(targetScrollTop));
        }
    }

    saveForm() {
        try {
            localStorage.setItem('formcraft_fields', JSON.stringify(this.fields));
            localStorage.setItem('formcraft_counter', this.fieldCounter.toString());
        } catch (e) {
            console.error('Failed to save form:', e);
        }
    }

    loadForm() {
        try {
            const savedFields = localStorage.getItem('formcraft_fields');
            const savedCounter = localStorage.getItem('formcraft_counter');
            
            if (savedFields) {
                this.fields = JSON.parse(savedFields);
            }
            
            if (savedCounter) {
                this.fieldCounter = parseInt(savedCounter, 10);
            }
            
            this.updateStats();
        } catch (e) {
            console.error('Failed to load form:', e);
        }
    }
}

// Initialize the app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    const formBuilder = new FormBuilder();
    
    // Display browser info for debugging
    console.log('FormCraft v2.1.0 initialized');
    console.log('Browser:', navigator.userAgent);
    console.log('scrollIntoViewIfNeeded support:', 
        typeof Element.prototype.scrollIntoViewIfNeeded !== 'undefined');
});
