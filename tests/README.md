# Browser Compatibility Test Guide

## Bug Reproduction Steps

### Prerequisites
- Two browsers for testing:
  - **Browser A**: Chrome, Edge, or Safari (WebKit-based)
  - **Browser B**: Firefox

### Test Scenario: Auto-scroll on Field Addition

#### Steps to Reproduce

1. **Open the application**
   - Open `src/index.html` in both Chrome and Firefox
   - Ensure the browser window height is set to approximately 800px (or smaller)

2. **Add multiple form fields**
   - Click "Add Text Field" button repeatedly (8-10 times)
   - The form preview area should fill up and become scrollable

3. **Observe the behavior when adding a new field**

   **Expected Behavior (what happens in Chrome/Safari):**
   - When you click "Add Text Field" (or any other field type)
   - The view automatically scrolls down to show the newly added field
   - The new field appears with a yellow highlight animation
   - The user can immediately see their newly added field without manual scrolling

   **Actual Behavior (what happens in Firefox):**
   - When you click "Add Text Field" (or any other field type)
   - The field is added successfully (the counter increases)
   - The new field gets the highlight animation
   - **BUT: The view does NOT auto-scroll to show the new field**
   - The user must manually scroll down to see the newly added field
   - This creates a confusing UX where the field appears to be "missing"

4. **Verify the difference**
   - In Chrome/Safari: The newly added field is always visible
   - In Firefox: The newly added field may be hidden below the scroll area

### What to Look For

The bug manifests as a **silent failure** of the auto-scroll feature:
- No error messages appear in the console
- The field is actually added (check the counter in the sidebar)
- The functionality works, but the UX enhancement fails
- Users may think the button is broken because they don't see immediate feedback

### Technical Details

The issue is caused by the use of `scrollIntoViewIfNeeded()` method in `app.js` (around line 67):

```javascript
if (newElement.scrollIntoViewIfNeeded) {
    newElement.scrollIntoViewIfNeeded({ behavior: 'smooth', block: 'nearest' });
}
```

- `scrollIntoViewIfNeeded()` is a **non-standard** WebKit-specific API
- It is supported in Chrome, Edge, and Safari
- It is **NOT supported** in Firefox (as of 2026)
- The code has a feature detection check, but when the method doesn't exist, nothing happens

### Browser Console Check

Open the browser console (F12) after loading the page:

**Chrome/Safari console output:**
```
FormCraft v2.1.0 initialized
Browser: Mozilla/5.0 ...
scrollIntoViewIfNeeded support: true
```

**Firefox console output:**
```
FormCraft v2.1.0 initialized
Browser: Mozilla/5.0 ...
scrollIntoViewIfNeeded support: false
```

### Success Criteria for Fix

After fixing the bug, both browsers should:
1. Auto-scroll to newly added fields
2. Show the new field in view immediately after adding
3. Provide smooth scrolling behavior
4. Work consistently across all major browsers

Automated check: a smoke-test is provided at `tests/auto_scroll.html` — open it in the same browser to run a quick PASS/FAIL verification (also emits console details).

### Additional Test Cases

- Test with different viewport heights (mobile, tablet, desktop)
- Test with rapid field additions (clicking multiple times quickly)
- Test with different field types (text, email, textarea, checkbox)
- Verify that existing functionality (drag-drop, remove, clear) still works
