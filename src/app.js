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
        
        // OPTIMIZATION: Auto-scroll to newly added field for better UX
        // Prefer WebKit-specific scrollIntoViewIfNeeded when available,
        // but always provide a standards-compliant fallback for Firefox.
        setTimeout(() => {
            const newElement = document.querySelector(`[data-field-id="${field.id}"]`);
            if (newElement) {
                // Use optimized WebKit method when present
                if (newElement.scrollIntoViewIfNeeded) {
                    newElement.scrollIntoViewIfNeeded({ behavior: 'smooth', block: 'nearest' });
                } else if (typeof newElement.scrollIntoView === 'function') {
                    // Standards-compliant fallback supported by all major browsers (including Firefox)
                    // Use options when available; fall back to legacy call if it throws.
                    try {
                        newElement.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                    } catch (err) {
                        // Some very old engines don't accept the options object — use legacy boolean arg
                        newElement.scrollIntoView(true);
                    }
                }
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
